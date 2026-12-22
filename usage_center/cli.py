"""`hermes usage-center ...`, and the bounded steps it runs in fresh processes."""
import hashlib
import json
import os
import plistlib
import shutil
import subprocess
import sys
from pathlib import Path

from .paths import CONFIG, DATA, HOME, STORE

LABEL = 'org.hermes-usage-center.'
AGENTS = Path.home() / 'Library/LaunchAgents'
PORT, HTTPS_PORT = 9137, 9443


def arguments(parser):
    commands = parser.add_subparsers(dest='action', required=True)
    commands.add_parser('status', help='Show what is set up')
    commands.add_parser('collect', help='Run one check now')
    background = commands.add_parser('background', help='Check every 5 minutes, so alerts work when Hermes is closed (macOS)')
    background.add_argument('state', choices=['on', 'off'])
    phone = commands.add_parser('phone', help='Private phone access through Tailscale (macOS)')
    phone.add_argument('state', choices=['on', 'off'])
    commands.add_parser('serve', help='Run the phone view (used by `phone on`)')


def job_file(name):
    return AGENTS / f'{LABEL}{name}.plist'


def loaded(name):
    return subprocess.run(['launchctl', 'print', f'gui/{os.getuid()}/{LABEL}{name}'], capture_output=True).returncode == 0


def hermes():
    found = shutil.which('hermes') or HOME / 'hermes-agent/.hermes/bin/hermes'
    if not Path(found).exists():
        raise SystemExit('Could not find the hermes command.')
    return str(found)


def job(name, command, **schedule):
    return dict(Label=LABEL+name, ProgramArguments=[hermes(), 'usage-center', command], RunAtLoad=True,
                ProcessType='Background', Umask=0o077, **schedule,
                EnvironmentVariables=dict(HOME=str(Path.home()), HERMES_HOME=str(HOME), PATH=os.environ.get('PATH', '/usr/bin:/bin')))


def start(name, command, **schedule):
    if sys.platform != 'darwin':
        raise SystemExit(f'Automatic setup is macOS only for now. Run `hermes usage-center {command}` from your own scheduler.')
    stop(name)
    AGENTS.mkdir(parents=True, exist_ok=True)
    job_file(name).write_bytes(plistlib.dumps(job(name, command, **schedule)))
    done = subprocess.run(['launchctl', 'bootstrap', f'gui/{os.getuid()}', str(job_file(name))], capture_output=True, text=True)
    return done.returncode == 0


def stop(name):
    if sys.platform == 'darwin':
        subprocess.run(['launchctl', 'bootout', f'gui/{os.getuid()}/{LABEL}{name}'], capture_output=True)
        job_file(name).unlink(missing_ok=True)


def tailscale():
    found = shutil.which('tailscale') or '/Applications/Tailscale.app/Contents/MacOS/Tailscale'
    if not Path(found).exists():
        raise SystemExit('Install Tailscale and sign in first: https://tailscale.com/download')
    return found


def phone_setup(status):
    """The two facts the phone view needs. The login is stored as a hash, never as text."""
    me = status['Self']
    login = status['User'][str(me['UserID'])]['LoginName']
    return dict(host=me['DNSName'].rstrip('.'), owner=hashlib.sha256(login.lower().encode()).hexdigest(),
                port=PORT, https_port=HTTPS_PORT)


def phone(state):
    from .store import write_json
    if state == 'off':
        stop('phone')
        setup = CONFIG / 'phone.json'
        if setup.exists():
            port = json.loads(setup.read_bytes())['https_port']
            subprocess.run([tailscale(), 'serve', f'--https={port}', 'off'], capture_output=True)
            setup.unlink()
        return print('Phone access is off.')
    if not STORE.exists():
        raise SystemExit('Open Usage Center in Hermes once first, or run `hermes usage-center collect`.')
    done = subprocess.run([tailscale(), 'status', '--json'], capture_output=True, text=True)
    if done.returncode:
        raise SystemExit('Tailscale is not running. Start it and sign in, then try again.')
    setup = phone_setup(json.loads(done.stdout))
    served = subprocess.run([tailscale(), 'serve', 'status', '--json'], capture_output=True, text=True)
    used = json.loads(served.stdout or '{}').get('Web', {}).get(f"{setup['host']}:{HTTPS_PORT}")
    ours = f'http://127.0.0.1:{PORT}'
    if used and any(h.get('Proxy') != ours for h in used.get('Handlers', {}).values()):
        raise SystemExit(f'Tailscale already serves something else on port {HTTPS_PORT}. Nothing was changed.')
    write_json(CONFIG / 'phone.json', setup)
    running = start('phone', 'serve', KeepAlive=True, ThrottleInterval=30)
    done = subprocess.run([tailscale(), 'serve', '--bg', f'--https={HTTPS_PORT}', ours], capture_output=True, text=True)
    if done.returncode:
        raise SystemExit('Tailscale could not publish the page: '+(done.stderr or done.stdout).strip())
    print(f"Open on your phone, signed in to the same Tailscale account:\nhttps://{setup['host']}:{HTTPS_PORT}/")
    if not running:
        print('The page starts at your next login. To start it now, run: hermes usage-center serve')


def status():
    from .alerts import paired
    from .store import health
    state = health()
    print('Data folder:      ', DATA)
    print('Background checks:', 'running' if state['background'] else 'not running')
    print('Phone alerts:     ', 'paired' if paired() else 'not paired (Hermes Mobile)')
    print('Phone view:       ', 'set up' if (CONFIG / 'phone.json').exists() else 'off')


def main(args):
    os.umask(0o077)
    if args.action == 'status':
        status()
    elif args.action == 'collect':
        from .collect import run
        print(json.dumps(run(), indent=2))
    elif args.action == 'background':
        if args.state == 'off':
            stop('collect')
            print('Background checks are off.')
        else:
            running = start('collect', 'collect', StartInterval=300)
            print('Checking every 5 minutes.' if running else 'Saved. Checks start at your next login.')
    elif args.action == 'phone':
        phone(args.state)
    elif args.action == 'serve':
        from .phone.server import serve
        serve()


def step(name):
    os.umask(0o077)
    if name == 'quotas':
        from .collect import quotas
        quotas()
        return 'ok'
    if name == 'avatars':
        from .avatars import sync
        sync()
        return 'ok'
    from . import alerts
    if name == 'test-alert':
        return alerts.test()
    if name == 'alerts':
        result = alerts.check()
        return 'unpaired' if result == 'active' and not alerts.paired() else result
    raise SystemExit(2)


if __name__ == '__main__':
    try:
        outcome = step(sys.argv[1])
    except Exception as error:
        outcome = 'failed:'+type(error).__name__
    print(outcome)
    sys.exit(1 if outcome.startswith('failed') else 0)

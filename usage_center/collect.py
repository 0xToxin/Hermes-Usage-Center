"""One bounded check: read quotas, import usage, then evaluate alerts."""
import json
import subprocess
import time

from . import engine
from .paths import CACHE, DATA, HOME, QUOTA, STORE, child
from .store import write_json


def failing():
    # A long-running Desktop process can lose a provider while its login is cooling down.
    try:
        providers = json.loads(CACHE.read_bytes())['providers']
        return any(p.get('status') in ('stale', 'expired') for p in providers.values())
    except (OSError, ValueError, KeyError, AttributeError):
        return True


def quotas():
    from .quota.service import UsageService
    service = UsageService(QUOTA)
    service.refresh() if failing() else service.get()


def step(name, seconds):
    command, env = child(name)
    try:
        done = subprocess.run(command, timeout=seconds, capture_output=True, text=True, env=env)
        return done.stdout.strip() if done.returncode == 0 else 'unavailable'
    except (OSError, subprocess.TimeoutExpired):
        return 'unavailable'


def run():
    mode = 'cache'
    if not CACHE.exists() or time.time()-CACHE.stat().st_mtime > 90 or failing():
        mode = 'provider' if step('quotas', 85) != 'unavailable' else 'unavailable'
    info = engine.collect(HOME, STORE)
    result = {k: info[k] for k in ('profiles', 'rows', 'fresh_windows')}
    result.update(mode=mode, alerts=step('alerts', 35), avatars=step('avatars', 20) != 'unavailable', finished=int(time.time()))
    write_json(DATA/'collection.json', result)
    return result

import json
import subprocess
import time
import unittest
from unittest.mock import patch

from tests import HOME, demo
from usage_center import cli, collect, paths, store


class Collect(unittest.TestCase):
    def test_whole_check_in_fresh_processes(self):
        demo.build(HOME)
        result = collect.run()
        self.assertEqual((result['mode'], result['alerts'], result['profiles']), ('cache', 'unpaired', 5))
        self.assertEqual(store.health(), {'ready': False, 'paired': False, 'background': True})
        quota = store.report()['quota']
        self.assertEqual({w['forecast'] for w in quota}, {'reached', 'learning'})
        self.assertTrue(any(w['pick'] for w in quota))

    def test_retry_only_when_a_provider_fails(self):
        demo.quota(HOME, int(time.time()))
        self.assertFalse(collect.failing())
        data = json.loads(paths.CACHE.read_text())
        data['providers']['codex']['status'] = 'stale'
        paths.CACHE.write_text(json.dumps(data))
        self.assertTrue(collect.failing())


class Setup(unittest.TestCase):
    def test_phone_setup_keeps_no_login(self):
        info = {'Self': {'UserID': 7, 'DNSName': 'box.example.ts.net.'}, 'User': {'7': {'LoginName': 'Someone@Example.com'}}}
        setup = cli.phone_setup(info)
        self.assertEqual(setup['host'], 'box.example.ts.net')
        self.assertNotIn('omeone', json.dumps(setup))

    def test_background_job(self):
        with patch.object(cli, 'hermes', return_value='/opt/hermes'):
            job = cli.job('collect', 'collect', StartInterval=300)
        self.assertEqual(job['ProgramArguments'], ['/opt/hermes', 'usage-center', 'collect'])
        self.assertEqual(job['StartInterval'], 300)

    def test_phone_refuses_a_port_in_use(self):
        info = json.dumps({'Self': {'UserID': 7, 'DNSName': 'box.example.ts.net.'}, 'User': {'7': {'LoginName': 'a@b.c'}}})
        used = json.dumps({'Web': {'box.example.ts.net:9443': {'Handlers': {'/': {'Proxy': 'http://127.0.0.1:1'}}}}})
        calls = []

        def run(command, **kw):
            calls.append(command)
            return subprocess.CompletedProcess(command, 0, info if command[1] == 'status' else used, '')
        demo.build(HOME)
        collect.engine.collect(paths.HOME, paths.STORE)
        with patch.object(cli, 'tailscale', return_value='ts'), patch.object(cli.subprocess, 'run', run):
            with self.assertRaises(SystemExit):
                cli.phone('on')
        self.assertEqual(len(calls), 2)
        self.assertFalse((paths.CONFIG/'phone.json').exists())

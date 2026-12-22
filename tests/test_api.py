import importlib.util
import json
import sqlite3
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from tests import HOME, demo
from usage_center import paths, store

PLUGIN = Path(__file__).resolve().parents[1]


def load():
    spec = importlib.util.spec_from_file_location('usage_center_api', PLUGIN/'dashboard/plugin_api.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class Api(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        demo.build(HOME)
        cls.module = load()
        app = FastAPI()
        app.include_router(cls.module.router)
        cls.client = TestClient(app)
        cls.first = cls.client.post('/sync')

    def test_data_stays_outside_the_plugin(self):
        self.assertEqual(paths.STORE, HOME/'usage-center/data/usage.sqlite3')
        self.assertEqual(paths.STORE.stat().st_mode & 0o777, 0o600)
        self.assertFalse((PLUGIN/'data').exists())

    def test_totals_match_and_no_private_fields(self):
        self.assertEqual(self.first.status_code, 200)
        data = self.client.get('/report').json()
        self.assertEqual([p['name'] for p in data['profiles']], sorted(demo.AGENTS))
        with sqlite3.connect(paths.STORE) as db:
            total = db.execute('select sum(tokens),sum(calls) from usage').fetchone()
        self.assertEqual((sum(r['tokens'] for r in data['rows']), sum(r['calls'] for r in data['rows'])), total)
        self.assertNotIn('private.example', json.dumps(data))
        self.assertEqual(sorted(w['remaining'] for w in data['quota'] if not w['stale']), [0, 34, 64, 68, 70, 71])

    def test_settings(self):
        start = self.client.get('/settings').json()
        self.assertEqual(start, store.DEFAULTS)
        self.assertEqual(self.client.post('/settings', json={**start, 'warn': 5}).status_code, 422)
        self.assertEqual(self.client.post('/settings', json={**start, 'warn': 33}).json()['warn'], 33)
        self.assertEqual(store.PREFS.stat().st_mode & 0o777, 0o600)
        store.PREFS.unlink()

    def test_push_is_fixed(self):
        with patch.object(self.module.subprocess, 'run') as run:
            run.return_value.stdout = 'sent\n'
            self.assertEqual(self.client.post('/test-push', json={'message': 'x'}).status_code, 400)
            self.assertEqual(self.client.post('/test-push', json={'action': 'test'}).json(), {'status': 'sent'})
            run.assert_called_once()

    def test_status_bar_quota(self):
        reading = self.client.get('/usage').json()['providers']
        self.assertEqual(reading['claude']['windows'][0]['remaining_percent'], 64)
        self.assertEqual(self.client.post('/authentication/other').status_code, 422)

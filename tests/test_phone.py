import hashlib
import http.client
import json
import threading
import unittest

from tests import HOME, demo
from usage_center import avatars, engine, paths
from usage_center.phone import server


class Phone(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        demo.build(HOME)
        engine.collect(paths.HOME, paths.STORE)
        avatars.DEST.mkdir(exist_ok=True)
        (avatars.DEST/'scout.png').write_bytes(b'png')
        phone = dict(host='box.example.ts.net', https_port=9443, port=0, owner=hashlib.sha256(b'owner@example.com').hexdigest())
        cls.server = server.Server(('127.0.0.1', 0), phone)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def get(self, path, owner='owner@example.com', method='GET', host='box.example.ts.net:9443'):
        c = http.client.HTTPConnection(*self.server.server_address, timeout=4)
        c.request(method, path, headers={'Host': host, **({'Tailscale-User-Login': owner} if owner else {})})
        r = c.getresponse()
        body = r.read()
        c.close()
        return r.status, body

    def test_only_the_owner_gets_in(self):
        for owner, host in ((None, 'box.example.ts.net'), ('other@example.com', 'box.example.ts.net'), ('owner@example.com', 'evil.example')):
            self.assertEqual(self.get('/report', owner, host=host)[0], 403)
        for path in ('/', '/mobile.js', '/icon.png', '/report', '/settings', '/avatar/scout.png'):
            self.assertEqual(self.get(path)[0], 200, path)

    def test_read_only_and_no_other_files(self):
        self.assertEqual(self.get('/settings', method='POST')[0], 405)
        for path in ('/sync', '/server.py', '/../data/usage.sqlite3', '/avatar/../../config.yaml', '/avatar/unknown.png'):
            self.assertEqual(self.get(path)[0], 404, path)

    def test_no_session_ids(self):
        body = self.get('/report')[1]
        self.assertNotIn(b'demo-scout', body)
        self.assertEqual(len({r['session'] for r in json.loads(body)['rows']}), 200)

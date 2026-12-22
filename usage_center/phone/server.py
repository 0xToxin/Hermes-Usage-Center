"""Read-only phone view on loopback. Tailscale Serve supplies the verified user identity;
only the account that ran the setup gets in."""
import gzip
import hashlib
import hmac
import json
import re
import sqlite3
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from .. import store
from ..paths import CONFIG, DATA

HERE=Path(__file__).resolve().parent
SETUP=CONFIG/'phone.json'
# Session ids never leave the computer; the phone only gets a running number.
ROWS=store.ROWS.replace('l.session_id AS sid','dense_rank() over(order by l.profile,l.session_id) AS session')
read=store.read

def profiles(db):
    result=read(db,'select name,active from profiles order by name')
    for row in result:
        name=row['name']
        if not re.fullmatch('[A-Za-z0-9_-][A-Za-z0-9_.-]*',name):continue
        file=DATA/'avatars'/(name+'.png')
        if file.is_file() and not file.is_symlink():
            row['avatar']='/avatar/'+name+'.png?v='+str(file.stat().st_mtime_ns)
    return result

def report():
    data=store.report(ROWS)
    with closing(store.connect()) as db:data['profiles']=profiles(db)
    return data

ASSETS={'/':('index.html','text/html; charset=utf-8'),'/mobile.js':('mobile.js','application/javascript'),
        '/manifest.webmanifest':('manifest.webmanifest','application/manifest+json'),
        '/icon.png':('icon.png','image/png'),'/apple-touch-icon.png':('apple-touch-icon.png','image/png')}

class Handler(BaseHTTPRequestHandler):
    server_version='UsageCenter'
    sys_version=''
    timeout=10
    def log_message(self,*args):pass
    def send(self,status,body=b'',mime='text/plain'):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','private, no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        if len(body)>2048 and 'gzip' in self.headers.get('Accept-Encoding','') and mime!='image/png':
            body=gzip.compress(body,compresslevel=4)
            self.send_header('Content-Encoding','gzip')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        if self.command!='HEAD': self.wfile.write(body)
    def do_POST(self): self.send(405)
    do_PUT=do_PATCH=do_DELETE=do_POST
    def do_GET(self):
        headers=self.headers
        host,port,owner=(self.server.phone[k] for k in ('host','https_port','owner'))
        user=headers.get_all('Tailscale-User-Login',[])
        if (headers.get('Host') not in (host,f'{host}:{port}') or len(user)!=1 or
            not hmac.compare_digest(hashlib.sha256(user[0].lower().encode()).hexdigest(),owner)):
            return self.send(403,b'Usage Center requires your own Tailscale account.')
        if headers.get('Sec-Fetch-Site')=='cross-site' and headers.get('Sec-Fetch-Mode')!='navigate':
            return self.send(403)
        url=urlsplit(self.path).path
        try:
            if url.startswith('/avatar/'):
                with closing(store.connect()) as db:
                    for profile in profiles(db):
                        if profile.get('avatar','').partition('?')[0]==url:
                            return self.send(200,(DATA/'avatars'/(profile['name']+'.png')).read_bytes(),'image/png')
                return self.send(404)
            if url in ASSETS:
                name,mime=ASSETS[url]
                return self.send(200,(HERE/name).read_bytes(),mime)
            if url=='/report':data=report()
            elif url=='/settings':data=store.settings()
            else:return self.send(404)
            self.send(200,json.dumps(data,separators=(',',':'),allow_nan=False).encode(),'application/json')
        except (sqlite3.Error,OSError,ValueError):self.send(503,b'Local data unavailable')
    do_HEAD=do_GET

class Server(ThreadingHTTPServer):
    def __init__(self,address,phone):
        self.phone=phone
        super().__init__(address,Handler)

def serve():
    phone=json.loads(SETUP.read_bytes())
    with Server(('127.0.0.1',phone['port']),phone) as server:server.serve_forever()

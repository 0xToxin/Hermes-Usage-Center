import unittest, tempfile, json, copy
from pathlib import Path
from datetime import datetime
from tests import demo  # noqa: F401
from usage_center import alerts as a, store

class Cases(unittest.TestCase):
 def setUp(self):
    self.now=int(datetime(2026,12,22,13).timestamp())
    self.cfg=copy.deepcopy(store.DEFAULTS); self.state={}
    self.row=dict(provider='openai-codex',bucket='account',minutes=300,remaining=70,observed=self.now,stale=0,resets=self.now+8000)
 def step(self,p,**kw):
    self.row.update(remaining=p,observed=self.now,**kw)
    return ' '.join(a.evaluate([self.row],self.cfg,self.state,self.now))
 def test_thresholds(self):
    self.assertFalse(self.step(70));self.assertIn('Low',self.step(25)); self.assertFalse(self.step(24));self.assertIn('Critical',self.step(10));self.assertFalse(self.step(15));self.assertIn('Exhausted',self.step(0));self.assertFalse(self.step(0))
 def test_jump(self):
    self.step(80);msg=self.step(0);self.assertIn('Exhausted',msg);self.assertNotIn('Low',msg);self.assertFalse(self.step(5))
 def test_restore(self):
    self.step(70);self.assertFalse(self.step(98,resets=self.now+8050));self.step(12);self.assertFalse(self.step(27));self.now+=8060;self.assertIn('restored',self.step(95,resets=self.now+14000));self.assertFalse(self.step(90))
 def test_not_low(self):
    self.step(70);self.now+=8100;self.assertFalse(self.step(99,resets=self.now+12000))
 def test_opportunity(self):
    self.step(70,resets=self.now+3900);self.now+=300;self.assertIn('opportunity',self.step(50));self.assertFalse(self.step(57));self.assertFalse(self.step(60,resets=self.row['resets']+5))
 def test_quiet(self):
    for hour,want in [(23,True),(0,True),(6,True),(7,False),(22,False)]:
        for month in [1,7]:self.assertEqual(a.quiet(self.cfg,datetime(2026,month,9,hour).timestamp()),want)
    self.cfg.update(start='12:00',end='14:00');self.step(65);self.assertFalse(self.step(20));self.cfg['on'][11]=False;self.assertIn('Low',self.step(19))
 def test_controls(self):
    for key in [0,1,4]:
        self.state={};self.step(80);self.cfg['on'][key]=False;self.assertFalse(self.step(24));self.cfg['on'][key]=True
    self.cfg['warn']=32;self.state={};self.step(80);self.assertIn('Low',self.step(31))
 def test_invalid(self):
    self.step(80);self.assertFalse(self.step(0,stale=1));self.assertFalse(self.step(None,stale=0));self.assertFalse(self.step(0,resets=0));self.assertFalse(self.step(0,resets=self.now-1));self.assertFalse(self.step(0,resets=self.now+8000,bucket='model'))
 def test_first_sync(self):
    self.assertFalse(self.step(17));self.assertIn('Critical',self.step(6))
 def test_combined(self):
    rows=[dict(self.row,provider=p,minutes=m) for p in a.PROVIDERS for m in [300,10080]]
    a.evaluate(rows,self.cfg,self.state,self.now)
    for row in rows:row.update(remaining=9)
    self.assertEqual(len(a.evaluate(rows,self.cfg,self.state,self.now)),6)
 def test_no_history(self):
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'flags.json';sent=[]
        def send(title,body):sent.append(body);return 'sent'
        a.run([self.row],self.cfg,self.now,path,send);self.row['remaining']=9
        for _ in range(3):a.run([self.row],self.cfg,self.now,path,send)
        self.assertEqual(len(sent),1);self.assertNotIn('Critical',path.read_text());self.assertEqual(path.stat().st_mode & 511,384)
 def test_failed_retry(self):
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'flags.json';sent=[]
        send=lambda t,b:'failed'
        a.run([self.row],self.cfg,self.now,path,send);self.row['remaining']=14
        self.assertEqual(a.run([self.row],self.cfg,self.now,path,send),'failed')
        a.run([self.row],self.cfg,self.now,path,lambda t,b:sent.append(b) or 'sent');self.assertEqual(len(sent),1)
 def test_relay(self):
    for status,body,want in [(200,'{"status":"sent","sent":1}','sent'),(200,'{"sent":0}','failed'),(200,'{"status":"muted"}','muted'),(403,'','failed'),(200,'{}','failed')]:
        self.assertEqual(a.outcome(status,body),want)
 def test_disabled_or_stale(self):
    self.step(70);self.now+=1
    self.assertFalse(self.step(9,observed_at=0,stale=1));self.cfg['on'][5]=False
    self.assertFalse(self.step(9,stale=0));self.assertIn('Exhausted',self.step(0))

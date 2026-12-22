import unittest,copy,tempfile,json
from pathlib import Path
from datetime import datetime
from tests import demo  # noqa: F401
from usage_center import forecast as f, alerts as a, store
T=int(datetime(2026,12,22,13).timestamp())
def row(p='openai-codex',m=300,left=40,reset=T+9000,**k):return dict(dict(provider=p,bucket='account',window='w%s'%m,minutes=m,remaining=left,observed=T,resets=reset,stale=0),**k)
class Pace(unittest.TestCase):
 def test_runs_out(self):
    h=[(T-2400,80,T+9000),(T-1200,60,T+9010),(T,40,T+9000)]
    s,e=f.pace(row(),h,T);self.assertEqual((s,e),('runs_out',T+2400))
    self.assertTrue(f.early(row(),s,e,0))
 def test_lasts_or_learning(self):
    self.assertEqual(f.pace(row(left=79),[(T-2400,80,T+9000),(T-1200,80,T+9000),(T,79,T+9000)],T)[0],'lasts')
    self.assertEqual(f.pace(row(left=90,reset=T+3000),[(T-2400,95,T+3000),(T-1200,92,T+3000),(T,90,T+3000)],T)[0],'lasts')
    self.assertEqual(f.pace(row(),[(T-300,80,T+9000),(T-100,50,T+9000),(T,40,T+9000)],T)[0],'learning')
    self.assertEqual(f.pace(row(m=10080,reset=T+400000),[(T-3600*k,40+k,T+400000) for k in range(8)],T)[0],'learning')
 def test_ignores_previous_cycle(self):
    self.assertEqual(f.pace(row(left=95),[(T-3000,99,T-2900),(T-2000,98,T-2900),(T,95,T+9000)],T)[0],'learning')
 def test_unusable(self):
    self.assertEqual(f.pace(row(left=0),[],T),('reached',None))
    for bad in [dict(stale=1),dict(resets=None),dict(resets=T-1)]:self.assertEqual(f.pace(row(**bad),[],T),(None,None))
 def test_sensitivity(self):
    r=row(reset=T+9000)
    self.assertEqual([f.early(r,'runs_out',T+9000-2400,l) for l in range(3)],[False,True,True])
 def test_choice(self):
    rows=[row('openai-codex',300,0),row('openai-codex',10080,68,T+450000),row('anthropic',300,62),row('anthropic',10080,34,T+82800),row('antigravity-oauth',300,70),row('antigravity-oauth',10080,69,T+438000)]
    self.assertEqual(f.choose(rows,{}),'anthropic')
    self.assertEqual(f.choose(rows,{('anthropic',300):('runs_out',T+9)}),'antigravity-oauth')
    for r in rows:r['stale']=1
    self.assertIsNone(f.choose(rows,{}))
class Unusual(unittest.TestCase):
 def events(self,days=8,per=2,size=2_000_000):return [('designer',T-d*86400-7200-h*3600,size) for d in range(days+1) for h in range(per)]
 def test_learning(self):
    big=[('designer',T-60,90_000_000)]
    self.assertFalse(f.unusual(self.events(days=5)+big,T,1));self.assertFalse(f.unusual(big,T,2))
    self.assertFalse(f.unusual([('designer',T-9*86400,5)]+big,T,2))
 def test_spike(self):
    e=self.events()+[('designer',T-60,8_000_000)]
    self.assertAlmostEqual(f.unusual(e,T,1)['designer'][1],4);self.assertFalse(f.unusual(e,T,0))
    self.assertFalse(f.unusual(self.events(size=1000)+[('designer',T-60,90_000)],T,2))
class Alerts(unittest.TestCase):
 def setUp(self):self.cfg=copy.deepcopy(store.DEFAULTS);self.state={}
 def go(self,now=T,left=40,ends=T+2400,found=None):
    r=row(left=left,observed=now);a.evaluate([r],self.cfg,self.state,now)
    return a.foresee([r],{('openai-codex',300):('runs_out',ends)},found or {},self.cfg,self.state,now)
 def test_needs_two_checks_then_once(self):
    self.assertFalse(self.go());m=self.go(T+300);self.assertEqual(len(m),1);self.assertIn('runs out around 13:40',m[0]);self.assertFalse(self.go(T+600))
 def test_switches(self):
    for i in (0,1,9):
        self.setUp();self.cfg['on'][i]=False;self.go();self.assertFalse(self.go(T+300),i)
 def test_quiet_then_later(self):
    self.cfg.update(start='12:00',end='14:00');self.go();self.assertFalse(self.go(T+300))
    self.cfg['on'][11]=False;self.go(T+600);self.assertTrue(self.go(T+900))
 def test_critical_already_sent(self):self.go(left=9);self.assertFalse(self.go(T+300,left=9))
 def test_agent_cooldown(self):
    x={'designer':(8_000_000,4)};self.assertIn('4× its usual',self.go(found=x)[0]);self.assertFalse(self.go(T+300,left=9,found=x))
    self.assertTrue(self.go(T+6*3600,left=9,ends=None,found=x));self.setUp();self.cfg['on'][10]=False;self.assertFalse(self.go(found=x))

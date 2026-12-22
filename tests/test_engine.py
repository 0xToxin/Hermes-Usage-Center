import unittest, tempfile, sqlite3, json
from pathlib import Path
from tests import demo  # noqa: F401
from usage_center import engine as e

class Tests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.h = Path(tmp.name)
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.make(self.h)

    def make(self, root, sid='a'):
        root.mkdir(parents=True, exist_ok=True)
        db = sqlite3.connect(root/'state.db')
        db.executescript("""
          create table sessions(id,source,parent_session_id,model,billing_provider,billing_base_url,billing_mode,api_call_count,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,reasoning_tokens,estimated_cost_usd,actual_cost_usd,cost_status,started_at,last_activity_at);
          create table session_model_usage(session_id,model,billing_provider,billing_base_url,billing_mode,task,api_call_count,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,reasoning_tokens,estimated_cost_usd,actual_cost_usd,cost_status,first_seen,last_seen);
        """)
        db.execute("insert into sessions values(?,'cron',null,'abc','custom','secret','api',1,20,10,70,10,3,0,0,null,100,200)",(sid,))
        db.execute("insert into session_model_usage values(?,'abc','custom','secret','api','',1,20,10,70,10,3,0,0,null,100,200)",(sid,))
        db.commit(); db.close()

    def sync(self):
        e.sync(self.db,self.h)

    def test_idempotent(self):
        self.sync(); self.sync()
        self.assertEqual(self.db.execute('select count(*),sum(tokens),sum(calls),sum(estimated_usd) from usage').fetchone(), (1,110,1,None))
        self.assertNotIn('secret',''.join(self.db.iterdump()))
        self.assertEqual(self.db.execute('select count(*) from changes').fetchone()[0],1)

    def change(self,sql):
        with sqlite3.connect(self.h/'state.db') as c:
            c.executescript(sql)
        c.close()

    def test_profiles(self):
        self.sync()
        p=self.h/'profiles'/'worker'
        self.make(p,'b'); self.make(self.h/'profiles'/'.deleted','gone')
        self.sync()
        self.assertEqual(self.db.execute('select sum(tokens) from usage').fetchone()[0],220)
        p.rename(self.h/'removed'); self.sync()
        self.assertEqual(self.db.execute("select active from profiles where name='worker'").fetchone()[0],0)
        self.assertEqual(self.db.execute('select sum(tokens) from usage').fetchone()[0],220)

    def test_fallback_and_delta(self):
        self.change('delete from session_model_usage;')
        self.sync()
        self.assertEqual(self.db.execute('select tokens from usage').fetchone(),(110,))
        self.make(self.h/'profiles'/'other','b')
        self.change("insert into session_model_usage values('a','abc','custom','secret','api','',1,20,10,70,10,3,0,0,null,100,200);")
        self.sync()
        self.change('update session_model_usage set input_tokens=input_tokens+7;')
        self.sync(); self.sync()
        self.assertEqual(self.db.execute('select sum(tokens) from usage').fetchone(),(227,))
        self.assertEqual(self.db.execute("select fresh from changes where kind='delta'").fetchone(),(7,))

    def test_duplicate_rollback(self):
        self.sync(); self.make(self.h/'profiles'/'clone')
        with self.assertRaises(ValueError): self.sync()
        self.assertEqual(self.db.execute('select count(*) from profiles').fetchone(),(1,))

    def test_pricing_and_efficiency(self):
        self.change("update session_model_usage set model='gemini-4-neon',billing_provider='antigravity-oauth',cache_write_tokens=0;")
        self.sync()
        row=self.db.execute('select estimated_usd,cache_hit_pct,tokens_per_session from agent_stats').fetchone()
        self.assertAlmostEqual(row[0],0.0002205)
        self.assertAlmostEqual(row[1],100*70/90)
        self.assertEqual(row[2],100)
        self.change('update session_model_usage set estimated_cost_usd=0.5;')
        self.sync()
        self.assertEqual(self.db.execute('select estimated_usd from agent_stats').fetchone()[0],0.5)

    def test_tier(self):
        self.change("update session_model_usage set model='gpt-6.2-sol',billing_provider='openai-codex',input_tokens=300000;")
        self.sync()
        self.assertEqual(self.db.execute('select basis from usage').fetchone()[0],'openai-high-context')

    def test_quota_history(self):
        f=self.h/'usage-center/data/quota/usage-cache.json'
        f.parent.mkdir(parents=True)
        item={'status':'current','observed_at':100,'windows':[{'id':'a','label':'Week','duration_minutes':10080,'remaining_percent':0,'resets_at':200}], 'model_limits':[{'id':'m','windows':[{'id':'b','remaining_percent':38}]}]}
        def publish():
            f.write_text(json.dumps({'providers':{'claude':item}}))
            self.sync()
        publish(); publish()
        self.assertEqual(self.db.execute('select count(*),sum(remaining) from quotas').fetchone(),(2,38))
        item['observed_at']=110;item['windows'][0]['remaining_percent']=101
        publish()
        self.assertEqual(self.db.execute('select count(*) from quotas').fetchone(),(3,))
        self.assertEqual(self.db.execute('select count(*) from current_quota where stale=0').fetchone()[0],0)
        now=int(e.time.time())
        item.update(status='stale',observed_at=now-300);item['windows'][0].update(remaining_percent=0,resets_at=now+900)
        publish()
        self.assertEqual(self.db.execute("select remaining from current_quota where stale=0 and bucket='account'").fetchall(),[(0,)])
        item['observed_at']=now-901;self.db.execute('delete from quotas');publish()
        self.assertEqual(self.db.execute('select count(*) from current_quota where stale=0').fetchone()[0],0)
        kept=self.db.execute('select count(*) from quotas').fetchone()
        f.write_text('not json');self.sync()
        self.assertEqual(self.db.execute('select count(*) from quotas').fetchone(),kept)

    def test_private_store(self):
        store=self.h/'center/data/usage.sqlite3'
        result=e.collect(self.h,store)
        self.assertEqual(result['profiles'],1)
        self.assertEqual(result['tokens'],110)
        self.assertEqual(store.stat().st_mode & 0o777,0o600)
        self.assertEqual(store.parent.stat().st_mode & 0o777,0o700)
        self.assertEqual(e.collect(self.h,store)['changes'],1)

    def test_separate_routes_and_aux(self):
        self.change("insert into session_model_usage select * from session_model_usage;update session_model_usage set billing_base_url='other' where rowid=2;insert into session_model_usage select * from session_model_usage where rowid=1;update session_model_usage set task='vision' where rowid=3;")
        self.sync();self.sync()
        self.assertEqual(self.db.execute('select sum(tokens) from usage').fetchone(),(330,))

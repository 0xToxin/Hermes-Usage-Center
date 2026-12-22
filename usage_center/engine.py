"""Reads token counts from the local Hermes databases. No remote requests."""
import hashlib
import json
import sqlite3
import time
from contextlib import closing

from .paths import HOME, STORE

SCHEMA = """
CREATE TABLE IF NOT EXISTS quotas(
 provider TEXT, bucket TEXT, window TEXT, observed INTEGER, minutes INTEGER,
 remaining REAL CHECK(remaining BETWEEN 0 AND 100), resets INTEGER,
 PRIMARY KEY(provider,bucket,window,observed));
CREATE TABLE IF NOT EXISTS feed(provider TEXT PRIMARY KEY, status TEXT, observed INTEGER);
CREATE TABLE IF NOT EXISTS outlook(provider TEXT, window TEXT, made INTEGER, resets INTEGER,
 status TEXT, exhausts INTEGER, pick INTEGER, PRIMARY KEY(provider,window));
CREATE VIEW IF NOT EXISTS current_quota AS SELECT q.*, o.status forecast, o.exhausts, coalesce(o.pick,0) pick, CASE WHEN
 q.observed=f.observed AND unixepoch()-q.observed BETWEEN 0 AND 900
 AND (q.resets IS NULL OR q.resets>unixepoch()) THEN 0 ELSE 1 END stale
 FROM quotas q LEFT JOIN feed f ON f.provider=q.provider
 LEFT JOIN outlook o ON o.provider=q.provider AND o.window=q.window AND q.bucket='account'
 AND unixepoch()-o.made<900 AND abs(coalesce(o.resets,0)-coalesce(q.resets,0))<600
 WHERE q.observed=(SELECT max(z.observed) FROM quotas z WHERE
 z.provider=q.provider AND z.bucket=q.bucket AND z.window=q.window);
CREATE TABLE IF NOT EXISTS profiles(name TEXT PRIMARY KEY, active INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ledger(
 key TEXT PRIMARY KEY, profile TEXT NOT NULL, session_id TEXT NOT NULL, parent_id TEXT,
 source TEXT, provider TEXT, model TEXT, task TEXT, mode TEXT,
 calls INTEGER, fresh INTEGER, output INTEGER, reads INTEGER, writes INTEGER, reasoning INTEGER,
 estimated_usd REAL, basis TEXT, recorded_usd REAL, cost_status TEXT,
 first_seen REAL, last_seen REAL, origin TEXT);
CREATE INDEX IF NOT EXISTS by_session ON ledger(profile,session_id);
CREATE VIEW IF NOT EXISTS usage AS SELECT *,fresh+reads+writes+output AS tokens FROM ledger;
CREATE VIEW IF NOT EXISTS agent_stats AS
 SELECT profile, count(distinct session_id) sessions, sum(calls) calls, sum(tokens) tokens,
 sum(estimated_usd) estimated_usd, sum(estimated_usd IS NULL) unpriced_rows,
 sum(case when estimated_usd is null then tokens else 0 end) unpriced_tokens,
 100.0*sum(reads)/nullif(sum(fresh+reads+writes),0) cache_hit_pct,
 1.0*sum(tokens)/count(distinct session_id) tokens_per_session,
 sum(estimated_usd)/count(distinct session_id) priced_usd_per_session,
 1.0*sum(tokens)/nullif(sum(calls),0) tokens_per_call,
 1.0*sum(fresh+reads+writes)/nullif(sum(output),0) input_output_ratio,
 sum(case when task<>'' or source='cron' then tokens else 0 end) scheduled_or_aux_tokens,
 sum(case when source='subagent' then tokens else 0 end) subagent_tokens
 FROM usage GROUP BY profile;
CREATE TABLE IF NOT EXISTS changes(
 id INTEGER PRIMARY KEY, key TEXT REFERENCES ledger(key) ON DELETE CASCADE,
 observed INTEGER, kind TEXT, calls INTEGER, fresh INTEGER, output INTEGER,
 reads INTEGER,writes INTEGER,reasoning INTEGER,estimated_usd REAL);
"""
FIELDS = ('api_call_count','input_tokens','output_tokens','cache_read_tokens','cache_write_tokens','reasoning_tokens')
QUERY = """
SELECT u.session_id,s.parent_session_id,s.source,u.billing_provider,u.model,u.task,u.billing_mode,
 u.billing_base_url,u.api_call_count,u.input_tokens,u.output_tokens,u.cache_read_tokens,
 u.cache_write_tokens,u.reasoning_tokens,u.estimated_cost_usd,u.actual_cost_usd,u.cost_status,
 u.first_seen,u.last_seen,'model' origin
 FROM session_model_usage u LEFT JOIN sessions s ON s.id=u.session_id
 UNION ALL
 SELECT s.id,s.parent_session_id,s.source,s.billing_provider,s.model,'',s.billing_mode,
 s.billing_base_url,s.api_call_count,s.input_tokens,s.output_tokens,s.cache_read_tokens,
 s.cache_write_tokens,s.reasoning_tokens,s.estimated_cost_usd,s.actual_cost_usd,s.cost_status,
 s.started_at,s.last_activity_at,'session'
 FROM sessions s WHERE (s.input_tokens+s.output_tokens+s.cache_read_tokens+s.cache_write_tokens>0 OR s.api_call_count>0)
 AND NOT EXISTS(SELECT 1 FROM session_model_usage u WHERE u.session_id=s.id)
"""

def price(r):
    if (r['estimated_cost_usd'] or 0)>0:
        return r['estimated_cost_usd'],'hermes-estimate'
    # Hermes agent/usage_pricing.py, USD per million; frozen catalog, not charges.
    provider,model=r['billing_provider'],r['model']
    counts=[r[k] or 0 for k in FIELDS[1:5]]
    gemini={'gemini-4-neon':(3,15,.15,0),'gemini-4-hydrogen':(1.5,7.5,.075,0)}
    if provider in ('antigravity-oauth','gemini') and model in gemini and not counts[3]:
        rates,basis=gemini[model],'google-2026-11'
    elif provider=='openai-codex' and model in ('gpt-6.1-sol','gpt-6.2-sol'):
        rates,basis=(2,10,.10,2.5),'openai-standard'
        if counts[0]+counts[2]+counts[3]>272000:
            if r['api_call_count']==1:
                rates,basis=(4,15,.20,5),'openai-high-context'
            else:
                basis='openai-standard-tier-proxy'
    elif provider=='nous' and (model or '').endswith(':free'):
        return 0.0,'explicit-free-route'
    else:
        return None,'unpriced'
    return sum(n*rate for n,rate in zip(counts,rates))/1e6,basis


def ingest(db,profile,r,now):
    dims = [r[x] for x in ('session_id','model','billing_provider','billing_base_url','billing_mode','task','origin')]
    key = hashlib.sha256(json.dumps(dims).encode()).hexdigest()
    old = db.execute('SELECT calls,fresh,output,reads,writes,reasoning,estimated_usd,profile FROM ledger WHERE key=?',(key,)).fetchone()
    nums = tuple(int(r[k] or 0) for k in FIELDS)
    estimate,basis = price(r)
    values = (key,profile,r['session_id'],r['parent_session_id'],r['source'],r['billing_provider'],r['model'],r['task'],r['billing_mode'],*nums,estimate,basis,r['actual_cost_usd'] or None,r['cost_status'],r['first_seen'],r['last_seen'],r['origin'])
    if old and old[-1]!=profile:
        raise ValueError('Duplicate session across profiles: '+old[-1]+' and '+profile)
    if not old:
        db.execute('INSERT INTO ledger VALUES ('+','.join('?'*len(values))+')',values)
    else:
        db.execute('UPDATE ledger SET parent_id=?,source=?,calls=?,fresh=?,output=?,reads=?,writes=?,reasoning=?,estimated_usd=?,basis=?,recorded_usd=?,cost_status=?,first_seen=?,last_seen=? WHERE key=?',values[3:5]+values[9:-1]+(key,))
    if not old or tuple(old[:7])!=(*nums,estimate):
        diff = [v-(old[i] if old else 0) for i,v in enumerate(nums)]
        kind = 'baseline' if not old else ('correction' if min(diff)<0 else 'delta')
        cost = estimate-(old[6] or 0 if old else 0) if estimate is not None else None
        db.execute('INSERT INTO changes VALUES(NULL,?,?,?,?,?,?,?,?,?,?)',(key,now,kind,*diff,cost))


def sources(home):
    yield 'default',home/'state.db'
    for p in sorted((home/'profiles').glob('*')):
        if p.name.startswith('.') or p.is_symlink() or not p.is_dir():
            continue
        if (p/'state.db').is_file() or (p/'config.yaml').is_file():
            if p.name=='default':
                raise ValueError('Ambiguous default profile')
            yield p.name,p/'state.db'


def sync(db,home):
    db.execute("PRAGMA foreign_keys=ON")
    old=db.execute("SELECT sql FROM sqlite_master WHERE name='current_quota'").fetchone()
    if old and 'outlook' not in old[0]:
        db.executescript('BEGIN IMMEDIATE;DROP VIEW current_quota;'+SCHEMA+'COMMIT;')
    db.executescript(SCHEMA)
    now = int(time.time())
    with db:
        db.execute('UPDATE profiles SET active=0')
        for profile,f in sources(home):
            db.execute('INSERT OR REPLACE INTO profiles VALUES(?,1)',(profile,))
            if f.is_symlink():
                raise ValueError("Symlinked source: "+profile)
            if not f.is_file():
                continue
            with closing(sqlite3.connect(f.as_uri()+'?mode=ro',uri=True,timeout=5)) as source:
                source.row_factory=sqlite3.Row
                source.execute('PRAGMA query_only=ON')
                source.execute('BEGIN')
                rows=source.execute(QUERY).fetchall()
                detailed={r['session_id'] for r in rows if r['origin']=='model'}
                db.executemany("DELETE FROM ledger WHERE profile=? AND session_id=? AND origin='session'",[(profile,s) for s in detailed])
                for row in rows:
                    if row['origin']=='session' and db.execute("SELECT 1 FROM ledger WHERE profile=? AND session_id=? AND origin='model'",(profile,row['session_id'])).fetchone():
                        continue
                    ingest(db,profile,row,now)

        read_quota(db,home,now)
        verify(db)


def read_quota(db,home,now):
    # Use existing readers' atomic output. Do not read any credentials or initiate refreshes.
    try:
        data=json.loads((home/'usage-center/data/quota/usage-cache.json').read_bytes())
    except (OSError,ValueError):
        data={}
    feeds=data.get('providers',{}) if isinstance(data,dict) else {}
    for key,name in [('codex','openai-codex'),('claude','anthropic'),('antigravity','antigravity-oauth')]:
        item=feeds.get(key) if isinstance(feeds,dict) else None
        item=item if isinstance(item,dict) else {}
        timestamp=item.get('observed_at')
        valid=type(timestamp) in (float,int) and 0<timestamp<=now+60
        status=item.get('status') if valid and item.get('status') in ('current','stale') else 'unavailable'
        db.execute('INSERT OR REPLACE INTO feed VALUES(?,?,?)',(name,status,timestamp if valid else None))
        if status=='unavailable':
            continue
        others=item.get('model_limits')
        for group in [item]+(others if isinstance(others,list) else []):
            if not isinstance(group,dict) or not isinstance(group.get('windows'),list):
                continue
            bucket='account' if group is item else group.get('id')
            if not isinstance(bucket,str) or not bucket:
                continue
            for win in group['windows']:
                if not isinstance(win,dict) or not isinstance(win.get('id'),str):
                    continue
                pct=win.get('remaining_percent')
                if type(pct) not in (int,float) or not 0<=pct<=100:
                    continue
                minutes=win.get('duration_minutes')
                resets=win.get('resets_at')
                db.execute('INSERT OR IGNORE INTO quotas VALUES(?,?,?,?,?,?,?)',(
                    name,bucket,win['id'],timestamp,minutes if type(minutes)==int else None,
                    pct,resets if type(resets) in (int,float) and resets>0 else None))


def report(db):
    result=dict(zip(('rows','tokens','calls','unpriced_rows','unpriced_tokens','partial_usd','history_start'),
        db.execute("""SELECT count(*),coalesce(sum(tokens),0),coalesce(sum(calls),0),
        count(*)-count(estimated_usd),coalesce(sum(CASE WHEN estimated_usd IS NULL THEN tokens ELSE 0 END),0),
        round(sum(estimated_usd),2),date(min(first_seen),'unixepoch') FROM usage""").fetchone()))
    result['profiles']=db.execute('SELECT count(*) FROM profiles WHERE active=1').fetchone()[0]
    result['changes']=db.execute('SELECT count(*) FROM changes').fetchone()[0]
    result['quota_history']=db.execute('SELECT count(*) FROM quotas').fetchone()[0]
    result['fresh_windows']=dict(db.execute('SELECT provider,count(*) FROM current_quota WHERE stale=0 GROUP BY provider'))
    return result


def verify(db):
    if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok' or db.execute('PRAGMA foreign_key_check').fetchone():
        raise ValueError('Store consistency check failed')
    mismatch=db.execute("""SELECT count(*) FROM ledger l LEFT JOIN
        (SELECT key,sum(calls) c,sum(fresh) f,sum(output) o,sum(reads) r,sum(writes) w,sum(reasoning) t
        FROM changes GROUP BY key) d ON d.key=l.key WHERE d.key IS NULL OR
        (l.calls,l.fresh,l.output,l.reads,l.writes,l.reasoning)<>(d.c,d.f,d.o,d.r,d.w,d.t)""").fetchone()[0]
    if mismatch:
        raise ValueError('Changes do not reconcile with source counters')


def collect(home,store):
    if not (home/'state.db').is_file():
        raise FileNotFoundError('Missing default Hermes database')
    store.parent.mkdir(parents=True,mode=0o700,exist_ok=True)
    if store.parent.is_symlink() or store.is_symlink():
        raise ValueError('Refusing redirected data store')
    store.parent.chmod(0o700)
    if not store.exists():
        store.touch(mode=0o600,exist_ok=False)
    store.chmod(0o600)
    with closing(sqlite3.connect(store,timeout=10)) as db:
        sync(db,home)
    with closing(sqlite3.connect(store.as_uri()+'?mode=ro',uri=True)) as db:
        verify(db)
        return report(db)

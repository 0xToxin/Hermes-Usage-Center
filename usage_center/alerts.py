"""Quota, forecast and unusual usage alerts. Keeps one current state per quota, never a log."""
import fcntl
import json
import os
import sqlite3
import sys
import time
from contextlib import closing
from datetime import datetime

from . import forecast, store
from .paths import DATA, HOME, STORE

STATE=DATA/'quota-flags.json'
PROVIDERS={'openai-codex':(1,'OpenAI'),'anthropic':(2,'Anthropic'),'antigravity-oauth':(3,'Antigravity')}

def quiet(cfg,now):
    t=datetime.fromtimestamp(now).strftime('%H:%M')
    start,end=cfg['start'],cfg['end']
    return cfg['on'][11] and (start<=t<end if start<=end else t>=start or t<end)

def evaluate(rows,cfg,state,now):
    alerts=[]
    switches=cfg['on']
    silent=quiet(cfg,now)
    for row in rows:
        provider,minutes=row['provider'],row['minutes']
        if provider not in PROVIDERS or minutes not in (300,10080) or row['bucket']!='account':continue
        value,reset,seen=row['remaining'],row['resets'],row['observed']
        if (row['stale'] or not reset or reset<=now or not seen or not 0<=now-seen<=900
                or type(value) not in (float,int) or not 0<=value<=100):continue
        index,name=PROVIDERS[provider]
        active=switches[0] and switches[index]
        key=f'{provider}:{minutes}'
        old=state.get(key)
        if old and seen<old['seen']:continue
        # Some providers round reset times or slide them slightly on every read.
        rollover=old and seen>=old['reset'] and reset>old['reset']
        if not old or rollover:
            restore=bool(rollover and old['low'] and value>cfg['warn'] and now-old['reset']<minutes*60)
            state[key]=dict(level=0,low=False,opp=False,restore=restore)
        s=state[key];s.update(reset=reset,seen=seen)
        level=3 if value==0 else 2 if value<=cfg['crit'] else 1 if value<=cfg['warn'] else 0
        s['low']|=bool(level and active)
        if not active or level:s['restore']=False
        opportunity=0<reset-now<=cfg['minutes']*60 and value>=cfg['left'] and level==0
        # Establish a baseline on install. Recheck current conditions after quiet hours.
        if not old or not active:
            s['level']=max(s['level'],level);s['opp']|=opportunity
            continue
        if silent:continue
        label=f"{name} · {'Session' if minutes==300 else 'Weekly'}"
        reset_time=datetime.fromtimestamp(reset).strftime('%H:%M' if minutes==300 else '%a %H:%M')
        event=None
        if level>s['level']:
            s['level']=level
            if switches[level+3]: event=['','Low','Critical','Exhausted'][level]
        if s['restore']:
            s['restore']=False
            if switches[7]:event='Quota restored'
        if opportunity and not s['opp']:
            s['opp']=True
            if not event and switches[8]:event='Reset opportunity'
        if event:alerts.append(f'{label} · {event}: {value:g}% left. Resets {reset_time}.')
    return alerts

def foresee(rows,results,found,cfg,state,now):
    """Forecast and unusual usage alerts. Quiet hours leave every flag untouched."""
    alerts=[]
    on=cfg['on']
    if quiet(cfg,now) or not on[0]:return alerts
    for row in rows:
        provider,minutes=row['provider'],row['minutes']
        s=state.get(f'{provider}:{minutes}')
        if provider not in PROVIDERS or s is None or row['bucket']!='account' or row['stale'] or not row['resets'] or row['resets']<=now:continue
        index,name=PROVIDERS[provider]
        status,ends=results.get((provider,minutes),(None,None))
        if not (on[index] and on[9] and row['remaining']>cfg['crit'] and forecast.early(row,status,ends,cfg['pace'])):
            s['ahead']=0
            continue
        # Two checks in a row, so a single burst does not raise an alert.
        s['ahead']=s.get('ahead',0)+1
        if s['ahead']<2 or s.get('told'):continue
        s['told']=True
        clock=lambda t:datetime.fromtimestamp(t).strftime('%H:%M' if minutes==300 else '%a %H:%M')
        alerts.append(f"{name} · {'Session' if minutes==300 else 'Weekly'}: at this pace it runs out around {clock(ends)}. {row['remaining']:g}% left, resets {clock(row['resets'])}.")
    if on[10]:
        for name,(tokens,times) in sorted(found.items()):
            key='agent:'+name
            if now-state.get(key,{}).get('at',0)<forecast.COOLDOWN:continue
            state[key]={'at':now}
            alerts.append(f"{name.replace('-',' ').title()} · Unusual usage: {tokens/1e6:.1f}M tokens in the last hour, {times:.1f}× its usual.".replace('.0×','×'))
    return alerts

def run(rows,cfg,now,path,send,results=None,found=None):
    with path.with_suffix('.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        state=json.loads(path.read_bytes()) if path.exists() else {}
        messages=evaluate(rows,cfg,state,now)+foresee(rows,results or {},found or {},cfg,state,now)
        if messages:
            result=send('Hermes Usage Center','\n'.join(messages))
            if result not in ('sent','filtered','muted','skipped','accepted','unpaired'):return 'failed'
        store.write_json(path,state)
        return 'active'

def outcome(status,body):
    if status!=200:return 'failed'
    try:d=json.loads(body)
    except ValueError:return 'failed'
    if not isinstance(d,dict):return 'failed'
    if d.get('status') in ('muted','filtered','skipped'):return d['status']
    if type(d.get('sent')) is int:return 'sent' if d['sent']>0 else 'failed'
    return 'accepted' if d.get('status')=='sent' else 'failed'

def deliver(title,body):
    sys.path[:0]=[str(HOME/'plugins/hermes-mobile-app-connector')]
    try:from push import adapter
    except ImportError:return 'unpaired'
    if adapter.pairing.active_home().resolve()!=HOME.resolve():return 'failed'
    relay,key=adapter._relay_settings()
    if not relay or not key:return 'unpaired'
    # Use the connector's existing preview encryption and authenticated relay.
    # No session or message-store side effects and no copied credentials.
    status,raw=adapter._post_notify(relay,key,{'kind':'delivery','title':title,'body':body})
    return outcome(status,raw)

def test():
    with (STATE.parent/'quota-test.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if os.fstat(lock.fileno()).st_size and time.time()-os.fstat(lock.fileno()).st_mtime<60:return 'cooldown'
        lock.seek(0);lock.truncate();lock.write('1');lock.flush()
        return deliver('Hermes Usage Center','Test notification · Quota alerts are connected. No action needed.')

def outlook(db,now):
    """Forecast every account window and keep only the latest result for the dashboards."""
    rows=[dict(r) for r in db.execute("select * from current_quota where bucket='account'")]
    results={}
    for r in rows:
        history=db.execute("select observed,remaining,resets from quotas where provider=? and bucket='account' and window=? and observed>=?",(r['provider'],r['window'],now-2*forecast.DAY)).fetchall()
        results[r['provider'],r['minutes']]=forecast.pace(r,[tuple(h) for h in history],now)
    pick=forecast.choose(rows,results)
    with db:
        db.execute('delete from outlook')
        db.executemany('insert into outlook values(?,?,?,?,?,?,?)',[(r['provider'],r['window'],now,r['resets'],*results[r['provider'],r['minutes']],int(r['provider']==pick)) for r in rows])
    return rows,results

def live_usage(db,now):
    # The first import has no real hours, and older sessions found later are not new usage.
    start=db.execute('select min(observed) from changes').fetchone()[0]
    return [tuple(r) for r in db.execute("""select l.profile,c.observed,c.fresh+c.reads+c.writes+c.output from changes c join ledger l on l.key=c.key
        where c.observed>=? and not (c.kind='baseline' and coalesce(l.last_seen,l.first_seen,0)<?)""",(now-28*forecast.DAY,start))]

def check():
    now=int(time.time())
    cfg=store.settings()
    with closing(sqlite3.connect(STORE,timeout=10)) as db:
        db.row_factory=sqlite3.Row
        rows,results=outlook(db,now)
        found=forecast.unusual(live_usage(db,now),now,cfg['sensitivity'])
    return run(rows,cfg,now,STATE,deliver,results,found)

def paired():
    sys.path[:0]=[str(HOME/'plugins/hermes-mobile-app-connector')]
    try:
        from push import adapter
        return all(adapter._relay_settings())
    except Exception:
        return False

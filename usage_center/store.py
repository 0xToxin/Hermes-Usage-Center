"""Queries and settings shared by the Desktop backend, the alerts and the phone view."""
import json
import os
import re
import sqlite3
import tempfile
import time
from contextlib import closing

from .paths import CONFIG, DATA, STORE

# Use baseline counters once; later polls contribute only the delta. No guessed hourly distribution.
ROWS="""SELECT l.profile,l.session_id AS sid,l.source,l.provider,l.model,l.task,l.basis,
 c.kind,CASE WHEN c.kind='baseline' THEN coalesce(l.first_seen,l.last_seen,c.observed)
 ELSE c.observed END AS ts,l.last_seen AS last,c.calls,c.fresh,c.output,c.reads,c.writes,c.reasoning,
 c.fresh+c.reads+c.writes+c.output AS tokens,
 CASE WHEN l.estimated_usd IS NULL THEN NULL ELSE c.estimated_usd END AS cost
 FROM changes c JOIN ledger l ON c.key=l.key ORDER BY ts DESC,c.id DESC"""

def read(c,query):
    return [dict(r) for r in c.execute(query)]

def connect():
    db=sqlite3.connect(STORE.as_uri()+'?mode=ro',uri=True,timeout=5)
    db.row_factory=sqlite3.Row
    return db

def report(rows=ROWS):
    with closing(connect()) as db:
        db.execute('BEGIN')
        return dict(profiles=read(db,'select name,active from profiles order by name'),
                    rows=read(db,rows),quota=read(db,'select * from current_quota'),
                    history=read(db,'select provider,bucket,window,observed,remaining from quotas where observed>=unixepoch()-604800 order by observed'),
                    updated=int(STORE.stat().st_mtime),now=int(time.time()))

PREFS=CONFIG/'settings.json'
DEFAULTS=dict(on=[True]*12,warn=25,crit=10,start='23:00',end='07:00',minutes=60,left=50,sensitivity=1,pace=1)

def valid(x):
    return (isinstance(x,dict) and x.keys()==DEFAULTS.keys() and isinstance(x['on'],list)
        and len(x['on'])==12 and all(type(t)==bool for t in x['on'])
        and all(type(x[k])==int for k in ('warn','crit','minutes','left','sensitivity','pace'))
        and 0<x['crit']<x['warn']<=100 and 5<=x['minutes']<=240 and 1<=x['left']<=100
        and 0<=x['sensitivity']<=2 and 0<=x['pace']<=2
        and all(isinstance(x[k],str) and re.fullmatch(r'(?:[01][0-9]|2[0-3]):[0-5][0-9]',x[k]) for k in ('start','end')))

def settings():
    if not PREFS.exists():
        return DEFAULTS
    data=json.loads(PREFS.read_text())
    if not valid(data):
        raise ValueError('Invalid saved settings')
    return data

def write_json(path,data):
    path.parent.mkdir(parents=True,mode=0o700,exist_ok=True)
    if path.parent.is_symlink() or path.is_symlink():
        raise OSError('Unexpected location: '+path.name)
    with tempfile.NamedTemporaryFile(mode='w',dir=path.parent,delete=False) as f:
        json.dump(data,f,indent=2);f.flush();os.fsync(f.fileno())
    os.replace(f.name,path)

def health():
    try:
        x=json.loads((DATA/'collection.json').read_bytes())
        fresh=0<=time.time()-x['finished']<660
        return {'ready':fresh and x.get('alerts')=='active','paired':x.get('alerts')!='unpaired','background':fresh}
    except (ValueError,OSError,KeyError,TypeError):
        return {'ready':False,'paired':True,'background':False}

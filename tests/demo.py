"""An invented Hermes home: made-up agents, sessions and quota readings."""
import json
import sqlite3
import time

AGENTS = ('default', 'beacon', 'relay', 'scout', 'pulse')
MODELS = (('openai-codex', 'gpt-6.2-sol'), ('anthropic', 'claude-sonnet-5'), ('antigravity-oauth', 'gemini-4-neon'))
SESSIONS = """create table sessions(id,source,parent_session_id,model,billing_provider,billing_base_url,billing_mode,
 api_call_count,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,reasoning_tokens,estimated_cost_usd,
 actual_cost_usd,cost_status,started_at,last_activity_at)"""
USAGE = """create table session_model_usage(session_id,model,billing_provider,billing_base_url,billing_mode,task,
 api_call_count,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,reasoning_tokens,estimated_cost_usd,
 actual_cost_usd,cost_status,first_seen,last_seen)"""


def build(home, now=None):
    now = int(now or time.time())
    for a, agent in enumerate(AGENTS):
        root = home if agent == 'default' else home/'profiles'/agent
        root.mkdir(parents=True, exist_ok=True)
        (root/'state.db').unlink(missing_ok=True)
        db = sqlite3.connect(root/'state.db')
        db.execute(SESSIONS)
        db.execute(USAGE)
        for day in range(40):
            provider, model = MODELS[(a+day) % 3]
            tokens = 4000*(6-a)*(1+(day*7+a*3) % 5)
            when = now-day*86400-1800*(a+1)
            source = ('gui', 'subagent', 'cron')[(a+day) % 3]
            cost = None if day % 9 == 0 else tokens*2e-6
            sid = f'demo-{agent}-{day}'
            row = (3+day % 4, tokens//4, tokens//10, tokens-tokens//4-tokens//10, 0, 0, cost, None, None, when-600, when)
            db.execute('insert into sessions values('+','.join('?'*18)+')', (sid, source, None, model, provider, 'https://private.example', 'x', *row))
            db.execute('insert into session_model_usage values('+','.join('?'*17)+')', (sid, model, provider, 'https://private.example', 'x', '', *row))
        db.commit()
        db.close()
    quota(home, now)


def quota(home, now, values=((0, 68), (64, 34), (70, 71))):
    cache = home/'usage-center/data/quota/usage-cache.json'
    cache.parent.mkdir(parents=True, exist_ok=True)
    resets = ((12000, 450000), (8000, 90000), (15000, 430000))
    cache.write_text(json.dumps({'schema_version': 1, 'generated_at': now, 'providers': {
        key: {'id': key, 'status': 'current', 'observed_at': now, 'source': 'demo', 'error_code': None, 'model_limits': [],
              'windows': [{'id': f'{key}:{m}', 'label': label, 'duration_minutes': m, 'used_percent': 100-values[i][j],
                           'remaining_percent': values[i][j], 'resets_at': now+resets[i][j]}
                          for j, (m, label) in enumerate(((300, '5h'), (10080, 'Week')))]}
        for i, key in enumerate(('codex', 'claude', 'antigravity'))}}))

"""Usage Center backend for Hermes Desktop. Counters only: no model calls, no conversation text."""
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, HTTPException, Response
from fastapi.concurrency import run_in_threadpool

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from usage_center import engine, paths, store  # noqa: E402
from usage_center.quota.service import AuthenticationNotRequired, AuthenticationUnavailable, UsageService  # noqa: E402

router = APIRouter()
lock = threading.Lock()
last_sync = 0
quota = UsageService(paths.QUOTA)


@router.get('/report')
def report(response: Response):
    response.headers['Cache-Control'] = 'private, no-store'
    return store.report()


@router.post('/sync')
def sync(response: Response):
    global last_sync
    with lock:
        if time.time()-last_sync > 5:
            engine.collect(paths.HOME, paths.STORE)
            last_sync = int(time.time())
    return {**report(response), 'updated': last_sync}


@router.get('/settings')
def settings():
    try:
        return store.settings()
    except ValueError as error:
        raise HTTPException(422, str(error)) from error


@router.post('/settings')
def save(body: dict):
    if not store.valid(body):
        raise HTTPException(422, 'Invalid thresholds or time')
    with lock:
        store.write_json(store.PREFS, body)
    return store.settings()


@router.post('/test-push')
def test_push(body: dict):
    if body != {'action': 'test'}:
        raise HTTPException(400, 'Only a fixed test is supported')
    command, env = paths.child('test-alert')
    try:
        result = subprocess.run(command, timeout=30, capture_output=True, text=True, env=env)
        status = result.stdout.strip()
    except (OSError, subprocess.TimeoutExpired):
        status = 'failed'
    known = ('sent', 'accepted', 'muted', 'filtered', 'skipped', 'cooldown', 'unpaired')
    return {'status': status if status in known else 'failed'}


@router.get('/alert-health')
def alert_health():
    return store.health()


# Status bar: provider quota, from the vendored reader (see THIRD_PARTY_NOTICES.md).
@router.get('/usage')
async def usage():
    return await run_in_threadpool(quota.get)


@router.post('/refresh')
async def refresh():
    return await run_in_threadpool(quota.refresh)


@router.post('/authentication/{provider}', status_code=202)
async def reauthenticate(provider: Literal['claude', 'codex']):
    try:
        return await run_in_threadpool(quota.launch_reauthentication, provider)
    except AuthenticationNotRequired as error:
        raise HTTPException(409, str(error)) from error
    except AuthenticationUnavailable as error:
        raise HTTPException(503, str(error)) from error

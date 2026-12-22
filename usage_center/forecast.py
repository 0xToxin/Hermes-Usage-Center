"""Pace, unusual usage and provider choice. Plain arithmetic, no model calls."""
from statistics import median

HOUR,DAY=3600,86400
# look back, minimum span, minimum readings, minimum drop in percentage points
RULES={300:(HOUR,900,3,3),10080:(DAY,12*HOUR,6,2)}
MARGIN=(.20,.10,0)      # share of the window: Low, Balanced, High sensitivity
FACTOR=(5,3,2)
LEARN_DAYS,LEARN_HOURS,LEARN_DISTINCT=7,8,3
FLOOR=1_000_000
COOLDOWN=6*HOUR

def pace(row,history,now):
    """(status, exhausts). history: (observed, remaining, resets) for this window."""
    minutes,left,reset=row['minutes'],row['remaining'],row['resets']
    if minutes not in RULES or row['stale'] or not reset or reset<=now or left is None:return None,None
    if left==0:return 'reached',None
    look,span,count,drop=RULES[minutes]
    # Only this cycle: a reset in between would hide or invent consumption.
    pts=sorted((o,r) for o,r,z in history if z and abs(z-reset)<600 and row['observed']-look<=o<=row['observed'])
    if len(pts)<count or pts[-1][0]-pts[0][0]<span:return 'learning',None
    used,took=pts[0][1]-left,pts[-1][0]-pts[0][0]
    if used<drop:return 'lasts',None
    ends=int(row['observed']+left*took/used)
    return ('runs_out',ends) if ends<reset else ('lasts',None)

def early(row,status,exhausts,level):
    return status=='runs_out' and row['resets']-exhausts>=MARGIN[level]*row['minutes']*60

def choose(rows,results):
    """Provider with the most weekly quota to spare for the time left; None if nothing is safe."""
    best=None
    for p in {r['provider'] for r in rows}:
        w={r['minutes']:r for r in rows if r['provider']==p}
        if set(w)<{300,10080} or any(w[k]['stale'] or not w[k]['resets'] for k in RULES):continue
        s,k=w[300],w[10080]
        if s['remaining']<=15 or k['remaining']<=10:continue
        if any(results.get((p,n),(None,))[0]=='runs_out' for n in RULES):continue
        spare=k['remaining']-100*max(0,k['resets']-k['observed'])/(7*DAY)
        if best is None or (spare,s['remaining'])>best[0]:best=((spare,s['remaining']),p)
    return best and best[1]

def unusual(events,now,level):
    """events: (profile, observed, tokens) recorded live, never the first import."""
    found={}
    for name in {e[0] for e in events}:
        mine=[(o,t) for p,o,t in events if p==name]
        recent=sum(t for o,t in mine if now-HOUR<o<=now)
        hours={}
        for o,t in mine:
            if o<=now-HOUR:hours[(now-HOUR-o)//HOUR]=hours.get((now-HOUR-o)//HOUR,0)+t
        active=sorted(v for v in hours.values() if v>0)
        days={o//DAY for o,t in mine if o<=now-HOUR and t>0}
        if (now-min(o for o,t in mine)<LEARN_DAYS*DAY or len(active)<LEARN_HOURS
                or len(days)<LEARN_DISTINCT):continue
        usual=median(active)
        top=active[min(len(active)-1,int(.9*len(active)))]
        if recent>max(FACTOR[level]*usual,1.25*top,FLOOR):found[name]=(recent,recent/usual)
    return found

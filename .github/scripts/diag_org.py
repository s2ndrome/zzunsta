# 임시 점검: 소속 기능이 서버에 있는지 (상태 코드 · 있음/없음만 찍음)
import os, json, urllib.request, urllib.error
U = 'https://deduzyzoumbinwynwejz.supabase.co/rest/v1/'
K = os.environ['SB_SERVICE']
def call(p, body=None):
    r = urllib.request.Request(U + p, data=None if body is None else json.dumps(body).encode(), headers={'apikey': K, 'Authorization': 'Bearer ' + K, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(r, timeout=30) as x: return x.status, json.load(x)
    except urllib.error.HTTPError as e: return e.code, None
s, _ = call('zu_worlds?select=orgs&limit=1'); print('zu_worlds.orgs column:', s)
s, _ = call('acc_profs?select=org&limit=1'); print('acc_profs.org column:', s)
s, w = call('rpc/zu_work_worlds', {}); print('zu_work_worlds:', s, 'has orgs key:', all('orgs' in v for v in (w or {}).values()) if w else None, 'worlds:', len(w or {}))
for fn, b in (('zu_world_orgs', {'wid': 0, 'og': []}), ('zz_prof_org', {'ck': 'x', 'og': ''})):
    s, _ = call('rpc/' + fn, b); print(fn, 'exists' if s != 404 else 'MISSING', s)

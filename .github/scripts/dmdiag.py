# 임시 점검: 디엠 연동 (숫자 · 상태만 찍음. 내용 · 아이디 · 키는 안 찍음)
import os, json, urllib.request, urllib.error, collections, datetime as dt, re
U = os.environ['SUPABASE_URL'].rstrip('/'); K = os.environ['SUPABASE_SERVICE_KEY']
H = {'apikey': K, 'Authorization': 'Bearer ' + K, 'Content-Type': 'application/json'}
def get(q):
    with urllib.request.urlopen(urllib.request.Request(U + '/rest/v1/' + q, headers=H), timeout=30) as r:
        return json.loads(r.read())
def rpc(fn, body, key=None):
    h = dict(H) if key is None else {'apikey': key, 'Content-Type': 'application/json'}
    try:
        with urllib.request.urlopen(urllib.request.Request(U + '/rest/v1/rpc/' + fn, data=json.dumps(body).encode(), headers=h, method='POST'), timeout=30) as r:
            return r.status, ''
    except urllib.error.HTTPError as e:
        try: d = json.loads(e.read() or b'{}')
        except Exception: d = {}
        return e.code, str(d.get('code') or '') + (' bad-key' if 'bad key' in str(d.get('message') or '') else '') + (' missing' if 'Could not find' in str(d.get('message') or '') else '')
since = (dt.datetime.utcnow() - dt.timedelta(days=4)).strftime('%Y-%m-%dT%H:%M:%S')
acc = {a['id']: a for a in get('accounts?select=id,ckey,site,owner&limit=5000')}
def site(a):
    if not a: return '?'
    return a.get('site') or (str(a.get('ckey') or '').split('-')[0] if '-' in str(a.get('ckey') or '') else 'zz')
def isuser(a): return bool(a and re.search(r'(^|-)me(_[a-z0-9]+)?$', str(a.get('ckey') or '')))
dms = get(f'dms?select=from_acc,to_acc,bot,image,created_at&created_at=gt.{since}&order=created_at.asc&limit=5000')
print('디엠 (4일):', len(dms), '사진:', sum(1 for d in dms if d.get('image')))
c = collections.Counter()
for d in dms:
    a, b = acc.get(d['from_acc']), acc.get(d['to_acc'])
    c[(site(a) + ('/유저' if isuser(a) else '/캐릭터'), site(b) + ('/유저' if isuser(b) else '/캐릭터'), '봇' if d.get('bot') else '사람')] += 1
for k, v in sorted(c.items(), key=lambda x: -x[1])[:25]: print(' ', ' → '.join(k[:2]), k[2], v)
# 캐릭터 계정으로 온 사람 디엠 중 아직 답 없는 것 (대화별 마지막 메시지 기준)
last = {}
for d in dms:
    k = frozenset((d['from_acc'], d['to_acc'])); last[k] = d
un = collections.Counter(); age = collections.Counter()
now = dt.datetime.utcnow()
for k, d in last.items():
    b = acc.get(d['to_acc']); a = acc.get(d['from_acc'])
    if b and not isuser(b) and not d.get('bot'):
        un[site(b)] += 1
        h = (now - dt.datetime.fromisoformat(d['created_at'][:19])).total_seconds() / 3600
        age[(site(b), '1시간 안' if h < 1 else '하루 안' if h < 24 else '하루 넘음')] += 1
print('답 없는 캐릭터 디엠 (대화 수):', dict(un)); print('  나이:', dict(age))
# 함수 있는지 (가짜 키로 불러 봄 → bad-key 면 있음)
pub = os.environ.get('SB_PUB', '')
for fn, body in (('bot_state', {'k': 'x', 'since': None}), ('bot_img', {'k': 'x', 'ids': []}), ('bot_world_mates', {'k': 'x'}), ('zz_ver', {})):
    print('함수', fn, *rpc(fn, body, pub or None))

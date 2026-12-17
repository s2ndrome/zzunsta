# 임시 점검: 최근 12시간 댓글 중 오래된 게시물에 달린 것 → 종류별 개수만 (아이디 · 글 내용은 안 찍음)
import os, json, urllib.request, datetime as dt, collections
U = 'https://deduzyzoumbinwynwejz.supabase.co/rest/v1/'
K = os.environ['SB_SERVICE']
def get(p):
    r = urllib.request.Request(U + p, headers={'apikey': K, 'Authorization': 'Bearer ' + K})
    return json.load(urllib.request.urlopen(r, timeout=30))
T = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00'))
nw = dt.datetime.now(dt.timezone.utc)
since = (nw - dt.timedelta(hours=12)).isoformat().replace('+00:00', 'Z')
cm = get(f'comments?select=id,post,account,reply_to,created_at&created_at=gte.{since}&limit=5000')
acc = {a['id']: a for a in get('accounts?select=id,ckey,owner&limit=5000')}
pids = list({c['post'] for c in cm})
posts = {}
for i in range(0, len(pids), 80):
    for p in get('posts?select=id,account,created_at&id=in.(' + ','.join(pids[i:i + 80]) + ')'):
        posts[p['id']] = p
rids = list({c['reply_to'] for c in cm if c.get('reply_to')})
par = {}
for i in range(0, len(rids), 80):
    for x in get('comments?select=id,account,created_at&id=in.(' + ','.join(rids[i:i + 80]) + ')'):
        par[x['id']] = x
def kind(aid):
    a = acc.get(aid) or {}
    k = str(a.get('ckey') or '?')
    return k.split('-')[0] + (':me' if k.endswith('me') or k.endswith('-me') else ':char')
letters = {}
L = lambda aid: letters.setdefault(aid, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[len(letters) % 26])
print('comments 12h:', len(cm))
old = [c for c in cm if c['post'] in posts and (T(c['created_at']) - T(posts[c['post']]['created_at'])).total_seconds() > 86400 * 2]
print('on posts older than 2 days:', len(old))
grp = collections.Counter()
for c in old:
    pa = posts[c['post']]['account']
    rp = par.get(c.get('reply_to') or '')
    grp[(L(c['account']) + '(' + kind(c['account']) + ')', 'post_by ' + L(pa) + '(' + kind(pa) + ')', 'reply_to ' + (L(rp['account']) + '(' + kind(rp['account']) + ')' if rp else '-'))] += 1
for k, n in grp.most_common(15):
    print(n, ' | '.join(k))
print('hour histogram (KST) of old-post comments by commenter:')
h = collections.defaultdict(collections.Counter)
for c in old:
    h[(T(c['created_at']) + dt.timedelta(hours=9)).strftime('%H')][L(c['account'])] += 1
for k in sorted(h):
    print(k, dict(h[k]))
ages = collections.Counter(int((T(c['created_at']) - T(posts[c['post']]['created_at'])).total_seconds() // 86400) for c in old)
print('post age days:', dict(sorted(ages.items())))
print('distinct old posts:', len({c['post'] for c in old}))
# 첫 댓글 (reply 아님) 중 오래된 글
top = [c for c in old if not c.get('reply_to')]
print('top-level on old posts by:', dict(collections.Counter(L(c['account']) + '(' + kind(c['account']) + ')' for c in top)))

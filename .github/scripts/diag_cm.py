# 임시 점검: 최근 6시간 댓글이 많이 달린 게시물 → 개수만 (아이디 · 글 내용은 안 찍음)
import os, json, urllib.request, datetime as dt, collections
U = 'https://deduzyzoumbinwynwejz.supabase.co/rest/v1/'
K = os.environ['SB_SERVICE']
def get(p):
    r = urllib.request.Request(U + p, headers={'apikey': K, 'Authorization': 'Bearer ' + K})
    return json.load(urllib.request.urlopen(r, timeout=30))
since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=6)).isoformat().replace('+00:00', 'Z')
cm = get(f'comments?select=post,account,owner,reply_to,created_at&created_at=gte.{since}&limit=5000')
acc = {a['id']: a for a in get('accounts?select=id,ckey,owner&limit=5000')}
kind = lambda a: (a or {}).get('ckey', '?').split('-')[0] + ('-me' if str((a or {}).get('ckey', '')).endswith('me') else '-char')
print('comments 6h:', len(cm))
by = collections.defaultdict(list)
for c in cm: by[c['post']].append(c)
for i, (pid, l) in enumerate(sorted(by.items(), key=lambda x: -len(x[1]))[:5]):
    l.sort(key=lambda c: c['created_at'])
    ks = collections.Counter(kind(acc.get(c['account'])) for c in l)
    accs = collections.Counter(c['account'] for c in l)
    po = get(f'posts?select=account&id=eq.{pid}')
    print(f'post#{i}: n={len(l)} post_by={kind(acc.get(po[0]["account"])) if po else "?"} kinds={dict(ks)} accounts={len(accs)} top_counts={sorted(accs.values(), reverse=True)[:4]} owners={len(set(c["owner"] for c in l))} first={l[0]["created_at"][:16]} last={l[-1]["created_at"][:16]} replies={sum(1 for c in l if c["reply_to"])}')
    seq = ''.join('ABCDEFGH'[sorted(accs).index(c['account']) % 8] for c in l[-30:])
    print('   last30 order:', seq)

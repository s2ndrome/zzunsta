# 팔로우 점검: 개수만 찍음 (아이디 · 내용 안 찍음)
import json, os, urllib.request
URL = 'https://deduzyzoumbinwynwejz.supabase.co'
K = os.environ['SB_SERVICE']
H = {'apikey': K, 'Authorization': 'Bearer ' + K}
def get(p):
    with urllib.request.urlopen(urllib.request.Request(URL + '/rest/v1/' + p, headers=H), timeout=30) as r:
        return json.loads(r.read())
acc = {a['id']: a for a in get('accounts?select=id,owner,ckey,handle&limit=5000')}
fol = get('follows?select=follower,followee,status&limit=20000')
CH = lambda ck: bool(ck) and (ck.endswith('-ai') or ck.startswith('t-ai') or ck.startswith('cotalk-') and ck != 'cotalk-me' or ck in ('t-main',))
print('계정', len(acc), '팔로우', len(fol), 'ok', sum(f['status'] == 'ok' for f in fol))
for h in ['aiina', 'bichonzoa']:
    a = next((x for x in acc.values() if x['handle'] == h), None)
    if not a:
        print(h, '없음'); continue
    own = [x for x in acc.values() if x['owner'] == a['owner']]
    print(h, 'ckey', a['ckey'], '· 같은 주인 계정', len(own), '· 종류', sorted(set((x['ckey'] or '')[:9] for x in own)))
    for side, me, other in (('팔로워', 'followee', 'follower'), ('팔로잉', 'follower', 'followee')):
        l = [f for f in fol if f[me] == a['id']]
        ok = [f for f in l if f['status'] == 'ok']
        same = [f for f in ok if acc.get(f[other], {}).get('owner') == a['owner']]
        print(f'  {side}: 전체 {len(l)} · ok {len(ok)} · 대기 {len(l) - len(ok)} · ok 중 내 계정 {len(same)} · 다른 사람 {len(ok) - len(same)}')
    fs = {f['follower'] for f in fol if f['followee'] == a['id'] and f['status'] == 'ok'}
    fg = {f['followee'] for f in fol if f['follower'] == a['id'] and f['status'] == 'ok'}
    only = fg - fs
    print('  내가 팔로우만 하는(맞팔 아님)', len(only), '· 그 중 내 계정', sum(acc[x]['owner'] == a['owner'] for x in only), '· 종류', sorted(set((acc[x]['ckey'] or '')[:9] for x in only)))

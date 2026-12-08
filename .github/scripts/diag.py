"""점검: 계정별 게시물 개수 · 마지막 시각만 (글 내용 · 아이디 · 열쇠는 안 찍음)"""
import json, os, urllib.request
U = 'https://deduzyzoumbinwynwejz.supabase.co'
K = os.environ.get('SB_SERVICE') or ''

def get(path):
    h = {'apikey': K}
    if K.startswith('eyJ'):
        h['Authorization'] = 'Bearer ' + K
    with urllib.request.urlopen(urllib.request.Request(U + '/rest/v1/' + path, headers=h), timeout=60) as r:
        return json.loads(r.read() or '[]')

acc = get('accounts?select=id,ckey,owner,site,created_at&limit=1000')
us = {}
try:
    import urllib.request as _u
except Exception:
    pass
posts = get('posts?select=account,created_at,lid&order=created_at.desc&limit=5000')
cms = get('comments?select=account,created_at&order=created_at.desc&limit=200')
own = {}
for a in acc:
    own.setdefault(a['owner'], []).append(a)
oi = {o: f'o{i}' for i, o in enumerate(own)}
by = {}
for p in posts:
    by.setdefault(p['account'], []).append(p)
print('계정', len(acc), '게시물', len(posts))
for o, l in own.items():
    for a in sorted(l, key=lambda x: x['ckey']):
        ps = by.get(a['id']) or []
        print(oi[o], a['ckey'].split('-')[0] + '-' + ('me' if a['ckey'].endswith('-me') else 'x'), 'n' if not a.get('site') else 's', '게시물', len(ps), '마지막', ps[0]['created_at'][:16] if ps else '-',
              'lid', ''.join(sorted({(p.get('lid') or '-')[:1] for p in ps})) or '-')
print('계정 만든 때', sorted((oi[a['owner']], a['ckey'].split('-')[0], a['created_at'][:16]) for a in acc if a.get('created_at') and a['created_at'] > '2026-12-07'))
print('최근 댓글', [c['created_at'][:16] for c in cms[:5]])

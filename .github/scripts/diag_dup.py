# 임시 점검: 아이디 뒤에 _숫자가 두 번 이상 붙은 계정 묶음을 찾아, 소유자 · 개수만 찍음 (아이디 · 내용은 안 찍음). 쓰고 나면 지움
import os, re, json, urllib.request, collections
U = 'https://deduzyzoumbinwynwejz.supabase.co/rest/v1/'
K = os.environ['SB_SERVICE']
H = {'apikey': K, 'Authorization': 'Bearer ' + K}


def get(q):
    with urllib.request.urlopen(urllib.request.Request(U + q, headers=H), timeout=30) as r:
        return json.loads(r.read())


accs = get('accounts?select=id,owner,ckey,handle,created_at&limit=5000')
base = lambda h: re.sub(r'(_\d{4})+$', '', h)
fam = collections.defaultdict(list)
for a in accs:
    fam[base(a['handle'])].append(a)
own, n = {}, 0
for b, xs in fam.items():
    if not any(len(re.findall(r'_\d{4}', x['handle'][len(b):])) >= 2 for x in xs):
        continue
    n += 1
    print(f'== 묶음 {n}: 계정 {len(xs)}개')
    for x in sorted(xs, key=lambda x: x['created_at']):
        o = own.setdefault(x['owner'], 'O%d' % (len(own) + 1))
        c = lambda t: len(get(f"{t}?select=id&account=eq.{x['id']}&limit=1000"))
        dm = len(get(f"dms?select=id&from_acc=eq.{x['id']}&limit=1000"))
        site = re.sub(r'[^a-z]', '', x['ckey'].split('-')[0])[:6]
        print(f"  소유자 {o} · 앱 {site} · 끝숫자 {len(re.findall(r'_[0-9]{4}', x['handle'][len(b):]))}번 · 만든날 {x['created_at'][:10]} · 글 {c('posts')} · 댓글 {c('comments')} · 보낸 디엠 {dm}")
print('묶음', n)

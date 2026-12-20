# 임시 점검: 아이디 뒤에 _숫자가 두 번 이상 붙은 계정의 댓글이 겹치는지 개수만 찍음 (아이디 · 내용은 안 찍음). 쓰고 나면 지움
import os, re, json, urllib.request, collections
U = 'https://deduzyzoumbinwynwejz.supabase.co/rest/v1/'
K = os.environ['SB_SERVICE']
H = {'apikey': K, 'Authorization': 'Bearer ' + K}


def get(q):
    with urllib.request.urlopen(urllib.request.Request(U + q, headers=H), timeout=30) as r:
        return json.loads(r.read())


accs = get('accounts?select=id,owner,ckey,handle,name&limit=5000')
for i, x in enumerate(a for a in accs if len(re.findall(r'_\d{4}', a['handle'])) >= 3):
    cm = get(f"comments?select=id,post,text,lid,owner&account=eq.{x['id']}&limit=2000")
    same = collections.Counter((c['post'], c['text']) for c in cm)
    lidsuf = sum(1 for c in cm if re.search(r'_[0-9a-f]{4}$', c.get('lid') or ''))
    other = sum(1 for c in cm if c['owner'] != x['owner'])
    nm_has_num = bool(re.search(r'\d', x.get('name') or ''))
    print(f"계정 {i + 1}: 댓글 {len(cm)} · 같은 글에 같은 댓글 두 번 이상 {sum(1 for v in same.values() if v > 1)}묶음 · lid 끝 꼬리 {lidsuf} · 다른 소유자로 저장 {other} · 이름에 숫자 {nm_has_num}")
    ps = get(f"posts?select=id,text,lid&account=eq.{x['id']}&limit=500")
    sp = collections.Counter(p['text'] for p in ps)
    print(f"  글 {len(ps)} · 같은 글 두 번 이상 {sum(1 for v in sp.values() if v > 1)}묶음")

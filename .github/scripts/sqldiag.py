# SQL 반영 점검: 상태 코드 · 개수 · 칸 이름만 찍음 (내용 · 키는 안 찍음)
import json, os, urllib.request, urllib.error, uuid
URL = 'https://deduzyzoumbinwynwejz.supabase.co'
K = os.environ['SB_SERVICE']
H = {'apikey': K, 'Authorization': 'Bearer ' + K, 'Content-Type': 'application/json'}
def call(method, path, body=None, extra=None):
    req = urllib.request.Request(URL + path, method=method, headers={**H, **(extra or {})}, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        b = e.read()
        try:
            return e.code, json.dumps({'code': json.loads(b).get('code')}).encode()
        except Exception:
            return e.code, b''
for t in ['zu_ai_pref', 'zu_model_use', 'zu_keys']:
    s, b = call('GET', f'/rest/v1/{t}?select=owner', extra={'Prefer': 'count=exact', 'Range': '0-0'})
    print('표', t, s, '행', len(json.loads(b)) if s < 300 else b.decode()[:40])
for f in ['zu_ai_get', 'zu_work_list']:
    s, b = call('POST', f'/rest/v1/rpc/{f}', {})
    print('함수', f, s)
    if f == 'zu_work_list' and s < 300:
        l = json.loads(b) or []
        print('  캐릭터', len(l), '칸', sorted(set(k for x in l for k in x if k in ('admin', 'model', 'img_model', 'has_key'))))
        print('  관리자', sum(1 for x in l if x.get('admin')), '내 키', sum(1 for x in l if x.get('has_key')))
s, b = call('POST', '/rest/v1/rpc/zu_ai_model', {'m': '', 'im': ''})
print('함수 zu_ai_model', s, b.decode()[:40])
# 키 길이 규칙: 없는 주인 + 긴 값 → 새 규칙이면 23503(주인 없음), 옛 규칙이면 23514(길이)
s, b = call('POST', '/rest/v1/zu_keys', {'owner': str(uuid.uuid4()), 'key': 'x' * 5000}, extra={'Prefer': 'return=minimal'})
print('키 길이 규칙', s, b.decode()[:40])

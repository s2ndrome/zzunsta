# 버텍스 연결 점검: 성공 여부 · 오류 종류만 찍음 (답 내용 · 키는 안 찍음)
import sys, time
sys.argv = ['x']
import zu
zu.err = lambda s: print('오류:', s)
v = zu.vertex_cred()
print('버텍스 토큰:', '받음' if v else '못 받음')
for m in zu.MODELS + ['claude-opus-5-5']:
    zu.USE.update(models=[m], claude=True, owner=None)
    t0 = time.time()
    t = zu.claude_text(m, 'Reply with JSON only.', 'Return {"ok": 1}') if m.startswith('claude') else zu.gemini('Reply with JSON only.', 'Return {"ok": 1}')
    print(m, '→', '됨' if zu.parse(t) else '안 됨', f'({time.time() - t0:.0f}초)')
for m in zu.IMG_MODELS:
    zu.USE.update(img=[m])
    ok = bool(zu.gemini_img('a cup of coffee on a desk', person=False))
    print(m, '(사진) →', '됨' if ok else '안 됨')
    if ok:
        break

# 임시 점검: 최근 디엠 사진 크기 · 아래쪽 흰 줄 비율만 (내용 출력 안 함)
import os, json, base64, io, urllib.request
from PIL import Image
U = os.environ['SUPABASE_URL'].rstrip('/'); K = os.environ['SUPABASE_SERVICE_KEY']
def get(q):
    r = urllib.request.Request(U + '/rest/v1/' + q, headers={'apikey': K, 'Authorization': 'Bearer ' + K})
    return json.loads(urllib.request.urlopen(r, timeout=60).read())
for d in get('dms?select=image,text,created_at&image=not.is.null&order=created_at.desc&limit=3'):
    im = get('images?select=data&id=eq.' + d['image'])
    raw = (im[0]['data'] if im else '') or ''
    if raw.startswith('data:'): raw = raw.split(',', 1)[1]
    b = base64.b64decode(raw)
    p = Image.open(io.BytesIO(b)).convert('L'); w, h = p.size
    px = p.load()
    white = [all(px[x, y] > 245 for x in range(0, w, max(1, w // 40))) for y in range(h)]
    last = max([y for y in range(h) if not white[y]] or [0])
    print('DG', str(d['created_at'])[:16], 'text' if d.get('text') else 'no-text', f'{w}x{h}', 'bytes', len(b), 'content-ends-at', f'{last}/{h}', 'first-bytes', b[:3].hex())

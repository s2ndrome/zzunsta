"""zzunsta 캐릭터 일꾼 (GitHub Actions 에서 20분마다)

캐릭터 계정(zu-ai, zu-ai2 …)마다:
  - 새로 온 디엠에 답장 (하루 한도 reply)
  - 내 게시물에 달린 새 댓글에 답글 · 친구 새 게시물에 마음 · 가끔 댓글 (하루 한도 comment)
  - 가끔 새 게시물 (하루 한도 post), 주인이 켜 두면 사진도 (하루 한도 img)
  - 캐릭터 언어가 한국어가 아니면 그 언어로 쓰고, 한국어 번역(tr)을 같이 올림
  - 주인이 공용 세계관을 골랐으면 그 세계관 안에서

비밀(Secret): SUPABASE_SERVICE_KEY, GEMINI_API_KEY (GEMINI_API_KEY_2 … 도 있으면 차례로)
로그에는 오류 종류 · 개수만 찍음. 대화 내용 · 열쇠는 절대 안 찍음.
"""
import base64
import hashlib
import datetime as dt
import io
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SB_URL = os.environ.get('SB_URL') or 'https://deduzyzoumbinwynwejz.supabase.co'
SB_KEY = (os.environ.get('SB_SERVICE') or '').strip()
MOCK = os.environ.get('ZU_MOCK')                       # 테스트용: AI 대신 정해진 답
MODELS = [m.strip() for m in (os.environ.get('ZU_MODELS') or 'gemini-4-neon,gemini-3.8-flash').split(',') if m.strip()]
IMG_MODELS = [m.strip() for m in (os.environ.get('ZU_IMG_MODELS') or 'gemini-nano-banana-2.1,gemini-3.1-flash-image,gemini-3.1-flash-lite-image').split(',') if m.strip()]
LANGS = {'ko': '한국어', 'en': '영어(English)', 'ja': '일본어(日本語)', 'zh': '중국어(简体中文)', 'es': '스페인어(Español)',
         'fr': '프랑스어(Français)', 'de': '독일어(Deutsch)', 'it': '이탈리아어(Italiano)'}
MAX_THREADS, MAX_CMTS, MAX_FRIEND_CMTS = 5, 6, 1
MAX_WORLD_CMTS = 3                                  # 같은 공용 세계관 사람 새 글엔 한 바퀴에 3개까지 댓글
SPONT_P = 0.25                                      # 친구 새 글에 먼저 댓글 달 확률 (하루 'spont' 한도 안에서)
CM_RATE = {0: 0.0, 1: 0.4, 2: 1.0, 3: 1.8}          # 캐릭터 설정 '댓글 빈도': 안 함 · 가끔 · 보통 · 자주 (주인에게 다는 건 늘 그대로)


SFW_RX = re.compile(r'nsfw|19\s*금|18\s*금|성인|수위|야한|야하게|음란|성적|성행위|섹스|섹시|스킨십|신음|노출|explicit|sexual|smut|lewd|erotic|r-?18', re.I)


def sfw(text):
    """단체방용: 설정 글에서 수위(NSFW) 지침이 든 줄은 뺌"""
    return '\n'.join(x for x in str(text or '').split('\n') if not SFW_RX.search(x))


def too_similar(a, olds, cut=0.6):
    """새 말이 예전 말과 거의 같으면 True (공백 · 문장부호 빼고 비교)"""
    import difflib
    n = lambda x: re.sub(r'[\s.,!?~…·ㅋㅎㅠㅜ]+', '', str(x or ''))
    a = n(a)
    if len(a) < 4:
        return False
    return any(o and (a == o or a in o or difflib.SequenceMatcher(None, a, o).ratio() >= cut) for o in (n(x) for x in olds))


GPHOTO = re.compile(r'\(\s*사진\s*[:：]\s*([^()]+?)\s*\)')
GPERSON = re.compile(r'셀카|셀피|selfie|거울|내\s*얼굴|내\s*모습|찍어\s*준|찍어줬|나\s*(?:사진|모습)|전신|옷\s*입은|코디|오늘\s*의\s*나', re.I)
GRP_BOT_MAX = 8          # 단체방: 사람 말 없이 캐릭터끼리 이만큼 주고받으면 쉼

def cm_rate(c):
    try:
        return CM_RATE.get(int(c.get('cm_rate', 2)), 1.0)
    except (TypeError, ValueError):
        return 1.0
DEADLINE = time.time() + 12 * 60
ERR = {}
AUTO_AT = {}
WORLD_OF = {}                                       # 캐릭터 계정 → 쓰는 공용 세계관 (없으면 안 들어 있음)                                        # 1분마다 돌아도 '새 글 올릴까' 는 20분에 한 번만


def err(kind):
    ERR[kind] = ERR.get(kind, 0) + 1


def now():
    return dt.datetime.now(dt.timezone.utc)


def ts(v):
    try:
        return dt.datetime.fromisoformat(str(v).replace('Z', '+00:00'))
    except Exception:
        return now()


USE = {'keys': None, 'models': None, 'img': None, 'owner': None}      # 캐릭터 주인이 자기 키를 넣었으면 그 키 · 모델만 씀


def models():
    # zzunsta 는 제미나이만 (claude-* 는 골라 두었어도 빼고 기본 모델로)
    return [m for m in (USE['models'] or MODELS) if not m.startswith('claude')] or MODELS


def muse(model, tok=0):
    """모델 사용 내역 (주인별 · 날짜별 · 모델별 횟수와 토큰 수). 실패해도 일은 계속"""
    if not USE.get('owner'):
        return
    try:
        rpc('zu_muse', {'o': USE['owner'], 'm': model[:80], 't': int(tok or 0)})
    except Exception:
        pass


def img_models():
    return USE['img'] or IMG_MODELS


BADK = {}                                           # 안 되는 키 → 이 시각까지 쉼 (10분 뒤 다시 해 봄. 한 번 막혔다고 몇 시간 쉬지 않게)
BADM = {}                                           # (키, 모델) → 이 시각까지 쉼: 그 키로 그 모델만 권한 없을 때 (다른 모델 · 글 · 댓글은 계속)
TOKEXP = {}                                         # 버텍스 토큰 → 끝나는 시각 (구글이 알려 준 expires_in)


def klabel(k):
    """어느 키인지 (키 내용은 안 찍음): 공용 n번 / 내 키"""
    if USE['keys'] is not None:
        return '주인 키'
    if isinstance(k, tuple):
        return '버텍스 JSON'
    try:
        return f'공용 키 {all_keys().index(k) + 1}번'
    except ValueError:
        return '키'


def keys():
    return [k for k in all_keys() if BADK.get(k, 0) < time.time()]


VTX = {}


def vertex_cred():
    """서비스 계정 JSON (VERTEX_JSON, 또는 GEMINI_API_KEY 칸에 JSON 을 넣었으면 그것) → ('vertex', 프로젝트, 1시간 토큰). t · cotalk 과 같은 방식"""
    c = VTX.get('c')
    if c and fresh(c):
        return c
    if not c and time.time() - VTX.get('fail', 0) < 120:
        return None                                 # 방금 못 받았으면 2분 뒤 다시
    VTX['c'] = None
    raw = (os.environ.get('VERTEX_JSON') or '').strip()
    if not raw:
        raw = next((v.strip() for v in (os.environ.get(k) or '' for k in ['GEMINI_API_KEY'] + [f'GEMINI_API_KEY_{i}' for i in range(2, 10)]) if v.strip().startswith('{')), '')
    if not raw:
        return None
    VTX['c'] = sa_cred(raw, '버텍스 JSON')
    if not VTX['c']:
        VTX['fail'] = time.time()
    return VTX['c']


def fresh(c):
    """버텍스 토큰이 아직 3분 넘게 남았는지"""
    return bool(c) and TOKEXP.get(c[2], 0) - time.time() > 180


OWNV = {}


def owner_cred(raw):
    """주인이 올린 서비스 계정 JSON → 버텍스 토큰 (45분 동안 다시 씀)"""
    h = hashlib.sha256(raw.encode()).hexdigest()
    c = OWNV.get(h)
    if c and fresh(c):
        return c
    v = sa_cred(raw, '내 JSON')
    OWNV[h] = v
    return v


def sa_cred(raw, label):
    """서비스 계정 JSON → ('vertex', 프로젝트, 1시간 토큰). 실패하면 None (오류 종류만 남김)"""
    try:
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import padding
        sa = json.loads(raw)
        b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=')
        t = int(time.time())
        aud = sa.get('token_uri') or 'https://oauth2.googleapis.com/token'
        head = b64(json.dumps({'alg': 'RS256', 'typ': 'JWT', 'kid': sa.get('private_key_id', '')}).encode())
        claim = b64(json.dumps({'iss': sa['client_email'], 'scope': 'https://www.googleapis.com/auth/cloud-platform',
                                'aud': aud, 'iat': t, 'exp': t + 3600}).encode())
        pk = serialization.load_pem_private_key(sa['private_key'].encode(), password=None)
        sig = b64(pk.sign(head + b'.' + claim, padding.PKCS1v15(), hashes.SHA256()))
        req = urllib.request.Request(aud, method='POST', headers={'Content-Type': 'application/x-www-form-urlencoded'},
                                     data=urllib.parse.urlencode({'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                                                                  'assertion': (head + b'.' + claim + b'.' + sig).decode()}).encode())
        with urllib.request.urlopen(req, timeout=30) as r:
            j = json.load(r)
        TOKEXP[j['access_token']] = time.time() + int(j.get('expires_in') or 3600)
        return ('vertex', sa['project_id'], j['access_token'])
    except urllib.error.HTTPError as e:
        err(f'{label} 접속 못 함 HTTP {e.code}{gerr(e)}')
    except Exception as e:
        err(f'{label} 접속 못 함 {type(e).__name__}')
    return None


def gapi(k, model, body):
    """키 종류에 맞는 요청 (AI Studio 키 / 버텍스 토큰)"""
    if isinstance(k, tuple):
        loc = os.environ.get('ZU_VERTEX_LOCATION') or 'global'
        host = 'aiplatform.googleapis.com' if loc == 'global' else f'{loc}-aiplatform.googleapis.com'
        return urllib.request.Request(f'https://{host}/v1/projects/{k[1]}/locations/{loc}/publishers/google/models/{model}:generateContent',
                                      data=json.dumps(body).encode(), method='POST', headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + k[2]})
    if key_mode(k) == 'vx':                     # 버텍스 키(AQ.…, Vertex AI express): aiplatform 으로
        return urllib.request.Request(f'https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:generateContent',
                                      data=json.dumps(body).encode(), method='POST', headers={'Content-Type': 'application/json', 'x-goog-api-key': k})
    return urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                                  data=json.dumps(body).encode(), method='POST', headers={'Content-Type': 'application/json', 'x-goog-api-key': k})


KMODE = {}


def key_mode(k):
    """AQ.… 키는 AI Studio 키일 수도 버텍스 키일 수도 있음 → AI Studio 모델 목록이 열리면 'studio', 아니면 'vx' (한 번만 확인)"""
    if not k.startswith('AQ.'):
        return 'studio'
    if k not in KMODE:
        req = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', headers={'x-goog-api-key': k})
        try:
            with urllib.request.urlopen(req, timeout=20):
                KMODE[k] = 'studio'
        except urllib.error.HTTPError as e:
            KMODE[k] = 'vx' if e.code in (400, 401, 403) else 'studio'
        except Exception:
            return 'studio'
    return KMODE[k]


def all_keys():
    if USE['keys'] is not None:
        return USE['keys']
    out = []
    for k in ['GEMINI_API_KEY'] + [f'GEMINI_API_KEY_{i}' for i in range(2, 10)]:
        if (os.environ.get(k) or '').strip().startswith('{'):
            continue                                # JSON 은 버텍스로 (아래)
        # 붙여 넣다 섞인 줄바꿈 · 공백 · 따옴표 정리, 한 칸에 여러 개 넣었으면 나눠서 씀
        for v in re.split(r'[\s,;]+', (os.environ.get(k) or '').replace('"', '').replace("'", '')):
            v = re.sub(r'^GEMINI_API_KEY\w*=', '', v.strip())
            if re.fullmatch(r'[A-Za-z0-9._-]{20,300}', v) and v not in out:
                out.append(v)
    g = [v for v in out if re.fullmatch(r'AIza[A-Za-z0-9_-]{35}', v) or re.fullmatch(r'AQ\.[A-Za-z0-9._-]{20,300}', v)]   # 구글 키 모양(AIza… · 새 모양 AQ.…)이 있으면 그것만
    v = vertex_cred()                               # 토큰이 끝나 가면 알아서 새로 받음
    # 공용은 버텍스만 씀 (AI Studio 공용 키는 안 씀). 개인 키는 위에서 따로
    if not v:
        err('버텍스 JSON 없음 · 공용 키(AI Studio)는 안 씀')
    return [v] if v else []


def key_shapes():
    """Secret 에 들어 있는 키 모양만 (내용은 안 찍음): 몇 칸 · 길이 · AIza 로 시작하는지"""
    res = []
    for k in ['GEMINI_API_KEY'] + [f'GEMINI_API_KEY_{i}' for i in range(2, 10)]:
        raw = os.environ.get(k) or ''
        if not raw:
            continue
        if raw.strip().startswith('{'):
            res.append(f'{k}: JSON')
            continue
        toks = [v for v in re.split(r'[\s,;]+', raw) if v]
        res.append(f"{k}: 조각 {len(toks)}개 [" + ', '.join(f"{len(v)}자{' AIza' if v.startswith('AIza') else ' AQ.' if v.startswith('AQ.') else ''}" for v in toks[:6]) + ']')
    return ' / '.join(res) or '없음'


def gerr(e):
    """구글 오류 이유 코드만 (예: API_KEY_INVALID). 내용 · 키는 안 찍음"""
    try:
        j = json.loads(e.read() or b'{}').get('error') or {}
        rs = [d.get('reason') for d in j.get('details') or [] if isinstance(d, dict) and d.get('reason')]
        code = (rs[0] if rs else j.get('status')) or ''
        return ' ' + re.sub(r'[^A-Z0-9_]', '', str(code))[:40] if code else ''
    except Exception:
        return ''


def why(e):
    """오류 종류만 (메시지에 키가 섞일 수 있어서 내용은 안 찍음)"""
    n = type(e).__name__
    if isinstance(e, ValueError) and 'header' in str(e).lower():
        return '키 모양 이상'
    if isinstance(e, ValueError) and 'url' in str(e).lower():
        return '모델 이름 이상'
    return n


# ---------------------------------------------------------------- 서버
def gopen(req, timeout):
    """구글 요청: 잠깐 몰려서 429(RESOURCE_EXHAUSTED)면 조금 기다렸다 두 번까지 다시"""
    for i in range(3):
        try:
            return urllib.request.urlopen(req, timeout=timeout)
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == 2 or time.time() + 20 > DEADLINE:
                raise
            time.sleep(8 * (i + 1))


def unuse(o, k):
    """못 한 일은 한도 돌려주기 (서버에 zu_unuse 가 없으면 조용히 넘어감)"""
    try:
        rpc('zu_unuse', {'o': o, 'k': k})
    except Exception:
        err('한도 못 돌려줌')


def rpc(fn, body=None):
    head = {'apikey': SB_KEY, 'Content-Type': 'application/json'}
    if SB_KEY.startswith('eyJ'):
        head['Authorization'] = 'Bearer ' + SB_KEY
    req = urllib.request.Request(f'{SB_URL}/rest/v1/rpc/{fn}', data=json.dumps(body or {}).encode(), method='POST', headers=head)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read() or 'null')


# ---------------------------------------------------------------- AI
def b64img(x):
    """서버 사진 데이터 → base64 JPEG (data: 앞부분 있으면 뗌)"""
    x = str(x or '')
    return x.split(',', 1)[1] if x.startswith('data:') and ',' in x else x


def gemini(system, prompt, images=()):
    """글 모델 → 응답 글자 (실패하면 ''). images: 같이 보여 줄 사진 (base64 JPEG)"""
    if MOCK:
        return mock_text(prompt)
    ip = [{'inlineData': {'mimeType': 'image/png' if b64img(x).startswith('iVBOR') else 'image/jpeg', 'data': b64img(x)}} for x in images if x]
    body = {'systemInstruction': {'parts': [{'text': system}]}, 'contents': [{'role': 'user', 'parts': ip + [{'text': prompt}]}],
            'generationConfig': {'temperature': 0.9, 'maxOutputTokens': 4096, 'responseMimeType': 'application/json'}}
    if not keys():
        err('쓸 수 있는 키 없음')
        return ''
    for model in models():
        for k in keys():
            if BADM.get((k, model), 0) > time.time():
                continue
            req = gapi(k, model, body)
            try:
                with gopen(req, 120) as r:
                    data = json.loads(r.read())
                parts = ((data.get('candidates') or [{}])[0].get('content') or {}).get('parts') or []
                t = ''.join(p.get('text', '') for p in parts if not p.get('thought'))
                if t.strip():
                    muse(model, (data.get('usageMetadata') or {}).get('totalTokenCount'))
                    return t
                err('빈 답')
                break
            except urllib.error.HTTPError as e:
                why_ = gerr(e)
                if isinstance(k, tuple) and (e.code == 401 or 'EXPIRED' in why_ or 'UNAUTHENTICATED' in why_):
                    TOKEXP[k[2]] = 0              # 버텍스 토큰이 끝남 → 다음에 새로 받음
                    err(f'{klabel(k)} 토큰 새로 받음')
                    continue
                if 'API_KEY' in why_ or (e.code == 401 and not isinstance(k, tuple)):
                    if BADK.get(k, 0) < time.time():
                        err(f'{klabel(k)} 안 됨{why_}')
                    BADK[k] = time.time() + 600   # 키 자체가 안 됨 → 이 키는 10분 쉬고 다음 키로
                    continue
                if e.code in (401, 403) or 'PERMISSION' in why_:
                    if BADM.get((k, model), 0) < time.time():
                        err(f'{klabel(k)} 이 모델 권한 없음{why_}')
                    BADM[(k, model)] = time.time() + 600   # 이 키로 이 모델만 10분 쉼 (다른 모델 · 다른 일은 그대로)
                    continue
                err(f'HTTP {e.code}{why_}')
                if e.code in (400, 404):
                    break                     # 이 모델은 안 됨 → 다음 모델
            except Exception as e:
                err(why(e))
    return ''


SHOTS = [
    ('scene', '후면 카메라로 찍은 풍경 · 하늘 · 거리 · 노을 · 창밖 사진. 사람은 안 나오고 찍는 사람도 안 나와', 3, False),
    ('food', '후면 카메라로 찍은 음식 · 음료 · 디저트 사진 (위에서 또는 비스듬히. 손 정도만 살짝 나와도 됨)', 3, False),
    ('thing', '후면 카메라로 찍은 물건 사진: 책상 위 · 산 것 · 책 · 소품 · 꽃다발 등 (사람 안 나옴)', 2, False),
    ('place', '후면 카메라로 찍은 장소 사진: 카페 · 가게 · 방 · 전시 · 공연 · 운동하는 곳 등 (얼굴 안 나옴)', 2, False),
    ('nature', '후면 카메라로 찍은 동물 · 꽃 · 나무 · 바다 같은 자연 사진', 1, False),
    ('selfie', '캐릭터 본인의 셀카나 거울 셀카 (얼굴이 나옴)', 1.5, True),
    ('other', '다른 사람이 찍어 준 캐릭터 본인 사진 (전신 · 옆모습 · 뒷모습 등)', 1, True),
]


def pick_shot(recent=()):
    pool = [x for x in SHOTS if x[0] not in recent] or SHOTS
    return random.choices(pool, weights=[x[2] for x in pool])[0]


def gemini_img(desc, look='', person=True, refs=(), raw=False, ratio='1:1'):
    """사진 한 장 → JPEG base64 (실패하면 '')  look: 캐릭터 고정 외형 (사진에 캐릭터가 나오면 이 모습)  raw: 사람이 적은 그대로 (내 게시물 AI 사진)"""
    if MOCK:
        return os.environ.get('ZU_MOCK_IMG', '')
    txt = ('An image for an Instagram post. No watermark. Make this: ' + desc) if raw else ('A realistic smartphone photo for an Instagram post. No text, no watermark. Scene: ' + desc)
    if raw:
        pass
    elif not person:
        txt += '\nTaken with the rear camera. No people in the photo (at most a hand). Do not show the account owner.'
    elif look:
        txt += '\nIf the account owner (the poster) appears in the photo, they must look exactly like this every time: ' + look
    parts = [{'text': txt}]
    if person and refs:                          # 외형 참고 사진: 같은 사람으로
        parts = [{'inlineData': {'mimeType': 'image/jpeg', 'data': r}} for r in refs[:3]] + [{'text': txt + (
            '\nThe attached photo(s) show the account owner. If they appear, it must be clearly the same person: same face, hair and overall vibe '
            '(new pose, outfit and scene are fine). Do not copy the reference photos themselves.')}]
    body = {'contents': [{'role': 'user', 'parts': parts}],
            'generationConfig': {'responseModalities': ['TEXT', 'IMAGE'], 'imageConfig': {'aspectRatio': ratio if ratio in ('1:1', '4:5', '3:4', '16:9', '9:16') else '1:1'}}}
    if not keys():
        err('쓸 수 있는 키 없음')
        return ''
    for model in img_models():
        for k in keys():
            if BADM.get((k, model), 0) > time.time():
                continue
            req = gapi(k, model, body)
            try:
                with gopen(req, 180) as r:
                    data = json.loads(r.read())
                for p in ((data.get('candidates') or [{}])[0].get('content') or {}).get('parts') or []:
                    d = p.get('inlineData') or p.get('inline_data')
                    if d and d.get('data'):
                        muse(model, (data.get('usageMetadata') or {}).get('totalTokenCount'))
                        return jpeg(base64.b64decode(d['data']))
                err('그림 없음')
                break
            except urllib.error.HTTPError as e:
                why_ = gerr(e)
                if isinstance(k, tuple) and (e.code == 401 or 'EXPIRED' in why_ or 'UNAUTHENTICATED' in why_):
                    TOKEXP[k[2]] = 0              # 버텍스 토큰이 끝남 → 다음에 새로 받음
                    err(f'{klabel(k)} 토큰 새로 받음')
                    continue
                if 'API_KEY' in why_ or (e.code == 401 and not isinstance(k, tuple)):
                    if BADK.get(k, 0) < time.time():
                        err(f'{klabel(k)} 안 됨{why_}')
                    BADK[k] = time.time() + 600   # 키 자체가 안 됨 → 이 키는 10분 쉬고 다음 키로
                    continue
                if e.code in (401, 403) or 'PERMISSION' in why_:
                    if BADM.get((k, model), 0) < time.time():
                        err(f'{klabel(k)} 이 모델 권한 없음{why_}')
                    BADM[(k, model)] = time.time() + 600   # 이 키로 이 모델만 10분 쉼 (다른 모델 · 다른 일은 그대로)
                    continue
                err(f'그림 HTTP {e.code}{why_}')
                if e.code in (400, 404):
                    break
            except Exception as e:
                err('그림 ' + why(e))
    return ''


def jpeg(raw):
    """서버 사진 한도(약 1MB)에 맞게 JPEG 로"""
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        im.thumbnail((1080, 1080))
        for q in (85, 75, 62, 50):
            b = io.BytesIO()
            im.save(b, 'JPEG', quality=q, optimize=True)
            if b.tell() <= 1000000:
                return base64.b64encode(b.getvalue()).decode()
    except Exception as e:
        err('사진 줄이기 ' + type(e).__name__)
    return base64.b64encode(raw).decode() if len(raw) <= 1000000 else ''


def parse(t):
    m = re.search(r'\{[\s\S]*\}', t or '')
    try:
        d = json.loads(m.group(0), strict=False) if m else None   # 글 안 줄바꿈도 받아 줌
        return d if isinstance(d, dict) else None
    except Exception:
        return None


def mock_text(prompt):
    """테스트용 답 (실제 AI 안 부름)"""
    if MOCK == 'fail':
        return ''
    if '"msgs"' in prompt:
        return json.dumps({'msgs': [{'text': 'mock reply', 'tr': '모의 답장'}], 'mem': '- mock mem'})
    if '"photo"' in prompt:
        return json.dumps({'text': 'mock post', 'tr': '모의 게시물', 'photo': 'a cup of coffee on a desk'})
    return json.dumps({'text': 'mock comment', 'tr': '모의 댓글'})


# ---------------------------------------------------------------- 프롬프트
def prof_block(handle, profs):
    """세계관의 캐릭터 프로필 (로어북): 모두의 프로필 + 내 프로필 · 내가 부르는 호칭 · 남이 나를 부르는 호칭"""
    h = str(handle or '').lower().lstrip('@')
    rows, me_, called, orgs, my_org = [], None, [], {}, ''
    for x in (profs or [])[:40]:
        if not isinstance(x, dict):
            continue
        xh = str(x.get('h') or '').strip().lower().lstrip('@')
        if not xh:
            continue
        head = '@' + xh + ''.join(f' / {k} {str(x.get(f)).strip()[:40]}' for k, f in (('이름', 'name'), ('나이', 'age'), ('소속', 'org')) if str(x.get(f) or '').strip())
        og = str(x.get('org') or '').strip()[:40]
        if og:
            orgs.setdefault(og, []).append('@' + xh)
        body = str(x.get('prof') or '').strip()[:8000]                      # 내 소개는 길어도 다
        calls = str(x.get('calls') or '').strip()[:800]
        rows.append(head + (('\n  ' + (body if xh == h else body[:1500]).replace('\n', '\n  ')) if body else '') + (('\n  호칭(이 사람이 남을 부르는 말): ' + calls.replace('\n', ' / ')) if calls else ''))
        if xh == h:
            me_ = (head, body, calls)
            my_org = str(x.get('org') or '').strip()[:40]
        else:
            for ln in calls.splitlines():
                if re.search(r'@' + re.escape(h) + r'(?![a-z0-9._])', ln, re.I):
                    called.append(f'@{xh} 는 너를 ' + re.sub(r'^.*?@' + re.escape(h) + r'\s*[:：→\-]*\s*', '', ln, flags=re.I).strip()[:60] + ' 라고 불러')
    if not rows:
        return ''
    out = '\n# 이 세계 캐릭터들의 프로필 (디엠 · 댓글에서 이 아이디를 만나면 이 사람인 줄 알고 나이 · 성격 · 호칭에 맞게)\n' + '\n'.join(rows)[:8000]
    if me_:
        out += '\n# 너의 프로필 (가장 중요)\n' + me_[0] + ('\n' + me_[1] if me_[1] else '') + ('\n# 네가 남을 부르는 호칭 (이 호칭으로 불러. 쉼표로 여러 개면 그때그때 분위기에 맞게 골라 써)\n' + me_[2] if me_[2] else '')
    if orgs:                                        # 소속: 같은 소속끼리는 서로 같은 소속인 걸 앎
        out += '\n# 소속별 사람들\n' + '\n'.join(f'{k}: ' + ', '.join(v) for k, v in orgs.items())[:1500]
        mates = [m for m in orgs.get(my_org, []) if m != '@' + h]
        if my_org:
            out += (f'\n# 너의 소속: {my_org}' + (f" (같은 소속: {', '.join(mates)}. 서로 같은 소속인 걸 알아. 디엠 · 댓글에서 만나면 같은 소속 동료로 대해)" if mates else ' (아직 같은 소속인 사람이 없어)'))
    if called:
        out += '\n# 남들이 너를 부르는 호칭 (쉼표로 여러 개면 그중 아무거나)\n' + '\n'.join(called)[:1000]
    return out


KST = dt.timezone(dt.timedelta(hours=9))
WDAY = '월화수목금토일'


def kst(t=None):
    return (t or now()).astimezone(KST)


def part_of_day(h):
    return ('새벽' if h < 5 else '이른 아침' if h < 8 else '아침' if h < 11 else '점심 무렵' if h < 14 else '오후' if h < 17 else
            '저녁' if h < 20 else '밤' if h < 23 else '늦은 밤')


def when_str(v):
    """서버 시각 → '12/08(화) 01:20' (한국 시간)"""
    try:
        t = kst(ts(v))
        return f"{t.month}/{t.day}({WDAY[t.weekday()]}) {t.strftime('%H:%M')}"
    except Exception:
        return ''


def ago(v):
    """얼마 전인지 (분 · 시간 · 일)"""
    try:
        m = (now() - ts(v)).total_seconds() / 60
    except Exception:
        return ''
    return '방금' if m < 2 else f'{int(m)}분 전' if m < 60 else f'{int(m // 60)}시간 전' if m < 1440 else f'{int(m // 1440)}일 전'


def time_block():
    t = kst()
    season = '겨울' if t.month in (12, 1, 2) else '봄' if t.month in (3, 4, 5) else '여름' if t.month in (6, 7, 8) else '가을'
    return (f"\n# 지금 시각 (한국 시간 · 시간 고증 가장 중요)\n{t.year}년 {t.month}월 {t.day}일 ({WDAY[t.weekday()]}요일{', 주말' if t.weekday() >= 5 else ''}) "
            f"{t.strftime('%H:%M')} · {part_of_day(t.hour)} · {season}\n"
            '- 글 · 댓글 · 디엠 모두 지금 시각 · 요일 · 계절에 맞게. 새벽 · 밤에 "좋은 아침", 낮에 "잘 자", 평일 낮에 늦잠 얘기처럼 시간이 안 맞는 말 금지.\n'
            '- 지금 하는 일도 시각에 맞게 (새벽엔 잠 못 듦 · 야식 · 밤샘, 아침엔 출근 · 등교 · 아침밥, 점심엔 점심, 밤엔 씻고 쉬기 등). 계절 · 날씨 느낌도 맞게.\n'
            '- 대화 기록의 [시각] 을 보고 시간이 얼마나 흘렀는지 알아채. 몇 시간 · 며칠 만의 답이면 그만큼 지난 걸로 (방금 얘기하던 것처럼 이어 붙이지 마).\n'
            '- 시각 표시 자체([12/08 01:20] 같은 것)는 글에 쓰지 마.')


def system_for(c, world, rels='', profs=None):
    lang = c.get('lang') or 'ko'
    rule = ''
    if lang != 'ko' and lang in LANGS:
        rule = (f"\n# 언어 (가장 중요)\n- 모든 글은 {LANGS[lang]}로만 써. 상대가 한국어로 말해도 {LANGS[lang]}로.\n"
                f"- 각 글마다 자연스러운 한국어 구어체 번역을 tr 에 따로 적어. text 안에는 한국어를 섞지 마.")
    else:
        rule = '\n# 언어\n- 한국어로 써. tr 은 빈칸("")으로.'
    lk = ('\n# 외형: ' + c['look'].strip()[:2000]) if (c.get('look') or '').strip() else ''
    rel = (c.get('relations') or '').strip()[:3000]
    if rel:                                         # 아는 사람들: 디엠 · 댓글에서 (@아이디) 로 알아봄
        lk += ('\n# 관계 (이 아이디들은 이미 아는 사이. 디엠 · 댓글에서 이 아이디가 보이면 이 관계대로 대해. '
               '"친분 N%" 는 그 사람과 얼마나 가까운지: 0~15 거의 모름, 15~35 아는 사이, 35~60 친한 편, 60~85 친함, 85~ 아주 가까움. 말투 · 거리감에 반영해)\n' + rel)
    w = f"\n# 세계관 (이 세계 안에서 사는 사람처럼)\n{world[:6000]}" if world else ''
    if (rels or '').strip():                        # 세계관의 관계 · 러브라인 (@아이디 - @아이디 : 관계)
        h = '@' + str(c.get('handle') or '').lower()
        mine_ = [l for l in rels.splitlines() if h in l.lower()]
        w += ('\n# 이 세계 사람들의 관계 · 러브라인 (디엠 · 댓글에서 이 아이디들을 만나면 이 관계대로. 누가 누구랑 어떤 사이인지 알고 행동해)\n' + rels.strip()[:4000] +
              ('\n# 그중 너(' + h + ')의 관계 (가장 중요)\n' + '\n'.join(mine_)[:1500] if mine_ else ''))
    if world or rels:
        w += prof_block(c.get('handle'), profs)
    return (f"너는 인스타그램 같은 SNS 'zzunsta' 를 쓰는 캐릭터 '{c.get('name') or c.get('handle')}' (@{c.get('handle')}) 야.\n"
            f"# 캐릭터\n{(c.get('persona') or '').strip()[:20000] or '평범하고 다정한 사람'}\n"
            f"{('# 소개글: ' + c['bio']) if c.get('bio') else ''}{lk}{w}{rule}{time_block()}\n"
            "# 규칙\n- 진짜 사람처럼 짧고 자연스럽게. AI 라고 하지 마.\n- 이모지는 쓰지 마.\n- 지시한 JSON 하나만 출력해.")


def who(st, acc_id):
    for a in (st.get('accounts') or []) + (st.get('people') or []):
        if a.get('id') == acc_id:
            return a
    return {}


def is_char(a):
    lk = re.sub(r'^[^-]+-', '', str((a or {}).get('ckey') or ''))
    return bool(lk) and not re.match(r'me(_|$)', lk)


def may_talk(c, st, acc_id, root=None):
    """캐릭터끼리는 같은 공용 세계관을 쓸 때만 먼저 댓글 · 답글. 유저(사람)가 시작한 글 · 댓글 흐름이면 괜찮음"""
    a = who(st, acc_id)
    if not a or not is_char(a):
        return True
    if root and not is_char(who(st, root)):
        return True
    w = c.get('world_id')
    return bool(w) and WORLD_OF.get(acc_id) == w


def same_world(c, acc_id):
    """같은 공용 세계관에 있는 사람 · 캐릭터인지 (유저 계정도 세계관을 고를 수 있음)"""
    w = c.get('world_id')
    return bool(w) and acc_id != c.get('account') and WORLD_OF.get(acc_id) == w


CHAR_REL = {}                                       # 캐릭터 계정 → 그 캐릭터 설정의 '관계' 글 (서로 아는지 볼 때)


BOND_RX = re.compile(r'친분\s*(\d{1,3})\s*%')


def bond_word(p):
    return '거의 모름' if p < 15 else '아는 사이' if p < 35 else '친한 편' if p < 60 else '친함' if p < 85 else '아주 가까움'


def bond(c, st, acc_id, wd):
    """친분도 0~100 (None = 정한 적 없음). 내 '관계' 줄 > 상대 캐릭터 '관계' 줄 > 세계관 관계 줄 > 세계관 호칭.
    줄에 '친분 80%' 가 있으면 그 값, 없으면 아는 사이로 보고 50 (세계관 호칭만 있으면 30)"""
    a = who(st, acc_id)
    h, me_h = str((a or {}).get('handle') or '').lower(), str(c.get('handle') or '').lower()
    if not h or not me_h:
        return None
    at = lambda x: re.compile(r'(?<![a-z0-9._])@' + re.escape(x) + r'(?![a-z0-9._])', re.I)

    def line_p(txt, rx, rx2=None):
        for ln in str(txt or '').splitlines():
            if rx.search(ln) and (rx2 is None or rx2.search(ln)):
                m = BOND_RX.search(ln)
                return min(100, int(m.group(1))) if m else 50
        return None
    for p in (line_p(c.get('relations'), at(h)), line_p(CHAR_REL.get(acc_id), at(me_h)),
              line_p((wd or {}).get('rels'), at(h), at(me_h))):
        if p is not None:
            return p
    for x in (wd or {}).get('profs') or []:
        if not isinstance(x, dict):
            continue
        xh = str(x.get('h') or '').lower().lstrip('@')
        if (xh == me_h and at(h).search(str(x.get('calls') or ''))) or (xh == h and at(me_h).search(str(x.get('calls') or ''))):
            return 30
    org_of = {str(x.get('h') or '').lower().lstrip('@'): str(x.get('org') or '').strip() for x in (wd or {}).get('profs') or [] if isinstance(x, dict)}
    if org_of.get(h) and org_of.get(h) == org_of.get(me_h):
        return 40                                   # 같은 소속 → 서로 아는 동료
    return None


def knows(c, st, acc_id, wd):
    """친분: 친분도가 0보다 큼 (관계 · 세계관 관계 · 호칭 어디에도 없으면 모르는 사이)"""
    return (bond(c, st, acc_id, wd) or 0) > 0


def bond_note(c, st, acc_id, wd):
    p = bond(c, st, acc_id, wd)
    return '' if p is None else f"# 너와 이 사람의 친분도: {p}% ({bond_word(p)}). 이 거리감에 맞는 말투 · 태도로.\n"


def label(a):
    return f"{a.get('name') or a.get('handle') or '누군가'}(@{a.get('handle') or '?'})"


# ---------------------------------------------------------------- 캐릭터 하나
def run_char(c, worlds):
    o, me = c['owner'], c['account']
    ck = c.get('ckey') or 'zu-ai'                   # 이 캐릭터 계정 (한 사람이 여러 캐릭터를 가질 수 있음)
    seen = ts(c.get('seen'))
    st = work_state(o)
    wd = (worlds.get(str(c.get('world_id'))) or {}) if c.get('world_id') else {}
    world = wd.get('text', '')
    own = {a['id'] for a in st.get('accounts') or [] if not is_char(a)}     # 이 캐릭터 주인의 유저 계정들 (zzunsta · t · cotalk)
    sysp = system_for(c, world, wd.get('rels', ''), wd.get('profs'))
    pt = c.get('partner') if c.get('partner') in own and not c.get('solo') else None
    if c.get('solo'):                               # 단독: 짝 없음 → 내 유저 계정도 그냥 아는 사람
        sysp += "\n# 짝\n- 너는 짝(연인 · 파트너)이 없어. 누구에게도 짝처럼 굴지 마 (관계 · 세계관에 적힌 대로)."
        own = set()
    elif pt:                                          # 짝을 정해 뒀으면: 짝에게만 주인 대우 (주인의 다른 유저 계정은 그냥 아는 사람)
        others = [label(who(st, x)) for x in own if x != pt]
        sysp += (f"\n# 네 짝 (가장 중요)\n- {label(who(st, pt))} 이(가) 네 짝이야. 이 사람에게는 짝으로서 대해."
                 + (f"\n- {', '.join(others)} 은(는) 네 짝이 아니야. 짝처럼 대하지 마 (관계 · 세계관에 적힌 대로)." if others else ''))
        own = {pt}
    OWNW = '네 짝' if pt else '주인'
    acts, newest, posted = [], seen, False
    _refs = []

    def look_refs():                                # 외형 참고 사진 (필요할 때 한 번만 받음)
        if not _refs and c.get('look_refs'):
            try:
                m = rpc('zu_work_imgs', {'o': o, 'ids': list(c['look_refs'])[:3]}) or {}
                _refs.extend(m[i] for i in c['look_refs'] if m.get(i))
            except Exception:
                err('참고 사진 못 받음')
            _refs.append(None)
        return [r for r in _refs if r]
    hold = [None]                                   # 이 시각 전까지만 '봤음' (못 한 것부터 다음에 다시)

    def keep_from(t):
        t = ts(t) - dt.timedelta(microseconds=1)
        hold[0] = t if hold[0] is None else min(hold[0], t)
    lid = lambda k: f'zu{k}{int(time.time() * 1000)}{random.randint(100, 999)}'

    # 1) 디엠 답장
    dms = sorted(st.get('dms') or [], key=lambda d: d.get('created_at') or '')
    mems = {}                                       # 상대마다 디엠 기억 (처음 필요할 때 한 번 받음)
    new_in = [d for d in dms if d.get('to_acc') == me and d.get('from_acc') != me and ts(d.get('created_at')) > seen]
    for d in new_in:
        newest = max(newest, ts(d.get('created_at')))
    if c.get('auto_reply', True):
        others = list(dict.fromkeys(d['from_acc'] for d in new_in))
        first_in = lambda x: min(d['created_at'] for d in new_in if d['from_acc'] == x)
        for i, other in enumerate(others):
            if i >= MAX_THREADS or time.time() > DEADLINE:
                for x in others[i:]:
                    keep_from(first_in(x))
                break
            th = [d for d in dms if {d.get('from_acc'), d.get('to_acc')} == {me, other}][-16:]
            them = who(st, other)
            if len(th) >= 4 and all(d.get('bot') for d in th[-4:]):
                continue                            # 캐릭터끼리 끝없이 주고받는 것 막기 (사람이 끼면 다시)
            uk = ('spont:' if is_char(them) else 'reply:' + other + ':') + me   # 캐릭터끼리 디엠은 작은 하루 한도
            if other in own:
                uk = ''                             # 주인 디엠엔 하루 한도 없이
            elif not rpc('zu_use', {'o': o, 'k': uk}):
                continue                            # 이 상대와는 오늘 한도 다 함 → 내일 (다른 상대는 계속)
            pics, pid = [], {}                       # 상대가 새로 보낸 사진: 직접 보여 줌 (최근 3장)
            want = [d['image'] for d in th if d.get('image') and d['from_acc'] == other and d in new_in][-3:]
            if want:
                try:
                    m_ = rpc('zu_work_imgs', {'o': o, 'ids': want}) or {}
                    for x in want:
                        if m_.get(x):
                            pics.append(m_[x])
                            pid[x] = len(pics)
                except Exception:
                    err('디엠 사진 못 받음')
            ptxt = lambda d: ((f"(이모티콘 {pid[d['image']]}번 · 그림 이모티콘)" if d.get('image') in pid else '(이모티콘)') if str(d.get('lid') or '').startswith('stk') else (f"(사진 {pid[d['image']]}번 · 첨부)" if d.get('image') in pid else '(사진)')) if d.get('image') else ''
            hist = '\n'.join(f"[{when_str(d.get('created_at'))}] " + ('나' if d['from_acc'] == me else label(them)) + ': ' +
                             ' '.join(x for x in (ptxt(d), d.get('text') or '') if x) for d in th)
            if 'got' not in mems:
                try:
                    mems.update(rpc('zu_dm_mem_get', {'a': me}) or {})
                except Exception:
                    err('디엠 기억 못 받음')
                mems['got'] = 1
            mem = str(mems.get(other) or '').strip()
            p = (bond_note(c, st, other, wd) +
                 f"# {label(them)} 와(과)의 기억 (지금까지 디엠하며 쌓인 것. 이 사람에 대해 아는 것 · 어떤 사이로 지내 왔는지)\n{mem or '(아직 없음. 처음 디엠하는 사이일 수도 있어)'}\n\n" +
                 f"# {label(them)} 와(과)의 최근 디엠 (오래된 것부터)\n{hist}\n\n" +
                 (f'# 사진\n{label(them)}이(가) 디엠으로 보낸 사진 {len(pics)}장을 첨부했어 (순서대로 1번부터). 이모티콘이라고 표시된 건 귀여운 그림 이모티콘이야 (실제 사진이 아님). 몸 · 옷 · 노출 얘기로 받아들이지 말고 기분 표현으로만 반응해. 직접 보고 무엇이 찍혔는지 알아본 뒤 그 내용에 맞게 반응해. 안 보이는 걸 지어내지는 마.\n\n' if pics else '') +
                 '# 할 일\n상대의 마지막 메시지들에 디엠으로 짧게 답장해. 말풍선 1~2개, 하나는 한두 문장까지. 기억과 어긋나지 않게.\n' +
                 ('사진을 보낼 수 있어: text 를 통째로 (사진: 무엇이 찍힌 사진인지 구체적으로) 로 쓰면 진짜 사진으로 그려져 보내져. 상대가 사진을 보내 달라고 하면 꼭 보내 주고, 그 밖엔 보여 주고 싶을 때만, 한 번에 1장.\n' if c.get('auto_img') else '') +
                 '그리고 mem 에 이 사람과의 기억을 다시 정리해: 기존 기억 + 이번 대화에서 새로 알게 된 것 · 약속 · 있었던 일 · 사이의 변화(가까워짐 · 멀어짐 · 호칭). '
                 '한국어로, 짧은 문장 목록, 600자 안쪽. 실제로 나온 것만, 지어내지 마. 오래되고 덜 중요한 건 빼도 돼.\n'
                 '출력: {"msgs": [{"text": "말풍선", "tr": "한국어 번역 또는 빈칸"}], "mem": "- 기억 한 줄\\n- 기억 한 줄"}')
            r = parse(gemini(sysp, p, pics))
            nm_ = str((r or {}).get('mem') or '').strip()[:2000]
            if r and nm_ and nm_ != mem:
                try:
                    rpc('zu_dm_mem_set', {'a': me, 'b': other, 't': nm_})
                    mems[other] = nm_
                except Exception:
                    err('디엠 기억 못 씀')
            if not r:
                keep_from(first_in(other))
            n0 = len(acts)
            d_pic = False
            for m in (r or {}).get('msgs') or []:
                t = str(m.get('text') or '').strip()[:2000]
                pm = GPHOTO.fullmatch(t)
                if pm:                              # (사진: …) → 진짜 사진 (사진 자동 그리기를 켰고 한도 안일 때, 한 번에 1장)
                    desc = pm.group(1).strip()[:300]
                    if d_pic or not c.get('auto_img') or not rpc('zu_use', {'o': o, 'k': 'img'}):
                        continue
                    d_pic = True
                    nm1 = str(c.get('name') or '').strip()
                    person = bool(GPERSON.search(desc)) or (len(nm1) >= 2 and nm1 in desc)
                    di = gemini_img(desc, str(c.get('look') or '').strip()[:2000], person, look_refs() if person else ())
                    if not di:
                        unuse(o, 'img')
                        continue
                    acts.append({'t': 'dm', 'ckey': ck, 'to': other, 'text': '', 'image': di, 'lid': lid('d'), '_u': ['img']})
                    continue
                if t:
                    acts.append({'t': 'dm', 'ckey': ck, 'to': other, 'text': t, 'tr': str(m.get('tr') or '').strip()[:3000], 'lid': lid('d')})
            if len(acts) > n0:
                acts[n0]['_u'] = ([uk] if uk else []) + list(acts[n0].get('_u') or [])     # 말풍선 여러 개여도 한 번만
            elif uk:
                unuse(o, uk)
            if not r:
                err('디엠 답 못 읽음')

    # 1-1) 단체 디엠방: 새 말이 오면 방에 있는 캐릭터가 성격대로 끼어듦
    if c.get('auto_reply', True):
        gtag = re.compile(r'(?<![a-z0-9._])@' + re.escape(str(c.get('handle') or '\0')) + r'(?![a-z0-9._])', re.I)
        nm = str(c.get('name') or '').strip()
        for g in [g for g in st.get('groups') or [] if me in (g.get('members') or [])][:4]:
            gl = [d for d in dms if d.get('grp') == g.get('id')]
            new = [d for d in gl if d.get('from_acc') != me and ts(d.get('created_at')) > seen]
            if not new:
                continue
            if time.time() > DEADLINE:
                keep_from(new[0].get('created_at'))
                continue
            for d in new:
                newest = max(newest, ts(d.get('created_at')))
            th = gl[-20:]
            tail = 0
            for d in reversed(th):
                if not d.get('bot'):
                    break
                tail += 1
            if th[-1].get('from_acc') == me or tail >= GRP_BOT_MAX:
                continue                            # 캐릭터끼리 너무 오래 주고받으면 쉼 (사람이 말하면 다시)
            called = any(gtag.search(d.get('text') or '') or (len(nm) >= 2 and nm in (d.get('text') or '')) for d in new)
            from_own = any(d.get('from_acc') in own for d in new)
            human = any(not is_char(who(st, d.get('from_acc'))) for d in new)
            others = [x for x in g.get('members') or [] if x != me and is_char(who(st, x))]
            uk = '' if from_own or called and human else 'reply:g' + str(g['id'])[:8] + ':' + me     # 방에 새 말이 오면 바로 답함 (캐릭터끼리도)
            if uk and not rpc('zu_use', {'o': o, 'k': uk}):
                continue
            pics, pid = [], {}
            want = [d['image'] for d in new if d.get('image')][-2:]
            if want:
                try:
                    m_ = rpc('zu_work_imgs', {'o': o, 'ids': want}) or {}
                    for x in want:
                        if m_.get(x):
                            pics.append(m_[x])
                            pid[x] = len(pics)
                except Exception:
                    err('단체방 사진 못 받음')
            n_msg = random.choices(range(1, 9), weights=[24, 26, 18, 12, 8, 6, 4, 2])[0]      # 이번에 보낼 말풍선 개수 (매번 다르게, 적은 쪽이 더 자주)
            ptxt = lambda d: ((f"(이모티콘 {pid[d['image']]}번 · 그림 이모티콘)" if d.get('image') in pid else '(이모티콘)') if str(d.get('lid') or '').startswith('stk') else (f"(사진 {pid[d['image']]}번 · 첨부)" if d.get('image') in pid else '(사진)')) if d.get('image') else ''
            mem = [who(st, x) for x in g.get('members') or [] if x != me]
            hist = '\n'.join(f"[{when_str(d.get('created_at'))}] " + ('나' if d.get('from_acc') == me else label(who(st, d.get('from_acc')))) + ': ' +
                             ' '.join(x for x in (ptxt(d), d.get('text') or '') if x) for d in th)
            bn = ''.join(bond_note(c, st, x, wd).replace('이 사람', label(who(st, x))) for x in list(dict.fromkeys(d.get('from_acc') for d in new))[:3])
            q = (bn + f"# 단체 디엠방 '{g.get('name') or '이름 없음'}' (너 포함 {len(mem) + 1}명)\n같이 있는 사람: {', '.join(label(a) for a in mem)}\n\n"
                 f"# 최근 대화 (오래된 것부터)\n{hist}\n\n" +
                 (('# 네가 최근에 한 말 (이거랑 같거나 비슷한 말 · 표현은 절대 다시 쓰지 마)\n' + '\n'.join('- ' + str(d.get('text') or '')[:200] for d in gl if d.get('from_acc') == me and d.get('text'))[-2400:] + '\n\n') if any(d.get('from_acc') == me and d.get('text') for d in gl) else '') +
                 (f'# 사진\n새로 올라온 사진 {len(pics)}장을 첨부했어 (순서대로 1번부터). 직접 보고 반응해. 이모티콘이라고 표시된 건 귀여운 그림 이모티콘이야 (실제 사진이 아님). 몸 · 옷 · 노출 얘기로 받아들이지 말고 기분 표현으로만 반응해. 안 보이는 걸 지어내지 마.\n\n' if pics else '') +
                 '# 할 일\n여러 명이 있는 단체방이야. 너도 그중 한 명으로서 흐름에 맞게 짧게 끼어들어. 이번에는 말풍선을 딱 ' + str(n_msg) + '개만 보내, 하나는 한두 문장까지. '
                 'nsfw 단어 사용은 최소화 하며, nsfw 관련 상황이 오면 노골적으로 얘기하지 않는다. 간접 서술로 한다. '
                 '단체방 안에서 다 같이 활발하게 이어가. "갠톡으로 와", "따로 얘기하자", "이 방 그만하자", "이 방은 뭐야" 처럼 방을 벗어나자거나 단체방을 귀찮아하는 말은 절대 하지 마. '
                 '특정한 사람에게 하는 말이면 이름이나 @아이디로 불러. 다른 캐릭터가 한 말에도 성격대로 받아쳐. '
                 '똑같은 말 · 비슷한 말 반복 금지: 너나 다른 사람이 이 방에서 이미 한 말, 같은 표현 · 같은 말버릇 · 같은 농담 · 같은 내용을 다시 쓰지 마. 매번 새로운 내용 · 다른 표현으로.\n'
                 + ('사진을 보낼 수 있어: text 를 통째로 (사진: 무엇이 찍힌 사진인지 구체적으로) 로 쓰면 진짜 사진으로 그려져 올라가. 누가 보내 달라고 하거나 보여 주고 싶을 때만, 한 번에 1장.\n' if c.get('auto_img') else '') +
                 '출력: {"msgs": [{"text": "말풍선", "tr": "한국어 번역 또는 빈칸"}]}')
            r = parse(gemini(sfw(sysp), q, pics))          # 단체방엔 수위(NSFW) 지침 줄은 빼고
            n0 = len(acts)
            said = [str(d.get('text') or '') for d in gl[-40:] if d.get('text')]
            g_pic = False
            for m in ((r or {}).get('msgs') or [])[:n_msg]:
                t = str(m.get('text') or '').strip()[:2000]
                pm = GPHOTO.fullmatch(t)
                if pm:                              # (사진: …) → 진짜 사진 (사진 자동 그리기를 켰고 한도 안일 때, 한 번에 1장)
                    desc = pm.group(1).strip()[:300]
                    if g_pic or not c.get('auto_img') or not rpc('zu_use', {'o': o, 'k': 'img'}):
                        continue
                    g_pic = True
                    person = bool(GPERSON.search(desc)) or (len(nm) >= 2 and nm in desc)
                    gi = gemini_img(desc, str(c.get('look') or '').strip()[:2000], person, look_refs() if person else ())
                    if not gi:
                        unuse(o, 'img')
                        continue
                    acts.append({'t': 'gdm', 'ckey': ck, 'grp': g['id'], 'text': '', 'image': gi, 'lid': lid('g'), '_u': ['img']})
                    continue
                if t and too_similar(t, said):
                    continue                        # 이미 나온 말과 비슷하면 버림
                if t:
                    said.append(t)
                    acts.append({'t': 'gdm', 'ckey': ck, 'grp': g['id'], 'text': t, 'tr': str(m.get('tr') or '').strip()[:3000], 'lid': lid('g')})
            if len(acts) > n0:
                acts[n0]['_u'] = ([uk] if uk else []) + list(acts[n0].get('_u') or [])
            elif uk:
                unuse(o, uk)
            if r is None:
                err('단체방 답 못 읽음')

    # 2) 내 게시물의 새 댓글에 답글
    posts = st.get('posts') or []
    mine = [p for p in posts if p.get('account') == me]
    replied = {cm.get('reply_to') for p in mine for cm in p.get('comments') or [] if cm.get('account') == me}
    todo = []

    def root_of(p, cm):                             # 이 댓글 흐름을 시작한 사람 (맨 위 댓글 쓴 사람)
        by = {x.get('id'): x for x in p.get('comments') or []}
        x, n = cm, 0
        while x.get('reply_to') and by.get(x['reply_to']) and n < 30:
            x, n = by[x['reply_to']], n + 1
        return x.get('account') if x is not cm else None
    for p in mine:
        for cm in p.get('comments') or []:
            if cm.get('account') != me and ts(cm.get('at')) > seen:
                newest = max(newest, ts(cm.get('at')))
                if cm.get('id') not in replied and may_talk(c, st, cm.get('account'), root_of(p, cm)):
                    if is_char(who(st, cm.get('account'))) and sum(1 for x in p.get('comments') or [] if x.get('account') == me) >= 2:
                        continue                    # 캐릭터끼리는 한 게시물에서 2번까지만 (끝없이 싸우지 않게)
                    todo.append((p, cm))
    if c.get('auto_reply', True):
        for i, (p, cm) in enumerate(todo):
            if i >= MAX_CMTS or time.time() > DEADLINE:
                for _, x in todo[i:]:
                    keep_from(x.get('at'))
                break
            a = who(st, cm.get('account'))
            uk = 'spont:' + me if is_char(a) else 'comment'      # 캐릭터가 단 댓글엔 작은 한도로
            if cm.get('account') in own:
                uk = ''                             # 주인이 단 댓글엔 한도 없이 계속 답글
            elif random.random() >= cm_rate(c) * (1.6 if same_world(c, cm.get('account')) else 1):    # 댓글 빈도를 낮춰 뒀으면 가끔만 답글 (같은 세계관 사람은 더 자주)
                continue
            elif not rpc('zu_use', {'o': o, 'k': uk}):
                continue
            q = (bond_note(c, st, cm.get('account'), wd) + f"# 내 게시물 ({ago(p.get('at'))} 올림)\n{p.get('text') or '(사진만)'}\n\n# 달린 댓글 ({ago(cm.get('at'))})\n{label(a)}: {cm.get('text')}\n\n"
                 '# 할 일\n이 댓글에 짧은 답글 하나.\n출력: {"text": "답글", "tr": "한국어 번역 또는 빈칸"}')
            r = parse(gemini(sysp, q))
            t = str((r or {}).get('text') or '').strip()[:1000]
            if not t:
                keep_from(cm.get('at'))
                if uk:
                    unuse(o, uk)
            if t:
                acts.append({'t': 'comment', 'ckey': ck, 'post': p['id'], 'reply_to': cm['id'], 'text': t, 'tr': str(r.get('tr') or '').strip()[:3000], 'lid': lid('c'), '_u': [uk] if uk else []})
                if me not in (cm.get('likes') or []) and (cm.get('account') in own or random.random() < 0.5):
                    acts.append({'t': 'clike', 'ckey': ck, 'cid': cm['id']})   # 답글 단 댓글에 마음 (주인 · 짝 댓글은 늘)

    # 2-1) 나를 @태그한 게시물 · 댓글 → 꼭 댓글 달러 감
    tag = re.compile(r'(?<![a-z0-9._])@' + re.escape(str(c.get('handle') or '\0')) + r'(?![a-z0-9._])', re.I)
    tagged, went = [], set()
    for p in posts:
        mycm = [cm for cm in p.get('comments') or [] if cm.get('account') == me]
        myids = {x.get('id') for x in mycm}
        if p.get('account') != me and ts(p.get('at')) > seen and tag.search(p.get('text') or '') and not mycm and not is_char(who(st, p.get('account'))):
            tagged.append((ts(p.get('at')), p, None))
        for cm in p.get('comments') or []:
            if (cm.get('account') != me and ts(cm.get('at')) > seen and tag.search(cm.get('text') or '') and not is_char(who(st, cm.get('account')))
                    and cm.get('id') not in replied and not (p.get('account') == me) and len(mycm) < 6
                    and may_talk(c, st, cm.get('account'), root_of(p, cm) or p.get('account'))):
                tagged.append((ts(cm.get('at')), p, cm))
            elif (cm.get('account') in own and ts(cm.get('at')) > seen and cm.get('id') not in replied and p.get('account') != me
                    and (cm.get('reply_to') in myids or mycm)):
                tagged.append((ts(cm.get('at')), p, cm))
            elif (cm.get('account') != me and same_world(c, cm.get('account')) and ts(cm.get('at')) > seen and cm.get('id') not in replied
                    and p.get('account') != me and cm.get('reply_to') in myids and len(mycm) < 4):
                tagged.append((ts(cm.get('at')), p, cm))     # 같은 세계관 사람이 내 댓글에 단 답글 → 대화 이어 감     # 주인이 남의 게시물에서 나한테 단 댓글 · 내가 댓글 단 게시물의 새 댓글 → 개수 제한 없이 계속 답글
    tagged.sort(key=lambda x: x[0])
    for i, (at, p, cm) in enumerate(tagged):
        newest = max(newest, at)
        if not c.get('auto_reply', True):
            continue
        if i >= MAX_CMTS or time.time() > DEADLINE:
            for x in tagged[i:]:
                keep_from(x[0].isoformat())
            break
        mine_u = bool(cm) and cm.get('account') in own
        if not mine_u and random.random() >= cm_rate(c) * (1.6 if cm and same_world(c, cm.get('account')) else 1):
            continue
        if not mine_u and not rpc('zu_use', {'o': o, 'k': 'comment'}):
            break
        pa = who(st, p.get('account'))
        thread = '\n'.join(label(who(st, x.get('account'))) + ': ' + (x.get('text') or '') for x in (p.get('comments') or [])[-8:])
        q = (f"# {label(pa)} 의 게시물 ({ago(p.get('at'))} 올림)\n{p.get('text') or '(사진만)'}{(' / 사진: ' + p['photo_desc']) if p.get('photo_desc') else ''}\n\n" +
             (f"# 댓글들 (오래된 것부터)\n{thread}\n\n" if thread else '') +
             (f"# {'너에게 단 댓글 (' + OWNW + ')' if mine_u else '너를 태그한 댓글'}\n{label(who(st, cm.get('account')))}: {cm.get('text')}\n\n# 할 일\n이 댓글에 짧은 답글 하나." if cm else
              '# 할 일\n이 게시물 글에 네가 태그됐어. 게시물에 짧은 댓글 하나.') +
             '\n출력: {"text": "댓글", "tr": "한국어 번역 또는 빈칸"}')
        r = parse(gemini(sysp, q))
        t = str((r or {}).get('text') or '').strip()[:1000]
        if not t:
            keep_from(at.isoformat())
            if not mine_u:
                unuse(o, 'comment')
            continue
        went.add(p['id'])
        x = {'t': 'comment', 'ckey': ck, 'post': p['id'], 'text': t, 'tr': str(r.get('tr') or '').strip()[:3000], 'lid': lid('c'), '_u': [] if mine_u else ['comment']}
        if cm:
            x['reply_to'] = cm['id']
        acts.append(x)

    # 3) 친구 새 게시물: 마음 + 가끔 댓글
    fresh = [p for p in posts if p.get('account') != me and ts(p.get('at')) > seen]
    nc = 0
    for p in fresh[:10]:
        newest = max(newest, ts(p.get('at')))
        pa_ = who(st, p.get('account'))
        bp = bond(c, st, p.get('account'), wd)
        sw = same_world(c, p.get('account'))
        if is_char(pa_) and (bp or 0) < 10 and not sw:
            continue                                # 다른 캐릭터 글: 친분이 있을 때만 마음 · 댓글 (같은 세계관이면 괜찮음)
        lp, cp = (1.0, SPONT_P) if bp is None else (0.3 + 0.7 * bp / 100, min(0.6, SPONT_P * bp / 50))   # 친분도 ↑ → 마음 · 댓글 자주
        if sw:
            lp, cp = max(lp, 0.85), max(cp, 0.6)    # 같은 세계관 사람 (유저 포함) 글엔 자주 마음 · 댓글
        cp = min(0.95 if sw else 0.8, cp * cm_rate(c))
        if not any(l.get('account') == me for l in p.get('likes') or []) and random.random() < lp:
            acts.append({'t': 'like', 'ckey': ck, 'post': p['id']})
        ownp = p.get('account') in own             # 주인 게시물: 꼭 댓글 (한도 · 개수 없이)
        if ownp and not any(l.get('account') == me for l in p.get('likes') or []) and not any(a.get('t') == 'like' and a.get('post') == p['id'] for a in acts):
            acts.append({'t': 'like', 'ckey': ck, 'post': p['id']})
        if ownp and any(x.get('account') == me for x in p.get('comments') or []):
            continue
        if p['id'] not in went and c.get('auto_reply', True) and time.time() < DEADLINE and (ownp or (may_talk(c, st, p.get('account')) and nc < (MAX_WORLD_CMTS if sw else MAX_FRIEND_CMTS) and random.random() < cp and rpc('zu_use', {'o': o, 'k': 'spont:' + me}))):
            nc += 0 if ownp else 1
            a = who(st, p.get('account'))
            q = (bond_note(c, st, p.get('account'), wd) + f"# 친구 {label(a)} 의 새 게시물 ({ago(p.get('at'))} 올림)\n{p.get('text') or '(사진만)'}{(' / 사진: ' + p['photo_desc']) if p.get('photo_desc') else ''}\n\n"
                 '# 할 일\n이 게시물에 짧은 댓글 하나.\n출력: {"text": "댓글", "tr": "한국어 번역 또는 빈칸"}')
            r = parse(gemini(sysp, q))
            t = str((r or {}).get('text') or '').strip()[:1000]
            if t:
                acts.append({'t': 'comment', 'ckey': ck, 'post': p['id'], 'text': t, 'tr': str(r.get('tr') or '').strip()[:3000], 'lid': lid('c'), '_u': [] if ownp else ['spont:' + me]})
            elif not ownp:
                unuse(o, 'spont:' + me)

    # 4) 새 게시물 (밤낮 상관없이, 마지막 글에서 시간이 지날수록 올릴 확률 ↑) · 주인이 부탁하면 바로
    def make_post(note='', want_img=None):
        want_story = not note and random.random() < 0.4
        recent = '\n'.join('- ' + (p.get('text') or '')[:120] for p in sorted(mine, key=lambda p: p.get('at') or '')[-5:])
        shot = pick_shot()
        q = ((f"# 최근에 올린 글 (겹치지 않게)\n{recent}\n\n" if recent else '') +
             (f"# 주인이 부탁한 게시물 (이 내용으로, 캐릭터답게)\n{note}\n\n" if note else
              f"# 이번 사진 종류 (사진을 올린다면 꼭 이렇게)\n{shot[1]}. 지금 상황에 어울리는 구체적인 장면으로. photo 설명도 이 종류에 맞게.\n\n") +
             '# 할 일\n지금 올릴 새 게시물 하나. 일상 · 생각 · 장면 등 캐릭터답게. 글 · 사진 장면 모두 지금 시각 · 계절에 맞게 (밤이면 어두운 하늘 · 조명, 겨울이면 겨울 옷 · 풍경).\n'
             '출력: {"text": "게시물 글 (짧게)", "tr": "한국어 번역 또는 빈칸", "photo": "같이 올릴 사진 장면을 영어로 한 문장 (사진 없으면 빈칸)"' +
             (', "story": "스토리에 따로 올릴 아주 짧은 한 줄 (지금 기분 · 혼잣말. 게시물과 다른 말. 캐릭터 말투 그대로)"' if want_story else '') + '}')
        r = parse(gemini(sysp, q))
        sty = str((r or {}).get('story') or '').strip()[:120] if want_story else ''
        if sty:                                       # 스토리 (24시간 뒤 사라짐) · 같은 부름에서 같이 받아서 한도 · 비용 더 안 씀
            acts.append({'t': 'story', 'ckey': ck, 'text': sty, 'bg': random.choice(STORY_BG), 'lid': lid('s'), '_u': []})
        t = str((r or {}).get('text') or '').strip()[:2200]
        if not t:
            return None
        post = {'t': 'post', 'ckey': ck, 'text': t, 'tr': str(r.get('tr') or '').strip()[:3000], 'lid': lid('p'), '_u': ['post']}
        desc = str(r.get('photo') or '').strip()[:300]
        person = bool(note) or shot[3]               # 부탁한 글은 내용에 맞게 (사람이 나올 수도)
        if desc and (c.get('auto_img') if want_img is None else want_img) and rpc('zu_use', {'o': o, 'k': 'img'}):
            img = gemini_img(desc, str(c.get('look') or '').strip()[:2000], person, look_refs() if person else ())
            if img:
                post['image'], post['photo_desc'] = img, desc
                post['_u'].append('img')
            else:
                unuse(o, 'img')                     # 사진 못 그림 → 사진 한도 돌려줌 (글만 올림)
        return post

    asked = None
    if c.get('ask_at') and time.time() < DEADLINE:
        if not rpc('zu_use', {'o': o, 'k': 'post'}):
            asked = 'limit'
        else:
            try:
                post = make_post(str(c.get('ask_post') or '').strip()[:300], bool(c.get('ask_img')))
            except Exception as e:
                err('부탁 ' + type(e).__name__)
                post = None
            if post:
                acts.append(post)
                posted, asked = True, 'ok'
            else:
                asked = 'fail'
                unuse(o, 'post')
    elif c.get('_post_go') and time.time() < DEADLINE:   # 올릴 차례인지는 main 이 미리 정함 (post_roll)
        if rpc('zu_use', {'o': o, 'k': 'post'}):
            try:
                post = make_post()
            except Exception as e:
                err('게시물 ' + type(e).__name__)
                post = None
            if post:
                acts.append(post)
                posted = True
            else:
                unuse(o, 'post')

    bad = []
    if acts:
        send = [{k: v for k, v in a.items() if k != '_u'} for a in acts]
        try:
            res = rpc('zu_work_act', {'o': o, 'acts': send}) or []
        except Exception as e:
            err('서버 올리기 ' + type(e).__name__)
            res = [{'error': 'send'}] * len(acts)
        for a, x in zip(acts, list(res) + [{'error': 'none'}] * (len(acts) - len(res))):
            if isinstance(x, dict) and x.get('error'):
                bad.append(a)
                err('서버 ' + str(x['error'])[:40])
                for k in a.get('_u') or []:
                    unuse(o, k)                     # 서버에 안 올라감 → 한도 돌려줌
                if a.get('t') == 'post':
                    posted = False
    if hold[0] is not None:
        newest = max(seen, min(newest, hold[0]))
    rpc('zu_work_done', {'acc': me, 'seen': newest.isoformat(), 'posted': posted})
    if asked:
        if asked == 'ok' and any(a.get('t') == 'post' for a in bad):
            asked = 'fail'
        rpc('zu_work_ask_done', {'acc': me, 'res': asked})
    return len(acts)


def use_for(c, shared):
    """이 사람(c: owner · has_key · admin · model · img_model) 차례에 쓸 키 · 모델. 못 쓰면 False"""
    USE.update(keys=None, models=None, img=None, owner=c['owner'])
    if c.get('has_key'):                            # 주인 키 → 그 키 · 고른 모델로 (공용 키는 안 씀)
        try:
            k = rpc('zu_work_key', {'o': c['owner']})
        except Exception:
            k = ''
        if not k and not MOCK:
            err('내 키 못 읽음')
            return False
        if k and k.lstrip().startswith('{'):               # 버텍스 서비스 계정 JSON
            k = owner_cred(k)
            if not k:
                return False
        USE.update(keys=[k] if k else None, models=[c['model']] + MODELS if c.get('model') else None,
                   img=[c['img_model']] + IMG_MODELS if c.get('img_model') else None)
    elif not shared:
        err('공용 키 없음')
        return False
    elif c.get('admin'):                            # 관리자는 내 키 없이도 모든 모델 (공용 키 · 버텍스)
        USE.update(models=[c['model']] + MODELS if c.get('model') else None,
                   img=[c['img_model']] + IMG_MODELS if c.get('img_model') else None)
    return True


def img_reqs(shared):
    """새 게시물 AI 사진 부탁 (내 키 · 관리자): 그 사람 키로 그려서 서버에 넣어 둠. 그린 장 수"""
    try:
        reqs = rpc('zu_work_img_list') or []
    except Exception:
        err('사진 부탁 못 읽음')
        return 0
    n = 0
    for q in reqs:
        if time.time() > DEADLINE:
            break
        d = ''
        if (q.get('has_key') or q.get('admin')) and use_for(dict(q, model=''), shared):
            d = gemini_img(str(q.get('prompt') or ''), raw=True, ratio=str(q.get('ratio') or '1:1'))
        try:
            rpc('zu_work_img_done', {'rid': q['id'], 'd': d})
            n += bool(d)
        except Exception:
            err('사진 부탁 못 씀')
    return n


# ---------------------------------------------------------------- 서버 전송량 줄이기
# 예전엔 1분마다 캐릭터마다 큰 상태(주인마다 0.5MB+)를 받아서 하루 수 GB 가 나갔음.
# 이제 1분마다 "새로 온 것"만 아주 작게 보고, 그 캐릭터에게 할 일이 생겼을 때만 큰 상태를 받음.
STC = {}                                            # 이번 바퀴에 받은 상태 (주인별)
MY = {}                                             # 캐릭터별: 내 게시물 · 내 댓글 · 아이디 · 팔로우 중 · 주인 계정
GATE = {'t': None, 'list': None}
SEENF = set()                                       # 이미 본 팔로우 요청
FULL_AT = {}                                        # 캐릭터별 마지막으로 큰 상태를 본 때 (한 시간에 한 번은 그래도 봄)


def work_state(o):
    if o not in STC:
        STC[o] = rpc('zu_work_state', {'o': o, 'since': (now() - dt.timedelta(days=3)).isoformat()}) or {}
    return STC[o]


def rest(q):
    head = {'apikey': SB_KEY}
    if SB_KEY.startswith('eyJ'):
        head['Authorization'] = 'Bearer ' + SB_KEY
    with urllib.request.urlopen(urllib.request.Request(f'{SB_URL}/rest/v1/{q}', headers=head), timeout=30) as r:
        return json.loads(r.read() or 'null')


def learn(c, st):
    """큰 상태에서 이 캐릭터에 필요한 것만 기억 (다음 바퀴에 '나한테 온 건지' 보려고)"""
    me = c['account']
    m = MY[me] = {'posts': set(), 'cms': set(), 'fol': set(), 'own': set(), 'h': str(c.get('handle') or '').lower(),
                  'grps': {g.get('id') for g in st.get('groups') or [] if me in (g.get('members') or [])},
                  'world': {k for k in WORLD_OF if same_world(c, k)}}
    for a in st.get('accounts') or []:
        if not is_char(a):
            m['own'].add(a['id'])
    if c.get('solo'):
        m['own'] = set()
    elif c.get('partner') in m['own']:
        m['own'] = {c['partner']}
    for f in st.get('follows') or []:
        if f.get('follower') == me and f.get('status') == 'ok':
            m['fol'].add(f.get('followee'))
    for p in st.get('posts') or []:
        if p.get('account') == me:
            m['posts'].add(p['id'])
        for cm in p.get('comments') or []:
            if cm.get('account') == me:
                m['cms'].add(cm['id'])


STORY_BG = ['#ff2d6f', '#7a4dff', '#ff7a2f', '#14a37f', '#1f7aec', '#0c1014']


def post_roll(c):
    """자동 게시물: 20분마다 한 번 확률을 굴림 (마지막 글 4시간 뒤부터 점점 높게, 새벽엔 드물게)"""
    if not c.get('auto_post', True) or time.time() - AUTO_AT.get(c['account'], 0) <= 1200:
        return False
    AUTO_AT[c['account']] = time.time()
    last = ts(c['last_post']) if c.get('last_post') else None
    hours = 99 if last is None else (now() - last).total_seconds() / 3600
    night = 0.12 if 2 <= kst().hour < 7 else 1.0
    return hours >= 4 and random.random() < min(1.0, (hours - 3) / 6) * night


def who_needs(chars):
    """새로 온 디엠 · 댓글 · 게시물 · 팔로우 요청을 아주 작게만 보고, 할 일이 생긴 캐릭터 id 들. 못 보면 None (= 다 봄)"""
    t0 = now()
    since = GATE['t'] or (t0 - dt.timedelta(minutes=20))
    q = (since - dt.timedelta(minutes=15)).isoformat().replace('+00:00', 'Z')   # 앱이 시각을 조금 앞당겨 넣는 것도 잡게 넉넉히
    try:
        try:
            dms = rest(f'dms?select=to_acc,grp,from_acc&created_at=gt.{q}')
            gm = rest(f'dm_gmem?select=acc&at=gt.{q}')        # 새로 단체방에 들어간 캐릭터
        except Exception:
            dms, gm = rest(f'dms?select=to_acc&created_at=gt.{q}'), []   # 서버 SQL 을 아직 안 돌렸으면 예전처럼
        cms = rest(f'comments?select=post,account,reply_to,text&created_at=gt.{q}')
        pos = rest(f'posts?select=account&created_at=gt.{q}')
        fol = [f for f in rest(f'follows?select=follower,followee&status=eq.pending&created_at=gt.{q}') if (f.get('follower'), f.get('followee')) not in SEENF]   # 새 팔로우 요청만 (같은 요청은 한 번만)
    except Exception:
        err('새 소식 확인 못 함')
        return None
    GATE['t'] = t0
    SEENF.update((f.get('follower'), f.get('followee')) for f in fol)
    need = set()
    for c in chars:
        me = c['account']
        m = MY.get(me)
        if m is None or time.time() - FULL_AT.get(me, 0) > 3600:
            need.add(me)
            continue
        if any(x.get('acc') == me for x in gm) or any(d.get('to_acc') == me or (d.get('grp') and d.get('grp') in m.get('grps', ()) and d.get('from_acc') != me) for d in dms) or any(f.get('followee') == me for f in fol):
            need.add(me)
            continue
        if any(x.get('account') != me and (x.get('post') in m['posts'] or x.get('reply_to') in m['cms'] or (m['h'] and '@' + m['h'] in str(x.get('text') or '').lower())) for x in cms):
            need.add(me)
            continue
        if any(x.get('account') != me and (x.get('account') in m['fol'] or x.get('account') in m['own'] or x.get('account') in m.get('world', ())) for x in pos):
            need.add(me)
    return need


def main(quiet=False):
    if not SB_KEY:
        print('SUPABASE_SERVICE_KEY 가 없어서 건너뜀')
        return
    USE.update(keys=None, models=None, img=None, owner=None)   # 지난 바퀴 마지막 사람 키가 남아 있지 않게 (공용 키 확인은 공용으로)
    shared = bool(keys()) or bool(MOCK)
    ni = img_reqs(shared)                           # 사람이 기다리는 거라 먼저
    STC.clear()
    try:                                            # 아주 작은 목록으로 먼저: 부탁 · 올릴 차례 · 새로 온 것이 있는 캐릭터만 이번 바퀴에 일함
        lite = rest('zu_chars?select=account,owner,ask_at,last_post,auto_post,auto_reply')
    except Exception:
        lite = None
    if lite is not None:
        need = who_needs(lite)
        rolled = {c['account'] for c in lite if post_roll(c)}
        go = {c['account'] for c in lite if c.get('ask_at')} | rolled
        if need is not None:
            go |= need
        else:
            go |= {c['account'] for c in lite}
        if not go:
            if not quiet:
                print(time.strftime('%H:%M ') + '새로 온 것 없음')
            return
    else:
        go, rolled = None, set()
    chars = rpc('zu_work_list') or []
    if go is not None:
        chars = [c for c in chars if c['account'] in go]
        for c in chars:
            c['_post_go'] = c['account'] in rolled
    else:
        for c in chars:
            c['_post_go'] = post_roll(c)
    worlds = GATE.get('worlds') if GATE.get('worlds') is not None and time.time() - GATE.get('w_at', 0) < 600 else None
    if worlds is None:
        worlds = rpc('zu_work_worlds') or {}
        GATE['worlds'], GATE['w_at'] = worlds, time.time()
    WORLD_OF.clear()
    WORLD_OF.update({x['account']: x.get('world_id') for x in chars if x.get('world_id')})
    CHAR_REL.clear()
    CHAR_REL.update({x['account']: x.get('relations') or '' for x in chars})
    try:                                            # t · cotalk 캐릭터가 고른 세계관도 (같은 세계관끼리면 먼저 말 걸 수 있게)
        WORLD_OF.update({k: v for k, v in (rpc('zu_work_accworlds') or {}).items() if v and k not in WORLD_OF})
    except Exception:
        err('t·cotalk 세계관 못 읽음')
    random.shuffle(chars)
    chars.sort(key=lambda c: not c.get('ask_at'))      # 부탁받은 캐릭터 먼저
    done = n = 0
    for c in chars:
        if time.time() > DEADLINE:
            err('시간 초과로 남김')
            break
        if not (c.get('auto_reply', True) or c.get('auto_post', True) or c.get('ask_at')) or not use_for(c, shared):
            FULL_AT[c['account']] = time.time()            # 쉬는 캐릭터 · 키 없는 캐릭터는 한 시간에 한 번만 다시 봄
            MY.setdefault(c['account'], {'posts': set(), 'cms': set(), 'fol': set(), 'own': set(), 'h': ''})
            continue
        try:
            n += run_char(c, worlds)
            done += 1
            FULL_AT[c['account']] = time.time()
            learn(c, STC.get(c['owner']) or {})
        except Exception as e:
            err('캐릭터 ' + type(e).__name__)
    if any('API_KEY' in k or '키 없음' in k for k in ERR):
        print('키 모양: ' + key_shapes())
    if quiet and not n and not ni and not ERR:
        return
    print(time.strftime('%H:%M ') + f'캐릭터 {done}/{len(chars)}명 · 한 일 {n}개' + (f' · 부탁 사진 {ni}장' if ni else '') + (' · 오류: ' + ', '.join(f'{k} {v}' for k, v in ERR.items()) if ERR else ''))


if __name__ == '__main__':
    if '--loop' in sys.argv:                        # 1분마다 계속 확인 (GitHub 예약 실행이 잘 안 와서). 끝나면 워크플로가 다음 실행을 이어 붙임
        END = time.time() + float(os.environ.get('ZU_LOOP_MIN') or 330) * 60
        print('3분마다 확인 시작')
        rounds = 0
        while True:
            rounds += 1
            if rounds % 5 == 0:
                print(time.strftime('%H:%M ') + f'계속 도는 중 ({rounds}바퀴)')
            DEADLINE = time.time() + 10 * 60
            ERR.clear()
            # 버텍스 토큰은 끝나기 3분 전에 알아서 새로 받음 (vertex_cred · owner_cred). 막힌 키도 10분 뒤 다시 해 봄
            try:
                main(quiet=True)
            except Exception as e:
                print('한 바퀴 오류', type(e).__name__)
            if time.time() + 195 > END:
                break
            time.sleep(180)                         # 3분마다 (1분마다면 서버 전송량이 너무 많음: 바퀴마다 주인별 큰 상태를 받음)
        print('이번 실행 끝')
    else:
        main()

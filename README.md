# zzunsta

t · cotalk 과 같은 공용 서버(Supabase)를 쓰는 인스타 앱.

- 로그인: 카카오 · 이메일 · GitHub (t · cotalk 에서 로그인한 방법과 같아야 같은 계정)
- 로그인하면 t · cotalk 에서 만든 내 인스타 계정(나 · 캐릭터)을 그대로 씀: 게시물 · 마음 · 댓글 · 팔로우 · 디엠
- zzunsta 에서 새로 만드는 계정은 1인당 내 계정 1개 + 캐릭터 계정 1개 (서버가 막음)
- t · cotalk 계정의 프로필(이름 · 아이디 · 사진)은 원래 사이트에서 바꿈 (여기서 바꾸면 그쪽 값으로 다시 덮임)
- 비공개 계정: 서로 맞팔인 사람만 그 계정 글을 봄

## 켜기

1. 저장소 Settings → Pages → Source: Deploy from a branch, Branch: `main` / `(root)`
2. Supabase → Authentication → URL Configuration → Redirect URLs 에 `https://*.github.io/**` 가 있는지 확인
3. 서버 규칙은 t 저장소의 `supabase/schema.sql` (SQL Editor 에서 실행)

## 고칠 때

커밋 전에 `python3 .github/scripts/bump.py` (빌드 표시가 바뀌면 열려 있는 앱이 알아서 새로고침)

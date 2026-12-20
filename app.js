/* zzunsta — 공용 서버(Supabase)를 쓰는 인스타 앱
   - 로그인(카카오 · 이메일 · GitHub)하면 같은 서버의 내 계정들(t · cotalk 에서 만든 것 포함)을 그대로 씀
   - zzunsta 에서 새로 만들 수 있는 계정: 1인당 유저 1개(zu-me) + 캐릭터 1개(zu-ai). 내 AI 키 · 관리자는 캐릭터 제한 없음 (zu-ai2 …)
   - 토큰 · 대화 내용은 콘솔에 찍지 않음 */
(function () {
    'use strict';

    (function () {           // 기기 저장 공간이 꽉 차면: 다시 받을 수 있는 캐시부터 지우고 한 번 더
        try {
            var S = window.Storage && Storage.prototype, set0 = S && S.setItem;
            if (!set0 || set0.__g) return;
            var keep = /sess|login|token|tok|vault|key|auth|seen|cur$|theme/i;
            var free = function (st, need) {
                var l = [];
                for (var i = 0; i < st.length; i++) { var k = st.key(i), v = st.getItem(k) || ''; l.push([k, v.length, /^sb_ph:|^fd_fb:|cache|img|ph:/i.test(k) ? 0 : 1]); }
                l.sort(function (a, b) { return a[2] - b[2] || b[1] - a[1]; });
                var got = 0;
                l.forEach(function (x) { if (got > need + 50000 || (x[2] && keep.test(x[0])) || x[1] < 2000) return; st.removeItem(x[0]); got += x[1]; });
                return got;
            };
            var g = function (k, v) {
                try { return set0.call(this, k, v); }
                catch (e) { if (!/quota/i.test(String(e && (e.name || e.message)))) throw e; if (free(this, String(v).length)) return set0.call(this, k, v); throw e; }
            };
            g.__g = 1; S.setItem = g;
        } catch (e) {}
    })();
    var SB_URL = 'https://deduzyzoumbinwynwejz.supabase.co', SB_KEY = 'sb_publishable_TqVe7LddWfTfW8lZ4BJq4A_aMZkMkgj';
    var TAG = 'zu', SITE_NAMES = { zu: 'zzunsta' };
    var $ = function (q, r) { return (r || document).querySelector(q); }, $$ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function LS(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
    function uid() { return 'z' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    var toastT = 0;
    function toast(t, ms) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { e.hidden = true; }, ms || 1800); }

    // ---------------------------------------------------------------- 픽토그램 (이모지 안 씀)
    var IC = {
        home: '<path d="M3.5 10.5 12 3.8l8.5 6.7V20a1 1 0 0 1-1 1h-5v-6.2h-5V21h-5a1 1 0 0 1-1-1z"/>',
        search: '<circle cx="11" cy="11" r="6.8"/><path d="m16.2 16.2 4.3 4.3"/>',
        plus: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>',
        heart: '<path d="M12 20.3s-7.8-4.6-8.9-9.7C2.4 7.2 4.6 4.5 7.6 4.5c1.9 0 3.3 1 4.4 2.6 1.1-1.6 2.5-2.6 4.4-2.6 3 0 5.2 2.7 4.5 6.1-1.1 5.1-8.9 9.7-8.9 9.7z"/>',
        user: '<circle cx="12" cy="8.2" r="4"/><path d="M4.5 20.5c.9-3.9 3.8-6 7.5-6s6.6 2.1 7.5 6"/>',
        send: '<path d="M21 3.5 10.2 13.8M21 3.5l-6.8 17-3.9-6.7-6.8-3.9z"/>',
        back: '<path d="M15 4.5 7.5 12l7.5 7.5"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        copy: '<rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
        chat: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.5L3.5 20.5l1.4-4.5a8.4 8.4 0 1 1 15.6-4.4z"/>',
        cam: '<path d="M4 8.2h3.2L9 5.5h6l1.8 2.7H20a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.2a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>',
        lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>',
        more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
        chev: '<path d="m9 5 7 7-7 7"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',
        mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.8 7 8.2 6.2L20.2 7"/>',
        key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16.5 6.5l2.5 2.5M14 9l2 2"/>',
        spark: '<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7-5.6-1.9L10.1 9z"/>',
        out: '<path d="M14 4.5h4.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H14M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-2.6-1.5L14 2.6h-4l-.5 2.4a7.5 7.5 0 0 0-2.6 1.5l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 2.6 1.5l.5 2.4h4l.5-2.4a7.5 7.5 0 0 0 2.6-1.5l2.3.9 2-3.4z"/>',
        trash: '<path d="M4.5 6.5h15M9.5 6.5V4.8a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.7M6.5 6.5l.8 12.6a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12.6M10 10.5v6M14 10.5v6"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
        flag: '<path d="M5.5 21V4.5M5.5 4.5h11l-2 4 2 4h-11"/>',
        globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5s1.1-6.1 3.5-8.5z"/>',
        inbox: '<path d="M3.5 13.5 6 5.5h12l2.5 8v5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><path d="M3.5 13.5h5l1 2h5l1-2h5"/>',
        swap: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
        face: '<circle cx="12" cy="12" r="8.5"/><path d="M8.8 14.3c.8 1 1.9 1.6 3.2 1.6s2.4-.6 3.2-1.6M9.3 9.8h.01M14.7 9.8h.01"/>',
        info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
        users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 19.5c.7-3.4 3.2-5.2 6.5-5.2s5.8 1.8 6.5 5.2"/><path d="M15.5 5.3a3.4 3.4 0 010 6.4M18 14.6c1.9.7 3.1 2.4 3.5 4.9"/>',
        add: '<path d="M12 5v14M5 12h14"/>',
        chk: '<path d="M6 12.5l4 4L18 8.5"/>',
        help: '<path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4.1M12 17.6h.01"/>',
        star: '<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.3 2.9 1.1-6L3.4 9.5l6-.8z" fill="currentColor"/>',
        starp: '<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.8l-5.3 2.9 1.1-6L3.4 9.5l6-.8z"/>',
        img: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="m4 17.5 5-4.5 3.5 3 3-2.5 4.5 4"/>'
    };
    function ic(n, cls) { return '<svg viewBox="0 0 24 24" class="ic-s ' + (cls || '') + '" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }

    // ---------------------------------------------------------------- 로그인 (t · cotalk 과 같은 Supabase 계정)
    // 로그인 · 지금 쓰는 계정은 ① 메모리 ② localStorage ③ IndexedDB 세 군데에 둠
    //   (같은 주소의 t · cotalk 이 localStorage 를 꽉 채우거나 지워도 안 풀리게)
    var SESS_K = 'zu_sess', KMEM = {};
    function idb(mode, fn) {
        return new Promise(function (res) {
            try {
                var r = indexedDB.open('zu-auth', 1);
                r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
                r.onsuccess = function () {
                    try { var tx = r.result.transaction('kv', mode), q = fn(tx.objectStore('kv'));
                        tx.oncomplete = function () { res(q && q.result); r.result.close(); }; tx.onerror = function () { res(null); }; }
                    catch (e) { res(null); }
                };
                r.onerror = function () { res(null); };
            } catch (e) { res(null); }
        });
    }
    function kept(k) { var x = LS(k); if (!x && KMEM[k]) { x = KMEM[k]; LS(k, x); } return x || ''; }
    function keep(k, v) { KMEM[k] = v || ''; LS(k, v || null); idb('readwrite', function (o) { return v ? o.put(v, k) : o.delete(k); }); }
    async function restore() {
        for (let k of [SESS_K, 'zu_cur', 'zu_adm', 'zu_seen', 'zu_dmseen']) {
            if (LS(k)) { KMEM[k] = LS(k); idb('readwrite', function (o) { return o.put(KMEM[k], k); }); continue; }
            if (KMEM[k]) continue;
            var y = await idb('readonly', function (o) { return o.get(k); }); if (y) { KMEM[k] = y; LS(k, y); }
        }
    }
    function sess() { var v = null; try { v = JSON.parse(kept(SESS_K) || 'null'); } catch (e) {} return v; }
    function sessSave(s) { keep(SESS_K, s ? JSON.stringify(s) : ''); }
    function setTok(j) { sessSave({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + (+j.expires_in || 3600) * 1000 }); }
    function back() { return location.origin + location.pathname; }
    function login(pv) { location.href = SB_URL + '/auth/v1/authorize?provider=' + pv + '&redirect_to=' + encodeURIComponent(back()); }
    (function hash() {
        var h = location.hash || ''; if (!/access_token=|error_description=/.test(h)) return;
        var q = new URLSearchParams(h.slice(1));
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        if (q.get('access_token') && q.get('refresh_token')) setTok({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: q.get('expires_in') });
        else setTimeout(function () { toast('로그인을 못 했어요. 다시 해 주세요', 2600); }, 600);
    })();
    window.addEventListener('storage', function (e) { if (e.key === SESS_K && e.newValue) { KMEM[SESS_K] = e.newValue; boot(); } });
    function E(code, st) { var e = new Error(code); e.code = code; e.status = st; return e; }
    async function auth(path, body) {
        var r = await fetch(SB_URL + '/auth/v1/' + path, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) throw E(r.status === 429 ? 'many' : 'auth', r.status);
        return j;
    }
    var tokP = null;
    async function tok() {
        var s = sess(); if (!s) return null;
        if (Date.now() < s.exp - 60000) return s.at;
        var r = await fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.rt }) });
        if (r.status === 400 || r.status === 401) {
            var why = ''; try { var ej = await r.json(); why = String(ej.error_code || ej.error || r.status).slice(0, 40); } catch (e) { why = String(r.status); }
            await new Promise(function (ok) { setTimeout(ok, 1500); });          // 다른 탭 · 창이 먼저 연장했으면 그걸 씀
            var s2 = sess(); if (s2 && s2.rt !== s.rt) return s2.exp > Date.now() + 60000 ? s2.at : tok();
            if (s2 && s2.rt === s.rt) sessSave(null);
            LS('zu_why', new Date().toLocaleString() + ' · ' + why);                // 왜 풀렸는지 (토큰 · 개인정보 아님)
            toast('로그인이 풀렸어요. 다시 로그인해 주세요', 3000); return null;
        }
        if (!r.ok) throw E('net', r.status);
        var j = await r.json(); setTok(j); return j.access_token;
    }
    async function rpc(fn, body) {
        if (!tokP) tokP = tok().finally(function () { tokP = null; });
        var t = await tokP; if (!t) { render(); throw E('login'); }
        var r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
        if (r.status === 401) { var s = sess(); if (s) { s.exp = 0; sessSave(s); } throw E('auth', 401); }
        if (!r.ok) { var er = E('http', r.status); try { er.detail = String((await r.json()).message || '').slice(0, 60); } catch (x) {} throw er; }
        var txt = await r.text(); return txt ? JSON.parse(txt) : null;
    }
    async function act(list) {
        var r = await rpc('zz_act', { acts: list });
        var bad = (r || []).filter(function (x) { return x && x.error; });
        if (bad.length) throw E(bad[0].error === 'handle taken' ? 'taken' : bad[0].error === 'zu one each' ? 'one' : 'act');
        return r;
    }

    // ---------------------------------------------------------------- 서버 상태
    var st = null, loading = false, loadAt = 0;
    var acc = {}, mineIds = {}, people = {}, extra = {};   // id → 계정
    var stVer = null, noVer = false, loadErr = '';
    async function load(force, bg) {           // bg: 저절로 하는 새로고침 (글 쓰는 중이면 화면을 다시 안 그림)
        if (!sess() || loading || (!force && Date.now() - loadAt < 20000)) return;
        loading = true;
        try {
            var v = null;                                   // 바뀐 게 없으면 큰 상태를 다시 안 받음 (서버 전송량 절약). 5분에 한 번은 그래도 새로
            if (!noVer) try { v = await rpc('zz_ver', {}); } catch (e) { v = null; if (e.status === 404) noVer = true; }   // SQL 을 아직 안 돌렸으면 예전처럼
            // 저절로 하는 새로고침: 바뀐 게 있어도 디엠 방이면 30초, 아니면 3분에 한 번만 큰 상태를 받음 (누가 뭘 하든 바뀌는 표시라 자주 받으면 전송량이 폭발)
            var gap = Date.now() - loadAt, dmv = view.p === 'dmt' || view.p === 'dmg';
            if (st && (bg || !force) && (v ? (v === stVer ? gap < 600000 : gap < (dmv ? 30000 : 180000)) : gap < 300000)) { loading = false; return; }
            st = await rpc('zz_state', {}) || {};
            stVer = v; loadAt = Date.now(); loadErr = ''; build();
            if (!myAccs().length) view = { p: 'setup' };
            if ((bg || !force) && writing()) pendR = true; else render();
            if (myAccs().length && !newsDone) { newsDone = true; if (kept('zu_news') !== NEWS[0].v) setTimeout(function () { if (!document.querySelector('.nwp, .stv') && $('#sheet').hidden) newsPop(); }, 1200); }
        } catch (e) { if (e.code !== 'login') { console.warn('zzunsta load', e.code || (e && e.name) || 'error'); loadErr = String(e.status || e.code || 'error'); if (!st) render(); } }
        loading = false;
    }
    function build() {
        acc = {}; mineIds = {}; people = {};
        (st.accounts || []).forEach(function (a) { a.mine = true; acc[a.id] = a; mineIds[a.id] = 1; });
        (st.people || []).forEach(function (p) { acc[p.id] = p; people[p.id] = p; });
        Object.keys(extra).forEach(function (id) { if (!acc[id]) acc[id] = extra[id]; });
        var c = kept('zu_cur'); if (!c || !mineIds[c]) { var m = myAccs(); keep('zu_cur', m.length ? m[0].id : null); }
    }
    function myAccs() {
        return (st && st.accounts || []).slice().sort(function (a, b) { return siteOrd(a) - siteOrd(b) || (isChar(a) ? 1 : 0) - (isChar(b) ? 1 : 0) || String(a.handle).localeCompare(b.handle); });
    }
    function cur() { return acc[kept('zu_cur')] || myAccs()[0] || null; }
    function tagOf(a) { return String(a.ckey || '').split('-')[0]; }
    function siteOrd(a) { return tagOf(a) === TAG ? 0 : 1; }
    function isChar(a) { var lk = String(a.ckey || '').replace(/^[^-]+-/, ''); return !/^me(_|$)/.test(lk); }
    function siteName(a) {
        var t = tagOf(a); if (SITE_NAMES[t]) return SITE_NAMES[t];
        try { if (a.site) { var u = new URL(a.site); return u.pathname.split('/').filter(Boolean)[0] || u.host; } } catch (e) {}
        return t;
    }
    function ownZu(a) { return a && a.mine && tagOf(a) === TAG; }
    // 팔로우 관계: t · cotalk 과 같게 셈 — 서버 팔로우 + 같은 사람 · 같은 사이트 계정끼리(나 ↔ 내 캐릭터) + 캐릭터는 팔로우해 준 사람을 바로 맞팔
    var folC = null, folSt = null;
    function fol() {
        if (!st) return [];
        if (folSt === st && folC) return folC;
        var out = [], seen = {}, add = function (a, b, s) { var k = a + '>' + b; if (a === b || seen[k]) return; seen[k] = 1; out.push({ follower: a, followee: b, status: s }); };
        (st.follows || []).forEach(function (f) { add(f.follower, f.followee, f.status); });
        folSt = st; folC = out; return out;
    }
    function mineId(x) { var a = acc[x]; return !!(a && a.mine); }
    function uniq(l, k) { var seen = {}; return l.filter(function (f) { if (seen[f[k]]) return false; seen[f[k]] = 1; return true; }); }
    function followers(id) { return uniq(fol().filter(function (f) { return f.status === 'ok' && f.followee === id; }), 'follower'); }
    function following(id) { return uniq(fol().filter(function (f) { return f.status === 'ok' && f.follower === id; }), 'followee'); }
    function fcount(id, i) {       // 팔로워(0) · 팔로잉(1) 수: 서버 숫자 (t · cotalk 과 똑같음). 옛 서버면 아는 만큼
        var c = st && st.fc && st.fc[id];
        return Array.isArray(c) ? +c[i] || 0 : (i ? following(id) : followers(id)).length;
    }
    var flCache = {};
    function relOf(id) {        // 나(내 계정 전부) → 그 계정: 하나라도 팔로우 중이면 팔로잉
        if (!cur()) return '';
        var l = fol().filter(function (x) { return mineId(x.follower) && x.followee === id; });
        return l.some(function (x) { return x.status === 'ok'; }) ? 'ok' : l.length ? l[0].status : '';
    }
    function canSeeOwner(a) { return a && (a.mine || a.see); }
    function mutual(a) { return a && (a.mine || (a.see && a.seesme)); }
    function postsOf(id) { return ((st && st.posts) || []).filter(function (p) { return p.account === id; }).sort(byAtDesc); }
    function rich(t) {             // @아이디 태그: 파란 글씨, 누르면 그 프로필
        var by = {}; Object.keys(acc).forEach(function (id) { var h = String(acc[id].handle || '').toLowerCase(); if (h && !by[h]) by[h] = id; });
        return esc(t).replace(/(^|[^\w.가-힣@])@([a-z0-9._가-힣]{1,30})/gi, function (m, pre, h) {
            var hh = h.replace(/\.+$/, ''), rest = h.slice(hh.length), id = by[hh.toLowerCase()];
            return pre + '<span class="at"' + (id ? ' data-prof="' + esc(id) + '"' : '') + '>@' + hh + '</span>' + rest;
        });
    }
    function byAtDesc(a, b) { return a.at < b.at ? 1 : -1; }
    function handle(id) { var a = acc[id]; return a ? a.handle : '알 수 없음'; }

    // ---------------------------------------------------------------- 사진
    // 사진은 한 번 받으면 이 기기(IndexedDB)에 두고 다시 안 받음 → 빨리 뜨고 서버 전송량도 줄어듦.
    // 화면 근처에 온 사진만 받고, 조금씩 나눠 동시에 받음 (큰 묶음 하나를 오래 기다리지 않게)
    var imgC = {}, imgQ = {}, imgT = 0, imgDB = null;
    function idbI() {
        if (!imgDB) imgDB = new Promise(function (ok) {
            try { var r = indexedDB.open('zu-img', 1); r.onupgradeneeded = function () { r.result.createObjectStore('i'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; }
            catch (e) { ok(null); }
        });
        return imgDB;
    }
    function iget(id) {
        return idbI().then(function (db) { return new Promise(function (ok) {
            if (!db) return ok(null);
            try { var q = db.transaction('i').objectStore('i').get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); }
        }); });
    }
    function iput(id, b) { idbI().then(function (db) { try { if (db) db.transaction('i', 'readwrite').objectStore('i').put(b, id); } catch (e) {} }); }
    function img(id) {
        if (!id) return Promise.resolve('');
        if (imgC[id]) return imgC[id];
        return imgC[id] = iget(id).then(function (b) {
            if (b instanceof Blob && b.size) return URL.createObjectURL(b);
            return new Promise(function (ok) {
                imgQ[id] = ok; clearTimeout(imgT);
                imgT = setTimeout(function () {
                    var q = imgQ; imgQ = {}; var ids = Object.keys(q);
                    for (var i = 0; i < ids.length; i += 6) (async function (part) {
                        var m = {};
                        try { m = await rpc('zz_img', { ids: part }) || {}; } catch (e) {}
                        part.forEach(function (x) {
                            if (!m[x]) { delete imgC[x]; return q[x](''); }
                            var bs = atob(m[x]), u8 = new Uint8Array(bs.length); for (var k = 0; k < bs.length; k++) u8[k] = bs.charCodeAt(k);
                            var bl = new Blob([u8], { type: u8[0] === 0x89 && u8[1] === 0x50 ? 'image/png' : 'image/jpeg' });
                            iput(x, bl); q[x](URL.createObjectURL(bl));
                        });
                    })(ids.slice(i, i + 6));
                }, 40);
            });
        });
    }
    var imgIO = null;
    function paintOne(e) {
        var id = e.getAttribute('data-img'); if (!id) return; e.removeAttribute('data-img');
        img(id).then(function (u) { if (!u) return; if (e.tagName === 'IMG') e.src = u; else e.style.backgroundImage = 'url("' + u + '")'; e.classList.add('ok'); });
    }
    function paintImgs(root) {
        if (!imgIO && 'IntersectionObserver' in window) imgIO = new IntersectionObserver(function (es) {
            es.forEach(function (x) { if (x.isIntersecting) { imgIO.unobserve(x.target); paintOne(x.target); } });
        }, { rootMargin: '800px 400px' });
        $$('[data-img]', root).forEach(function (e) {
            var id = e.getAttribute('data-img');
            if (imgIO && !imgC[id]) imgIO.observe(e); else paintOne(e);       // 이미 받은 사진은 바로
        });
    }
    function av(a, cls) {
        a = a || {};
        return '<span class="av ' + (cls || '') + '"' + (a.photo ? ' data-img="' + esc(a.photo) + '"' : '') + '>' + (a.photo ? '' : '<i>' + esc(String(a.name || a.handle || '?').slice(0, 1).toUpperCase()) + '</i>') + '</span>';
    }
    function shrink(file, max, lim) {   // 사진 → JPEG base64 (긴 변 max, 크기 lim 바이트 아래로)
        return new Promise(function (ok, no) {
            var u = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                var s = Math.min(1, max / Math.max(im.width, im.height)), w = Math.round(im.width * s), h = Math.round(im.height * s);
                var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
                URL.revokeObjectURL(u);
                var q = .86, d = c.toDataURL('image/jpeg', q);
                while (d.length > (lim || 1400000) && q > .4) { q -= .12; d = c.toDataURL('image/jpeg', q); }
                ok(d.split(',')[1]);
            };
            im.onerror = function () { no(E('img')); }; im.src = u;
        });
    }
    function when(at) {
        var d = (Date.now() - new Date(at).getTime()) / 1000; if (isNaN(d)) return '';
        if (d < 60) return '방금'; if (d < 3600) return Math.floor(d / 60) + '분'; if (d < 86400) return Math.floor(d / 3600) + '시간';
        if (d < 86400 * 7) return Math.floor(d / 86400) + '일'; var x = new Date(at); return (x.getMonth() + 1) + '월 ' + x.getDate() + '일';
    }

    // ---------------------------------------------------------------- 화면
    var view = { p: 'home' }, stack = [];
    function go(v) { stack.push(view); view = v; render(); window.scrollTo(0, 0); }
    function goBack() { view = stack.pop() || { p: 'home' }; render(); }
    function tab(p) { stack = []; view = { p: p }; render(); window.scrollTo(0, 0); }
    function hb(name, attr, label) { return '<button type="button" class="hb" ' + attr + ' aria-label="' + esc(label || '') + '">' + ic(name) + '</button>'; }
    function top(title, left, right, cls) { $('#top').className = cls || ''; $('#top').innerHTML = '<div class="tl">' + (left || '') + '</div><b class="tt">' + title + '</b><div class="tr">' + (right || '') + '</div>'; }
    // 쓰던 글 지키기: 글을 쓰는 중이면 새로 그리지 않고, 그려야 할 때도 같은 화면이면 쓰던 걸 다시 넣어 줌
    var pendR = false;
    function fields() { return $$('#main input[id], #main textarea[id], #sheetBody input[id], #sheetBody textarea[id]').filter(function (e) { return e.type !== 'file' && e.type !== 'checkbox' && e.type !== 'radio' && e.type !== 'hidden'; }); }
    function writing() { return fields().some(function (e) { return e.value.trim() && e.value !== e.defaultValue; }); }
    document.addEventListener('focusout', function () { setTimeout(function () { if (pendR && !writing()) { pendR = false; render(); } }, 300); });
    function render() {
        var k = JSON.stringify(view), keepV = {}, ae = document.activeElement, fo = ae && ae.id && $('#main').contains(ae) ? ae.id : '';
        fields().forEach(function (e) { if (e.value !== e.defaultValue && $('#main').contains(e)) keepV[e.id] = e.value; });
        pendR = false; draw();
        if (k !== JSON.stringify(view)) return;
        Object.keys(keepV).forEach(function (id) { var e = document.getElementById(id); if (e && e.value === e.defaultValue && 'value' in e) e.value = keepV[id]; });
        if (fo && document.activeElement !== document.getElementById(fo)) { var f = document.getElementById(fo); if (f) try { f.focus({ preventScroll: true }); } catch (x) {} }
    }
    function draw() {
        var m = $('#main');
        document.body.dataset.view = view.p || '';           // 설정 · 가이드 화면은 페이퍼로지 글꼴
        if (!sess()) { $('#nav').hidden = true; return renderLogin(m); }
        if (!st) { $('#nav').hidden = true; top('<span class="logo">zzunsta</span>'); m.innerHTML = loadErr ? '<div class="empty"><b>서버가 지금 답을 못 하고 있어요</b><small>잠시 뒤 저절로 다시 해 봐요 (오류 ' + esc(loadErr) + ')</small><button type="button" class="pill" id="reTry" style="margin-top:12px">다시 해 보기</button></div>' : '<p class="empty">불러오는 중…</p>';
            var rt = $('#reTry'); if (rt) rt.onclick = function () { loadErr = ''; render(); }; else load(true); return; }
        if (view.p === 'setup' || !myAccs().length) { $('#nav').hidden = true; return renderSetup(m); }
        renderNav();
        var f = { home: renderHome, search: renderSearch, act: renderAct, prof: renderProf, post: renderPost, dm: renderDms, dmt: renderThread, dmg: renderGroup, edit: renderEdit, new: renderNew, fl: renderFollowList, set: renderSettings, char: renderChar, ai: renderAi, guide: renderGuide, news: renderNews, rep: renderReports, keys: renderKeys, world: renderWorld, wed: renderWorldEdit }[view.p] || renderHome;
        f(m); paintImgs(document);
        if ($('#psBox')) psWire($('#psBox').dataset.ck);
    }

    // ---- 친분도: 관계 글 한 줄 (@아이디 : 관계 · 친분 80%) ↔ 게이지
    var BOND_RX = /친분\s*(\d{1,3})\s*%/;
    function bondRows(txt) {
        return String(txt || '').split('\n').map(function (ln, i) {
            var m = ln.match(/^\s*@([A-Za-z0-9._]+)/); if (!m) return null;
            var p = ln.match(BOND_RX); return { i: i, h: m[1], p: p ? Math.min(100, +p[1]) : null };
        }).filter(Boolean);
    }
    function bondSet(txt, i, p) {
        var ls = String(txt).split('\n'), ln = ls[i] || '';
        ls[i] = BOND_RX.test(ln) ? ln.replace(BOND_RX, '친분 ' + p + '%') : ln.replace(/\s+$/, '') + ' · 친분 ' + p + '%';
        return ls.join('\n');
    }
    function bondWord(p) { return p == null ? '안 정함 (보통)' : p < 15 ? '거의 모름' : p < 35 ? '아는 사이' : p < 60 ? '친한 편' : p < 85 ? '친함' : '아주 가까움'; }
    var PRESET_M = [['gemini-4-hydrogen', '하이드로젠'], ['gemini-4-carbon', '카본'], ['gemini-4-neon', '네온'], ['gemini-4-argon', '아르곤'], ['gemini-3.8-flash', '3.8 플래시']];
    function mName(id) { for (var i = 0; i < PRESET_M.length; i++) if (PRESET_M[i][0] === id) return PRESET_M[i][1]; return id; }
    function numK(n) { return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(n); }
    // 모델 사용 내역 (최근 14일): [{day, model, n, tok}]
    function mhistHtml(h) {
        var head = '<p class="grp-h">모델 사용 내역</p>';
        if (!h.length) return head + '<div class="grp"><div class="row"><span class="rt"><small>아직 기록이 없어요. 캐릭터가 글이나 사진을 만들면 여기 쌓여요 (최근 14일).</small></span></div></div>';
        var tot = {}, days = {}, order = [];
        h.forEach(function (r) {
            var t = tot[r.model] || (tot[r.model] = { n: 0, tok: 0 }); t.n += r.n; t.tok += r.tok || 0;
            if (!days[r.day]) { days[r.day] = []; order.push(r.day); } days[r.day].push(r);
        });
        var sum = Object.keys(tot).sort(function (a, b) { return tot[b].n - tot[a].n; }).map(function (m) {
            var im = /image/.test(m);
            return '<div class="row"><span class="rt"><b>' + esc(mName(m)) + '</b><small>' + (im ? '사진 모델' : esc(m)) + '</small></span><small>' + (im ? tot[m].n + '장' : tot[m].n + '번 · ' + numK(tot[m].tok) + ' 토큰') + '</small></div>';
        }).join('');
        order.sort().reverse();
        var per = order.map(function (d) {
            return '<div class="row mday"><span class="rt"><b>' + esc(d.slice(5).replace('-', '.')) + '</b><small>' + days[d].map(function (r) { return esc(mName(r.model)) + ' ' + r.n + (/image/.test(r.model) ? '장' : '번'); }).join(' · ') + '</small></span></div>';
        }).join('');
        return head + '<div class="grp">' + sum + '</div><p class="desc">최근 14일 합계예요. 토큰은 구글이 알려 준 양이고, 사진은 장 수로 세요.</p>' +
            '<details class="mdet"><summary>날짜별로 보기</summary><div class="grp">' + per + '</div></details>';
    }
    function mountBonds(box, ta) {
        if (!box || !ta || box.dataset.on) return; box.dataset.on = '1';
        var busy = false, last = null;
        var draw = function () {
            if (ta.value === last) return; last = ta.value;
            var rs = bondRows(ta.value);
            box.innerHTML = rs.length ? '<p class="bond-h">친분도 <small>높을수록 마음 · 댓글을 자주, 더 친하게 해요. 0% 면 아는 척 안 해요</small></p>' + rs.map(function (r) {
                var v = r.p == null ? 50 : r.p;
                return '<div class="bond' + (r.p == null ? ' unset' : '') + '"><span class="bond-n">@' + esc(r.h) + '</span>' +
                    '<input type="range" min="0" max="100" step="5" value="' + v + '" data-bi="' + r.i + '" style="--p:' + v + '%" aria-label="@' + esc(r.h) + ' 친분도">' +
                    '<b class="bond-v">' + (r.p == null ? '–' : r.p + '%') + '</b><small class="bond-w">' + bondWord(r.p) + '</small></div>';
            }).join('') : '<p class="bond-h"><small>@아이디로 시작하는 줄을 쓰면 여기에 친분도 게이지가 생겨요</small></p>';
            Array.prototype.forEach.call(box.querySelectorAll('[data-bi]'), function (s) {
                s.oninput = function () {
                    var p = +s.value, row = s.closest('.bond'); s.style.setProperty('--p', p + '%');
                    row.classList.remove('unset'); row.querySelector('.bond-v').textContent = p + '%'; row.querySelector('.bond-w').textContent = bondWord(p);
                    busy = true; ta.value = bondSet(ta.value, +s.dataset.bi, p); last = ta.value;
                    ta.dispatchEvent(new Event('input', { bubbles: true })); busy = false;
                };
            });
        };
        ta.addEventListener('input', function () { if (!busy) draw(); });
        draw(); setTimeout(draw, 0);
    }
    // ---- 세계관 프로필 공유 (내 계정 · 캐릭터 소개를 같은 세계관 쓰는 사람들과)
    function psHTML(ck) {
        return '<p class="grp-h">세계관에 소개 공유</p><div class="grp" id="psBox" data-ck="' + esc(ck) + '"><p class="empty">불러오는 중…</p></div>' +
            '<p class="sub-note">켜면 같은 공용 세계관을 쓰는 사람들과 그 캐릭터들이 이 소개를 봐요. 캐릭터들은 디엠 · 댓글에서 이 나이 · 호칭대로 대해요. 끄면 아무도 못 봐요.</p>';
    }
    async function psWire(ck) {
        var box = $('#psBox'); if (!box || box.dataset.on) return; box.dataset.on = '1';
        var d; try { d = await rpc('zz_prof_get', { ck: ck }); } catch (e) {
            box = $('#psBox'); if (!box) return; delete box.dataset.on;
            box.innerHTML = '<p class="empty">' + (e.status === 404 ? '서버에 이 기능이 아직 없어요. SQL 복사 페이지를 새로고침해서 새로 복사한 뒤 다시 Run 해 주세요 (Run 하고 1분쯤 뒤에 생겨요)' : '못 불러왔어요 (' + esc(String(e.status || e.code || '')) + '). 잠시 뒤 다시 열어 주세요') + '</p>';
            return;
        }
        var wl = []; try { wl = ((await rpc('zz_worlds', {})) || {}).list || []; } catch (e) {}
        box = $('#psBox'); if (!box || box.dataset.ck !== ck) return; d = d || {};
        var wn = (wl.filter(function (w) { return String(w.id) === String(d.world); })[0] || {}).name || '';
        var stat = function () {
            var on = $('#psS') && $('#psS').checked, el = $('#psStat'); if (!el) return;
            el.className = 'ps-stat' + (on && !d.world ? ' warn' : on ? ' on' : '');
            el.textContent = !d.world ? (on ? '공유를 켰지만 이 계정이 고른 공용 세계관이 없어서 아무도 못 봐요. 위에서 세계관을 고르고 저장해 주세요' : '이 계정이 고른 공용 세계관이 없어요. 세계관을 고르고 저장해야 공유돼요')
                : on ? '\u2018' + (wn || '세계관') + '\u2019 사람들에게 공유 중' : '\u2018' + (wn || '세계관') + '\u2019 에 공유 안 함 (나만 봐요)';
        };
        box.innerHTML = '<label class="row"><span class="rt"><b>소개 공유하기</b><small id="psStat"></small></span><input type="checkbox" class="sw" id="psS"' + (d.share ? ' checked' : '') + '></label>' +
            '<div class="pf-2"><label class="fld"><span>이름</span><input id="psN" maxlength="40" value="' + esc(d.name || '') + '" placeholder="세계관 안에서의 이름"></label><label class="fld"><span>나이</span><input id="psA" maxlength="20" value="' + esc(d.age || '') + '" placeholder="예: 24"></label></div>' +
            '<label class="fld"><span>소속</span><select id="psO">' + ['<option value="">없음</option>'].concat((d.orgs || []).concat(d.org && (d.orgs || []).indexOf(d.org) < 0 ? [d.org] : []).map(function (o) { return '<option' + (o === d.org ? ' selected' : '') + '>' + esc(o) + '</option>'; })).join('') + '</select></label>' +
            ((d.orgs || []).length ? '' : '<p class="sub-note">' + (d.world ? '이 세계관에는 아직 소속이 없어요. 관리자가 만들면 고를 수 있어요' : '세계관을 고르면 그 세계관의 소속을 고를 수 있어요') + '</p>') +
            '<label class="fld"><span>소개</span><textarea id="psP" rows="4" maxlength="8000" placeholder="직업 · 성격 · 말투 · 이 세계에서의 위치 (다른 사람에게 보여요)">' + esc(d.prof || '') + '</textarea></label>' +
            '<label class="fld"><span>호칭 (남을 부르는 말)</span><textarea id="psC" rows="2" maxlength="800" placeholder="한 줄에 하나씩&#10;@아이디 : 오빠">' + esc(d.calls || '') + '</textarea></label>' +
            '<div class="ps-act">' + (d.world ? '<button type="button" class="pill sm" id="psL">이 세계관 사람들</button>' : '') + '<button type="button" class="pill sm pri" id="psGo">소개 저장</button></div>';
        atMention($('#psC'));
        var save = async function (quiet) {
            try {
                await rpc('zz_prof_save', { ck: ck, sh: $('#psS').checked, nm: $('#psN').value.trim(), ag: $('#psA').value.trim(), pr: $('#psP').value.trim(), cl: $('#psC').value.trim() });
                fields().forEach(function (e) { if (/^ps/.test(e.id)) e.defaultValue = e.value; });
                if (!quiet) toast(!$('#psS').checked ? '저장했어요 (공유 안 함)' : d.world ? '\u2018' + (wn || '세계관') + '\u2019 에 소개를 공유했어요' : '저장했어요. 세계관을 골라야 보여요', 2400);
            } catch (e) { toast('저장을 못 했어요. 서버 규칙(SQL)을 다시 실행해 주세요', 2800); }
        };
        $('#psGo').onclick = function () { save(); };
        $('#psO').onchange = async function () {
            var v = this.value;
            try { await rpc('zz_prof_org', { ck: ck, og: v }); d.org = v; toast(v ? '소속: ' + v : '소속을 뺐어요'); }
            catch (e) { this.value = d.org || ''; toast(e.status === 404 ? '서버에 소속 기능이 아직 없어요. SQL 을 새로 복사해 다시 Run 해 주세요' : '소속을 못 바꿨어요', 3000); }
        };
        $('#psS').onchange = function () { stat(); save(); };
        stat();
        var wsel = $('#chW') || $('#eW');
        if (wsel) wsel.addEventListener('change', function () { var el = $('#psStat'); if (el && String(wsel.value || '') !== String(d.world || '')) { el.className = 'ps-stat warn'; el.textContent = '세계관을 바꿨어요. 저장(완료)을 눌러야 새 세계관에 공유돼요'; } });
        var l = $('#psL'); if (l) l.onclick = async function () {
            try {
                var r = await rpc('zz_world_people', { wid: d.world }) || {}, pp = r.people || [];
                sheet((r.name || '세계관') + ' 사람들', pp.length ? pp.map(function (x) {
                    return '<div class="ps-p"><b>@' + esc(x.h) + '</b>' + (x.name || x.age || x.org ? '<small>' + esc([x.name, x.age ? x.age + '살' : '', x.org].filter(Boolean).join(' · ')) + '</small>' : '') +
                        (x.prof ? '<p>' + esc(x.prof) + '</p>' : '') + (x.calls ? '<p class="ps-c">호칭: ' + esc(String(x.calls).replace(/\n/g, ' / ')) + '</p>' : '') + '</div>';
                }).join('') : '<p class="empty">아직 공유한 소개가 없어요</p>');
            } catch (e) { toast('못 불러왔어요', 2000); }
        };
    }
    function renderNav() {
        var n = $('#nav'), c = cur(); n.hidden = false;
        var b = function (p, icn, lab, x) { return '<button type="button" data-tab="' + p + '" class="' + (view.p === p || (p === 'prof' && view.p === 'prof' && view.id === (c && c.id)) ? 'on' : '') + '" aria-label="' + lab + '">' + (x || ic(icn)) + '</button>'; };
        n.innerHTML = b('home', 'home', '홈') + b('search', 'search', '검색') + b('new', 'plus', '새 게시물') + b('act', 'heart', '활동', ic('heart') + (actNew() ? '<i class="dot"></i>' : '')) + b('prof', 'user', '프로필', av(c, 'nav-av'));
    }

    // ---- 로그인 (카드 하나: 위 그라데이션 글씨 · 돌아가는 고리 · 바뀌는 문구 · 알약 버튼 둘)
    var qT = 0, APP = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
    var mail = (function () { try { var x = JSON.parse(LS('zu_mailp') || 'null'); return x && Date.now() - x.t < 3600e3 ? x.m : ''; } catch (e) { return ''; } })();
    function mailSet(v) { mail = v; try { LS('zu_mailp', v ? JSON.stringify({ m: v, t: Date.now() }) : null); } catch (e) {} }
    function renderLogin(m) {
        top('');
        m.innerHTML = '<div class="login"><h1 class="lg-title"><span class="gtx">zzunsta</span></h1>' +
            '<div class="card lg-card"><div class="lg-head"><span class="gtx">쭌친들이 모이는 곳. 쭌친의 숲...</span><i class="spin"></i></div><div id="lgIn"></div></div>' +
            '<p class="lg-foot">로그인하면 바로 시작해요' + (LS('zu_why') ? '<br><small>지난번 로그인이 풀린 이유: ' + esc(LS('zu_why')) + '</small>' : '') + '</p></div>';
        lgDraw();
    }
    function lgDraw() {
        var b = $('#lgIn'); if (!b) return;
        clearInterval(qT);
        if (mail === null || mail) return mailBox();
        b.innerHTML = '<div class="lg-body"><div class="lg-tile"></div><div class="lg-q"><span class="on">LET\'s ZZUN</span><span>야르르 야르르 비켜가세요</span><span>쭌스타가 나갑니다 길을비켜라</span></div></div>' +
            '<div class="lg-btns"><button type="button" class="pill" id="lgMail">이메일</button><button type="button" class="pill pri" data-in="kakao">카카오로 시작</button></div>' +
            '<button type="button" class="lg-more" data-in="github">GitHub로 계속하기</button>' +
            (APP ? '<p class="lg-tip c">홈 화면 앱에서는 <b>이메일</b>로 로그인해 주세요. 카카오 · GitHub 는 사파리로 넘어가서 이 앱은 로그인이 안 될 수 있어요.</p>' : '');
        $$('[data-in]', b).forEach(function (x) { x.onclick = function () { login(x.dataset.in); }; });
        $('#lgMail').onclick = function () { mail = null; lgDraw(); };
    }
    function mailBox() {
        var b = $('#lgIn'); if (!b) return;
        if (!mail) {
            b.innerHTML = '<div class="lg-mail"><p>로그인 링크를 메일로 보내 드려요</p><input class="in" id="em" type="email" autocomplete="email" autocapitalize="off" placeholder="이메일 주소">' +
                '<div class="lg-btns"><button type="button" class="pill" id="emBack">뒤로</button><button type="button" class="pill pri" id="emGo">보내기</button></div></div>';
            $('#em').focus();
            $('#emBack').onclick = function () { mailSet(''); lgDraw(); };
            $('#emGo').onclick = async function () {
                var v = $('#em').value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return toast('이메일 주소를 확인해 주세요');
                this.disabled = true;
                try { await auth('otp?redirect_to=' + encodeURIComponent(back()), { email: v, create_user: true }); mailSet(v); mailBox(); }
                catch (e) { this.disabled = false; toast(e.code === 'many' ? '메일을 너무 자주 보냈어요. 조금 뒤에 다시 해 주세요' : '메일을 못 보냈어요', 2400); }
            };
            return;
        }
        b.innerHTML = '<div class="lg-mail"><p><b>' + esc(mail) + '</b> 로 보냈어요. 스팸함도 봐 주세요.</p>' +
            (APP ? '<p class="lg-tip"><b>홈 화면 앱에서는</b> 메일의 링크를 그냥 누르면 사파리에서 열려서 이 앱은 로그인이 안 돼요.<br>메일에서 링크(버튼)를 <b>꾹 눌러 → 링크 복사</b> 한 다음, 여기로 돌아와서 <b>붙여넣기</b>를 눌러 주세요.</p>'
                 : '<p class="lg-tip">메일의 링크를 이 브라우저에서 누르거나, 링크를 꾹 눌러 복사해서 붙여 넣어 주세요.</p>') +
            '<input class="in" id="code" autocapitalize="off" spellcheck="false" placeholder="링크 붙여넣기 또는 숫자 코드">' +
            '<div class="lg-btns"><button type="button" class="pill" id="emRe">다시 보내기</button>' + (navigator.clipboard && navigator.clipboard.readText ? '<button type="button" class="pill" id="codePaste">붙여넣기</button>' : '') + '<button type="button" class="pill pri" id="codeGo">확인</button></div></div>';
        if ($('#codePaste')) $('#codePaste').onclick = async function () {
            try { var t = await navigator.clipboard.readText(); if (!t) return toast('복사한 게 없어요'); $('#code').value = t.trim(); $('#codeGo').click(); }
            catch (e) { toast('칸을 꾹 눌러서 붙여 넣어 주세요', 2400); }
        };
        $('#codeGo').onclick = async function () {
            var raw = $('#code').value.trim(), body = null, lk = /[?&#]token=([^&#\s]+)/.exec(raw);
            if (lk) { var ty = (/[?&#]type=([a-z_]+)/.exec(raw) || [])[1] || 'magiclink'; body = { type: ty === 'signup' ? 'signup' : 'magiclink', token_hash: decodeURIComponent(lk[1]) }; }
            else { var c = raw.replace(/\D/g, ''); if (c.length >= 6 && c.length <= 10) body = { type: 'email', email: mail, token: c }; }
            if (!body) return toast('메일의 로그인 링크를 붙여 넣어 주세요');
            this.disabled = true;
            try { var j = await auth('verify', body); if (!j || !j.access_token) throw E('auth'); setTok(j); mailSet(''); boot(); }
            catch (e) { this.disabled = false; toast('링크가 맞지 않거나 시간이 지났어요', 2400); }
        };
        $('#emRe').onclick = function () { mailSet(''); mail = null; mailBox(); };
    }

    // ---- 처음: 프로필 만들기 (같은 서버에 내 계정이 하나도 없을 때)
    function renderSetup(m) {
        top('<span class="logo">zzunsta</span>', '', hb('out', 'data-logout="1"', '로그아웃'));
        m.innerHTML = '<div class="login"><div class="card lg-card"><div class="lg-head"><span class="gtx">프로필 만들기</span><i class="spin"></i></div>' +
            '<input class="in" id="suH" autocapitalize="off" spellcheck="false" maxlength="30" placeholder="사용자 이름 (영어 소문자 · 숫자 · 한글 · . _)">' +
            '<input class="in" id="suN" maxlength="40" placeholder="이름">' +
            '<div class="lg-btns"><button type="button" class="pill pri" id="suGo">시작하기</button></div></div>' +
            '<p class="lg-foot">캐릭터 계정은 나중에 설정에서 하나 만들 수 있어요</p></div>';
        $('#suGo').onclick = async function () {
            var h = $('#suH').value.trim().replace(/^@/, '').toLowerCase();
            if (!/^[a-z0-9._가-힣]{1,30}$/.test(h)) return toast('사용자 이름은 영어 소문자 · 숫자 · 한글 · . _ 만 돼요', 2400);
            this.disabled = true;
            try { await act([{ t: 'acc', ckey: TAG + '-me', handle: h, name: $('#suN').value.trim().slice(0, 40), site: back() }]); view = { p: 'home' }; await load(true); }
            catch (e) { this.disabled = false; toast(e.code === 'taken' ? '@' + h + ' 는 이미 다른 사람이 쓰고 있어요' : '못 만들었어요. 잠시 뒤 다시 해 주세요', 2400); }
        };
        bindCommon();
    }

    // ---- 홈 피드
    function renderHome(m) {
        top('<span class="logo">zzunsta</span>', '', '<button type="button" class="hb" data-go="dm" aria-label="디엠">' + ic('send') + (dmUnread() ? '<i class="dot"></i>' : '') + '</button>');
        var ps = ((st.posts) || []).slice().sort(byAtDesc);
        m.innerHTML = storyBar() +
            (ps.length ? ps.map(postHTML).join('') : '<div class="empty"><span class="em-ic">' + ic('cam') + '</span><b>아직 게시물이 없어요</b><small>아래 ＋로 첫 게시물을 올리거나, 검색에서 친구를 찾아 팔로우해 보세요</small></div>');
        bindCommon(); bindPosts(m); bindStories(m);
    }
    // ---- 스토리 (24시간 뒤 사라짐)
    var SBG = ['#ff2d6f', '#7a4dff', '#ff7a2f', '#14a37f', '#1f7aec', '#0c1014', '#f5c518'];
    function storyGroups() {               // 계정별로 묶음: 내 계정 먼저, 그다음 안 본 게 있는 계정, 그다음 최근 순
        var g = {}, order = [];
        var day = Date.now() - 864e5;          // 스토리 줄은 24시간 안 것만 (하이라이트로 남긴 옛 스토리는 프로필에서)
        (st.stories || []).filter(function (s) { return new Date(s.at).getTime() > day; }).forEach(function (s) { if (!g[s.account]) { g[s.account] = []; order.push(s.account); } g[s.account].push(s); });
        var c = cur();
        return order.map(function (id) { var l = g[id]; return { id: id, list: l, mine: !!mineIds[id], unseen: l.some(function (s) { return !s.mine && !s.seen; }), at: l[l.length - 1].at }; })
            .sort(function (a, b) { return (b.id === (c && c.id)) - (a.id === (c && c.id)) || b.mine - a.mine || b.unseen - a.unseen || String(b.at).localeCompare(String(a.at)); });
    }
    function hlBar(id) {
        var hs = hlGroups(id); if (!hs.length) return '';
        return '<div class="hls">' + hs.map(function (h, i) {
            var c = h.list[0], cov = c.photo ? '<span class="hl-c" data-img="' + esc(c.photo) + '"></span>' : '<span class="hl-c" style="background:' + esc(c.meta ? sbg(c.meta.bg) : /^#[0-9a-f]{3,8}$/i.test(c.bg || '') ? c.bg : SBG[0]) + '"></span>';
            return '<button type="button" class="hl" data-hl="' + i + '"><span class="hl-r">' + cov + '</span><span>' + esc(h.hl) + '</span></button>';
        }).join('') + '</div>';
    }
    function storyBar() {
        var gs = storyGroups(), c = cur(), mineG = gs.filter(function (x) { return c && x.id === c.id; })[0];
        var me = c ? '<button type="button" class="story" data-story="' + (mineG ? esc(c.id) : '+') + '"><span class="' + (mineG ? 'ring' : 'ring none') + '">' + av(c, 'st-av') + '</span>' +
            '<i class="st-add"' + (mineG ? ' data-snew="1" role="button" aria-label="스토리 더 올리기"' : '') + '>' + ic('plus') + '</i><span>내 스토리</span></button>' : '';
        return '<div class="stories">' + me + gs.filter(function (x) { return !(c && x.id === c.id); }).map(function (x) {
            var a = acc[x.id] || {};
            return '<button type="button" class="story" data-story="' + esc(x.id) + '"><span class="ring' + (x.unseen ? '' : ' seen') + '">' + av(a, 'st-av') + '</span><span>' + esc(a.handle || '') + '</span></button>';
        }).join('') + '</div>';
    }
    function bindStories(m) {
        $$('[data-story]', m).forEach(function (b) {
            b.onclick = function (e) { if (b.dataset.story === '+' || (e.target.closest && e.target.closest('[data-snew]'))) storyNew(); else storyOpen(b.dataset.story); };
        });
    }
    var stv = null;                        // 보는 중인 스토리 { gs, gi, si, t, el }
    function hlGroups(accId) {             // 하이라이트: 계정의 스토리를 제목별로
        var g = {}, order = [];
        ((st && st.stories) || []).filter(function (s) { return s.account === accId && s.hl; }).forEach(function (s) { if (!g[s.hl]) { g[s.hl] = []; order.push(s.hl); } g[s.hl].push(s); });
        return order.map(function (t) { return { id: accId, hl: t, list: g[t], mine: !!mineIds[accId] }; });
    }
    function storyOpen(accId, gs0, gi0) {
        if (gs0) { var el0 = document.createElement('div'); el0.className = 'stv'; document.body.appendChild(el0); stv = { gs: gs0, gi: gi0 || 0, si: 0, el: el0, t: null }; document.body.classList.add('stv-on'); return storyShow(); }
        var gs = storyGroups(), gi = gs.map(function (x) { return x.id; }).indexOf(accId); if (gi < 0) return;
        var g = gs[gi], si = 0; if (!g.mine) { for (var i = 0; i < g.list.length; i++) if (!g.list[i].seen) { si = i; break; } }
        var el = document.createElement('div'); el.className = 'stv'; document.body.appendChild(el);
        stv = { gs: gs, gi: gi, si: si, el: el, t: null, pause: false };
        document.body.classList.add('stv-on'); storyShow();
    }
    function storyClose() {
        if (!stv) return; clearTimeout(stv.t); stv.el.remove(); stv = null; document.body.classList.remove('stv-on');
        if (view.p === 'home' || view.p === 'prof') render();
    }
    function storyStep(d) {
        if (!stv) return; var g = stv.gs[stv.gi]; stv.si += d;
        if (stv.si >= g.list.length) { stv.gi++; stv.si = 0; } else if (stv.si < 0) { stv.gi--; stv.si = stv.gi >= 0 ? stv.gs[stv.gi].list.length - 1 : 0; }
        if (stv.gi < 0 || stv.gi >= stv.gs.length) return storyClose();
        storyShow();
    }
    function storyShow() {
        var g = stv.gs[stv.gi], s = g.list[stv.si], a = acc[g.id] || {}, el = stv.el;
        clearTimeout(stv.t);
        var bars = g.list.map(function (x, i) { return '<i class="' + (i < stv.si ? 'done' : i === stv.si ? 'now' : '') + '"><b></b></i>'; }).join('');
        var body = s.meta && typeof s.meta === 'object' ? styHTML(s.meta, function (i) { var id = (s.imgs || [])[i]; return id ? 'data-img="' + esc(id) + '"' : ''; }, false, a) : s.photo ? '<img data-img="' + esc(s.photo) + '" alt="">' + (s.text ? '<p class="stv-cap">' + esc(s.text) + '</p>' : '')
            : '<div class="stv-txt" style="background:' + esc(/^#[0-9a-f]{3,8}$/i.test(s.bg || '') ? s.bg : SBG[0]) + '"><p>' + esc(s.text) + '</p></div>';
        var vw = s.mine ? (s.views || []).filter(function (v) { return !mineIds[v.account]; }) : [];
        el.innerHTML = '<div class="stv-card"><div class="stv-bars">' + bars + '</div>' +
            '<header><button type="button" class="stv-who" data-sprof="' + esc(g.id) + '">' + av(a, 'sm') + '<b>' + esc(a.handle || '') + '</b><small>' + when(s.at) + '</small></button>' +
            (s.mine ? '<button type="button" class="ic" data-sdel="1" aria-label="지우기">' + ic('trash') + '</button>' : '') +
            (s.mine && !g.hl ? '<button type="button" class="ic" data-snew2="1" aria-label="스토리 더 올리기">' + ic('add') + '</button>' : '') +
            (s.mine ? '<button type="button" class="ic" data-shl="1" aria-label="하이라이트">' + ic(s.hl ? 'star' : 'starp') + '</button>' : '') +
            '<button type="button" class="ic" data-sx="1" aria-label="닫기">' + ic('x') + '</button></header>' +
            '<div class="stv-body">' + body + '<button type="button" class="stv-l" aria-label="이전"></button><button type="button" class="stv-r" aria-label="다음"></button></div>' +
            (s.mine ? '<button type="button" class="stv-views" data-sviews="1">' + ic('users') + '<span>' + (vw.length ? vw.length + '명이 봤어요' : '아직 본 사람이 없어요') + '</span></button>' : '') + '</div>';
        if (s.meta) layCells(el.querySelector('.sty'), s.meta);
        paintImgs(el);
        var bar = el.querySelector('.stv-bars .now b'); if (bar) { bar.style.animationDuration = '5s'; }
        stv.t = setTimeout(function () { storyStep(1); }, 5000);
        el.querySelector('.stv-l').onclick = function () { storyStep(-1); };
        el.querySelector('.stv-r').onclick = function () { storyStep(1); };
        el.querySelector('[data-sx]').onclick = storyClose;
        el.querySelector('[data-sprof]').onclick = function () { var id = g.id; storyClose(); go({ p: 'prof', id: id }); };
        el.onclick = function (e) { if (e.target === el) storyClose(); };
        var hold = function (on) { if (!stv) return; var b = el.querySelector('.stv-bars .now b'); if (on) { clearTimeout(stv.t); if (b) b.style.animationPlayState = 'paused'; } else { if (b) b.style.animationPlayState = 'running'; stv.t = setTimeout(function () { storyStep(1); }, 2500); } };
        var d = el.querySelector('[data-sdel]'); if (d) d.onclick = async function () {
            hold(true); if (!(await ask('이 스토리를 지울까요?'))) return hold(false);
            try { await act([{ t: 'del_story', lid: s.lid || s.id }]); st.stories = (st.stories || []).filter(function (x) { return x.id !== s.id; }); g.list.splice(stv.si, 1); toast('지웠어요');
                if (!g.list.length) return storyClose(); if (stv.si >= g.list.length) stv.si = g.list.length - 1; storyShow(); }
            catch (e) { toast('못 지웠어요'); hold(false); }
        };
        var sn2 = el.querySelector('[data-snew2]'); if (sn2) sn2.onclick = function () { storyClose(); storyNew(); };
        var hb2 = el.querySelector('[data-shl]'); if (hb2) hb2.onclick = function () {        // 하이라이트에 넣기 · 빼기 (넣으면 24시간 지나도 프로필에 남음)
            hold(true);
            var have = []; ((st && st.stories) || []).forEach(function (x) { if (x.account === g.id && x.hl && have.indexOf(x.hl) < 0) have.push(x.hl); });
            var box = document.createElement('div'); box.className = 'stv-q';
            box.innerHTML = '<div class="stv-q-card"><b>하이라이트</b><small class="se-note" style="color:var(--sub);margin:0">하이라이트에 넣으면 24시간이 지나도 프로필에 남아요</small>' +
                (have.length ? '<div class="se-chips hl-chips">' + have.map(function (t) { return '<button type="button" data-hlt="' + esc(t) + '"' + (t === s.hl ? ' class="on"' : '') + '>' + esc(t) + '</button>'; }).join('') + '</div>' : '') +
                '<input type="text" maxlength="30" placeholder="새 하이라이트 이름" value="' + esc(s.hl && have.indexOf(s.hl) < 0 ? s.hl : '') + '">' +
                '<div class="se-row">' + (s.hl ? '<button type="button" class="pill sm" data-hloff>빼기</button>' : '') + '<span style="flex:1"></span><button type="button" class="pill sm" data-qx>닫기</button><button type="button" class="pill sm pri" data-hlgo>넣기</button></div></div>';
            el.appendChild(box);
            var inp = box.querySelector('input'), bye = function () { box.remove(); hold(false); };
            var save = async function (t) {
                try { await act([{ t: 'story_hl', lid: s.lid || s.id, hl: t }]); s.hl = t; toast(t ? '"' + t + '" 하이라이트에 넣었어요' : '하이라이트에서 뺐어요'); box.remove(); storyShow(); load(true); }
                catch (e) { toast('못 했어요. 서버 규칙(sql.html)을 다시 돌렸는지 확인해 주세요', 2600); }
            };
            $$('[data-hlt]', box).forEach(function (b) { b.onclick = function () { save(b.dataset.hlt); }; });
            box.querySelector('[data-hlgo]').onclick = function () { var t = inp.value.trim(); if (!t) return toast('이름을 써 주세요'); save(t); };
            var off = box.querySelector('[data-hloff]'); if (off) off.onclick = function () { save(''); };
            box.querySelector('[data-qx]').onclick = bye; box.onclick = function (e2) { if (e2.target === box) bye(); };
        };
        var v = el.querySelector('[data-sviews]'); if (v) v.onclick = function () {
            hold(true);
            var box = document.createElement('div'); box.className = 'stv-vl';
            box.innerHTML = '<div class="stv-vl-card"><header><b>본 사람</b><button type="button" class="ic" aria-label="닫기">' + ic('x') + '</button></header>' +
                (vw.length ? vw.map(function (x) { var p = acc[x.account] || { handle: '알 수 없음' }; return '<div class="li">' + av(p, 'md') + '<span class="rt"><b>' + esc(p.handle) + '</b><small>' + when(x.at) + '</small></span></div>'; }).join('') : '<p class="empty">아직 없어요</p>') + '</div>';
            el.appendChild(box);
            box.onclick = function (e) { if (e.target === box || e.target.closest('button')) { box.remove(); hold(false); } };
        };
        $$('.sty-k.tap', el).forEach(function (n) {       // 누를 수 있는 스티커: 멘션 → 프로필, 링크 → 열기, 질문 → 디엠으로 답
            n.onclick = function (ev) {
                ev.stopPropagation();
                var k = (s.meta.stickers || []).filter(function (x) { return x.id === n.dataset.kid; })[0]; if (!k) return;
                if (k.type === 'mention') {
                    var hd = String(k.text || '').replace(/^@/, '').toLowerCase(), to = Object.keys(acc).filter(function (id) { return String(acc[id].handle || '').toLowerCase() === hd; })[0];
                    if (!to) return toast('@' + hd + ' 계정을 못 찾았어요');
                    storyClose(); go({ p: 'prof', id: to });
                } else if (k.type === 'link') {
                    var u = String(k.url || '').trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
                    if (!/^https?:\/\/[^\s]+$/i.test(u)) return toast('링크 주소가 없어요');
                    hold(true); window.open(u, '_blank', 'noopener');
                } else if (k.type === 'question') {
                    if (s.mine) return toast('내 질문 스티커예요');
                    var me = cur(); if (!me) return;
                    hold(true);
                    var box = document.createElement('div'); box.className = 'stv-q';
                    box.innerHTML = '<div class="stv-q-card"><b>' + esc(k.title || '') + '</b><textarea maxlength="500" placeholder="' + esc(k.hint || '답변 입력...') + '"></textarea>' +
                        '<div class="se-row"><button type="button" class="pill sm" data-qx>닫기</button><button type="button" class="pill sm pri" data-qgo>보내기</button></div><small class="se-note" style="color:var(--sub)">@' + esc(a.handle || '') + '님에게 디엠으로 가요</small></div>';
                    el.appendChild(box); var ta = box.querySelector('textarea'); ta.focus();
                    var bye = function () { box.remove(); hold(false); };
                    box.querySelector('[data-qx]').onclick = bye;
                    box.onclick = function (e2) { if (e2.target === box) bye(); };
                    box.querySelector('[data-qgo]').onclick = async function () {
                        var v = ta.value.trim(); if (!v) return toast('답을 써 주세요');
                        this.disabled = true;
                        try { await act([{ t: 'dm', ckey: me.ckey, to: g.id, text: '[스토리 질문] ' + String(k.title || '').slice(0, 100) + '\n' + v, lid: uid() }]); toast('답을 보냈어요'); bye(); load(true); }
                        catch (e3) { this.disabled = false; toast('못 보냈어요'); }
                    };
                }
            };
        });
        if (!s.mine && !s.seen) {             // 본 걸로 표시 (지금 계정으로)
            var c = cur(); s.seen = true;
            if (c) act([{ t: 'story_view', ckey: c.ckey, id: s.id }]).catch(function () {});
        }
    }
    // ---- 스토리 꾸미기 (분할 레이아웃 · 칸 사진 위치/확대 · 배경 · 스티커). 사진은 따로 올리고 meta 에는 사진 번호만 둠
    var SLAY = { '1': { n: 1, c: '1fr', r: '1fr' }, '2v': { n: 2, c: '1fr', r: '1fr 1fr' }, '2h': { n: 2, c: '1fr 1fr', r: '1fr' },
        '3v': { n: 3, c: '1fr', r: '1fr 1fr 1fr' }, '4': { n: 4, c: '1fr 1fr', r: '1fr 1fr' }, '6': { n: 6, c: '1fr 1fr', r: '1fr 1fr 1fr' } };
    var SBGS = ['linear-gradient(160deg,#833ab4,#fd1d1d 55%,#fcb045)', 'linear-gradient(160deg,#4f5bd5,#962fbf 50%,#d62976)', 'linear-gradient(160deg,#fbe9d7,#f6d5f7)',
        'linear-gradient(160deg,#a1c4fd,#c2e9fb)', 'linear-gradient(160deg,#0f2027,#2c5364)', 'linear-gradient(160deg,#ffe259,#ffa751)', '#000000', '#ffffff', '#f2e8dc'];
    var SCOL = ['#ffffff', '#000000', '#3897f0', '#70c050', '#fdcb5c', '#fd8d32', '#ed4956', '#d10869', '#a307ba', '#f8d7e0'];
    var SFONT = { classic: '클래식', modern: '모던', neon: '네온', type: '타자기', strong: '스트롱', serif: '명조' };
    var SPIC = {                           // 픽토그램 스티커 (이모지 대신)
        heart: '<path d="M12 21s-8.5-5.1-9.7-10.6C1.5 6.6 4 3.6 7.3 3.6c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.3 0 5.8 3 5 6.8C20.5 15.9 12 21 12 21z"/>',
        star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/>',
        spark: '<path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>',
        sun: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M4.8 19.2l2.1-2.1M17.1 6.9l2.1-2.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
        moon: '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/>',
        note: '<path d="M20 3v12.6a3.2 3.2 0 1 1-2-3V7.2l-8 1.6v8.8a3.2 3.2 0 1 1-2-3V5.2z"/>',
        flower: '<circle cx="12" cy="6.5" r="3.6"/><circle cx="17.2" cy="10.3" r="3.6"/><circle cx="15.2" cy="16.4" r="3.6"/><circle cx="8.8" cy="16.4" r="3.6"/><circle cx="6.8" cy="10.3" r="3.6"/><circle cx="12" cy="12" r="2.6" fill="#ffd54a"/>',
        cloud: '<path d="M7 19a5 5 0 0 1-.6-9.96A6.5 6.5 0 0 1 18.8 9.6 4.7 4.7 0 0 1 18 19z"/>',
        bolt: '<path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.8h-6.6z"/>',
        fire: '<path d="M12 22c-4.2 0-7-2.9-7-6.8 0-3.4 2.3-5.6 3.6-8 .4 1.6 1.3 2.8 2.5 3.4C11 6.6 12.5 4 15 2c-.3 3 1 5 2.4 6.9 1 1.4 1.6 2.9 1.6 4.8C19 18.6 16.2 22 12 22z"/>',
        crown: '<path d="M3 7.5l4.5 4L12 4l4.5 7.5 4.5-4-1.8 11H4.8z"/>',
        smile: '<circle cx="12" cy="12" r="10"/><circle cx="8.6" cy="10" r="1.4" fill="#000" fill-opacity=".7"/><circle cx="15.4" cy="10" r="1.4" fill="#000" fill-opacity=".7"/><path d="M7.8 14.2c1 1.9 2.5 2.8 4.2 2.8s3.2-.9 4.2-2.8" fill="none" stroke="#000" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>',
        cam: '<path d="M3 8.5a2 2 0 0 1 2-2h2.4l1.7-2.5h5.8l1.7 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6" fill="#000" fill-opacity=".3"/>',
        cup: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 9.5h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="currentColor" stroke-width="2"/>'
    };
    var SKIC = {
        pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
        link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>'
    };
    function hx(v, d) { return /^#[0-9a-f]{6}$/i.test(v || '') ? v : d; }
    function sbg(v) { return SBGS.indexOf(v) >= 0 || /^#[0-9a-f]{6}$/i.test(v || '') ? v : SBGS[0]; }
    function cl(v, a, b, d) { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; }
    function rgb(h) { return (h.replace('#', '').match(/.{2}/g) || ['ff', 'ff', 'ff']).map(function (x) { return parseInt(x, 16); }); }
    function ink(h) { var c = rgb(h); return (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 160 ? '#000' : '#fff'; }
    function sCells(m) {
        var L = SLAY[m.layout] || SLAY['1']; m.cells = Array.isArray(m.cells) ? m.cells : [];
        while (m.cells.length < L.n) m.cells.push({ i: -1, fx: .5, fy: .5, z: 1 });
        return m.cells.slice(0, L.n);
    }
    function ktf(k) { return 'translate(-50%,-50%) rotate(' + cl(k.rot, -360, 360, 0) + 'deg) scale(' + cl(k.scale, .2, 6, 1) + ')'; }
    function kTap(k) { return k.type === 'mention' || k.type === 'link' || k.type === 'question'; }
    function kInner(k, pic, who) {
        var t = String(k.text == null ? '' : k.text);
        switch (k.type) {
            case 'text': {
                var col = hx(k.color, '#ffffff'), f = SFONT[k.font] ? k.font : 'classic', s;
                if (f === 'neon') s = 'color:#fff;text-shadow:0 0 .06em #fff,0 0 .2em ' + col + ',0 0 .45em ' + col + ',0 0 .9em ' + col;
                else if (k.bg === 'solid') s = 'background:' + col + ';color:' + ink(col);
                else if (k.bg === 'soft') { var c = rgb(col); s = 'background:rgba(' + c.join(',') + ',.55);color:#fff'; }
                else s = 'color:' + col;
                return '<div class="k-text f-' + f + '" style="text-align:' + (['left', 'right'].indexOf(k.align) >= 0 ? k.align : 'center') + '"><span style="' + s + '">' + esc(t) + '</span></div>';
            }
            case 'pic': return '<svg viewBox="0 0 24 24" class="k-pic" style="color:' + hx(k.color, '#ed4956') + '" aria-hidden="true">' + (SPIC[k.k] || SPIC.heart) + '</svg>';
            case 'mention': case 'hashtag': case 'location': case 'link': {
                var sty = ['white', 'color', 'clear'].indexOf(k.style) >= 0 ? k.style : 'white';
                var icon = k.type === 'location' ? '<span style="color:' + (sty === 'white' ? '#a033ff' : '#fff') + '">' + SKIC.pin + '</span>'
                    : k.type === 'link' ? '<span style="color:' + (sty === 'white' ? '#0095f6' : '#fff') + '">' + SKIC.link + '</span>' : '';
                var pre = k.type === 'mention' ? '@' : k.type === 'hashtag' ? '#' : '';
                return '<div class="k-chip st-' + sty + ' c-' + k.type + '">' + icon + '<span class="k-gt g-' + k.type + '">' + esc((pre + t.replace(/^[@#]/, '')).toUpperCase()) + '</span></div>';
            }
            case 'music': {
                var a = k.i >= 0 ? pic(k.i) : '';
                return '<div class="k-music' + (k.style === 'dark' ? ' dark' : '') + '"><div class="mu-art">' + (a ? '<img ' + a + ' alt="">' : ic('spark')) + '</div><div class="mu-tx"><b>' + esc(k.title || '') + '</b><span>' + esc(k.artist || '') + '</span></div><div class="mu-eq"><i></i><i></i><i></i></div></div>';
            }
            case 'question': {
                var qc = hx(k.color, '#ffffff');
                return '<div class="k-q" style="background:' + qc + '">' + av(who || {}, 'q-av') + '<div class="q-title" style="color:' + ink(qc) + '">' + esc(k.title || '') + '</div><div class="q-in">' + esc(k.hint || '') + '</div></div>';
            }
            case 'image': { var p = k.i >= 0 ? pic(k.i) : ''; return p ? '<div class="k-img' + (k.frame ? ' framed' : '') + '"><img ' + p + ' alt=""></div>' : ''; }
        }
        return '';
    }
    function styHTML(m, pic, ed, who) {
        var L = SLAY[m.layout] || SLAY['1'], gap = cl(m.gap, 0, 4, 0), cells = sCells(m), sel = ed ? SE.sel : {};
        var g = '<div class="sty-g" style="grid-template-columns:' + L.c + ';grid-template-rows:' + L.r + ';gap:' + gap + 'cqw;' + (gap ? 'background:' + hx(m.gapColor, '#ffffff') : '') + '">' +
            cells.map(function (c, i) {
                var a = c.i >= 0 ? pic(c.i) : '';
                return '<div class="sty-c' + (ed && L.n > 1 && sel.cell === i ? ' csel' : '') + '" data-cell="' + i + '"' + (!a && gap ? ' style="background:' + sbg(m.bg) + '"' : '') + '>' +
                    (a ? '<img ' + a + ' alt="">' : ed && (L.n > 1 || !(m.stickers || []).length) ? '<div class="sty-e">' + ic('img') + '<span>사진 추가</span></div>' : '') + '</div>';
            }).join('') + '</div>';
        var ks = (Array.isArray(m.stickers) ? m.stickers : []).slice(0, 40).map(function (k) {
            var inner = kInner(k, pic, who); if (!inner) return '';
            return '<div class="sty-k' + (ed && sel.k === k.id ? ' ksel' : '') + (!ed && kTap(k) ? ' tap' : '') + '" data-kid="' + esc(k.id) + '" style="left:' + cl(k.x, -10, 110, 50) + '%;top:' + cl(k.y, -10, 110, 50) + '%;transform:' + ktf(k) + '">' + inner + '</div>';
        }).join('');
        return '<div class="sty"' + (ed ? ' id="seSty"' : '') + ' style="background:' + sbg(m.bg) + '">' + g + ks + '</div>';
    }
    function fitCell(el, c) {                  // 칸을 꽉 채우게 (cover) + 위치 fx · fy + 확대 z (그 점을 기준으로 키움 = 4layout 계산과 같음)
        var im = el && el.querySelector('img'); if (!im) return;
        var p = cl(c.fx, 0, 1, .5) * 100 + '% ' + cl(c.fy, 0, 1, .5) * 100 + '%';
        im.style.objectPosition = p; im.style.transformOrigin = p; im.style.transform = 'scale(' + cl(c.z, 1, 5, 1) + ')';
    }
    function layCells(root, m) { var cs = sCells(m); $$('.sty-c', root).forEach(function (el, i) { fitCell(el, cs[i] || {}); }); }

    var SE = null;                          // 꾸미는 중: { m, imgs:[base64], sel:{cell,k}, tab, c, el }
    function storyNew() {
        var c = cur(); if (!c) return;
        var el = document.createElement('div'); el.className = 'se'; document.body.appendChild(el); document.body.classList.add('stv-on');
        SE = { m: { v: 1, layout: '1', gap: 0, gapColor: '#ffffff', bg: SBGS[0], cells: [], stickers: [] }, imgs: [], sel: { cell: 0, k: null }, tab: 'lay', c: c, el: el, ptr: new Map(), g: null };
        el.innerHTML = '<header class="se-h"><button type="button" class="ic" data-sex aria-label="닫기">' + ic('x') + '</button><b>스토리 꾸미기</b><button type="button" class="pill pri sm" data-sego>올리기</button></header>' +
            '<div class="se-stage" id="seStage"></div><nav class="se-tabs" id="seTabs"></nav><div class="se-p" id="seP"></div>' +
            '<input type="file" accept="image/*" id="seFile" hidden>';
        el.querySelector('[data-sex]').onclick = async function () {
            if ((SE.imgs.length || SE.m.stickers.length) && !(await ask('꾸민 스토리를 버릴까요?'))) return;
            seClose();
        };
        el.querySelector('[data-sego]').onclick = function () { seGo(this); };
        $('#seFile').onchange = async function () {
            var f = this.files && this.files[0], to = SE.fileTo; this.value = ''; if (!f || !to) return;
            if (seUsed().length >= 8 && !(to.cell != null && sCells(SE.m)[to.cell].i >= 0)) return toast('사진은 8장까지 넣을 수 있어요');
            try { var b = await shrink(f, to.max || 1080, 480000); } catch (e) { return toast('사진을 못 읽었어요'); }
            SE.imgs.push(b); var i = SE.imgs.length - 1;
            if (to.cell != null) { var cc = sCells(SE.m)[to.cell]; cc.i = i; cc.fx = .5; cc.fy = .5; cc.z = 1; SE.sel.cell = to.cell; SE.tab = 'photo'; }
            else if (to.k) { var k = seK(to.k); if (k) k.i = i; }
            else { var nk = seNewK('image', { i: i }); SE.m.stickers.push(nk); SE.sel.k = nk.id; }
            seDraw();
        };
        seDraw();
    }
    function seClose() { if (!SE) return; SE.el.remove(); SE = null; document.body.classList.remove('stv-on'); }
    function seK(id) { return (SE.m.stickers || []).filter(function (k) { return k.id === id; })[0]; }
    function seUsed() {
        var u = {}; sCells(SE.m).forEach(function (c) { if (c.i >= 0) u[c.i] = 1; });
        SE.m.stickers.forEach(function (k) { if (k.i >= 0) u[k.i] = 1; });
        return Object.keys(u);
    }
    function sePic(i) { return SE.imgs[i] ? 'src="data:image/jpeg;base64,' + SE.imgs[i] + '"' : ''; }
    function sePick(to) { SE.fileTo = to; $('#seFile').click(); }
    function seNewK(type, extra) {
        var n = SE.m.stickers.length, base = { id: uid(), type: type, x: 50 + (n % 3 - 1) * 8, y: 20 + (n % 5) * 15, scale: 1, rot: 0 };
        var d = {
            text: { text: '텍스트 입력', font: 'classic', color: '#ffffff', bg: 'none', align: 'center' },
            pic: { k: 'heart', color: '#ed4956' },
            mention: { text: SE.c.handle, style: 'white' }, hashtag: { text: '해시태그', style: 'white' },
            location: { text: '서울', style: 'white' }, link: { text: 'LINK', url: '', style: 'white' },
            music: { title: '노래 제목', artist: '아티스트', i: -1, style: '' },
            question: { title: '나에게 질문하세요', hint: '답변 입력...', color: '#ffffff' },
            image: { i: -1, frame: true }
        }[type];
        return Object.assign(base, d, extra || {});
    }
    function seDraw() { seStage(); seTabs(); sePanel(); }
    function seStage() {
        var box = $('#seStage'); box.innerHTML = styHTML(SE.m, sePic, true, SE.c);
        var s = $('#seSty'); paintImgs(s); layCells(s, SE.m);
        s.onpointerdown = seDown; s.onpointermove = seMove; s.onpointerup = s.onpointercancel = seUp; s.onwheel = seWheel;
    }
    function seTabs() {
        var T = [['lay', 'grid', '레이아웃'], ['bg', 'sun', '배경'], ['photo', 'img', '사진'], ['text', 'add', '텍스트'], ['stk', 'spark', '스티커']];
        $('#seTabs').innerHTML = T.map(function (t) { return '<button type="button" data-setab="' + t[0] + '"' + (!SE.sel.k && SE.tab === t[0] ? ' class="on"' : '') + '>' + ic(t[1]) + '<span>' + t[2] + '</span></button>'; }).join('');
        $$('[data-setab]', $('#seTabs')).forEach(function (b) {
            b.onclick = function () {
                var t = b.dataset.setab; SE.sel.k = null;
                if (t === 'text') { var k = seNewK('text'); SE.m.stickers.push(k); SE.sel.k = k.id; seDraw(); var ta = $('#seP [data-kf="text"]'); if (ta) { ta.focus(); ta.select(); } return; }
                SE.tab = t; seDraw();
            };
        });
    }
    function seSw(list, curV, attr) { return list.map(function (c) { return '<button type="button" ' + attr + '="' + esc(c) + '" style="background:' + c + '"' + (c === curV ? ' class="on"' : '') + '></button>'; }).join(''); }
    function seChips(key, opts, k) { return '<div class="se-chips">' + Object.keys(opts).map(function (v) { return '<button type="button" data-kset="' + key + '" data-v="' + esc(v) + '"' + (String(k[key]) === v ? ' class="on"' : '') + '>' + opts[v] + '</button>'; }).join('') + '</div>'; }
    function sePanel() {
        var p = $('#seP'), m = SE.m, h = '';
        var k = SE.sel.k && seK(SE.sel.k);
        if (k) return seKPanel(p, k);
        if (SE.tab === 'lay') {
            h = '<h4>나누기</h4><div class="se-lays">' + ['1', '2v', '2h', '3v', '4', '6'].map(function (key) { var L = SLAY[key]; return '<button type="button" data-lay="' + key + '"' + (key === m.layout ? ' class="on"' : '') + ' style="grid-template-columns:' + L.c + ';grid-template-rows:' + L.r + '" aria-label="' + L.n + '칸">' + new Array(L.n + 1).join('<i></i>') + '</button>'; }).join('') + '</div>' +
                (SLAY[m.layout].n > 1 ? '<h4>칸 사이 간격</h4><input type="range" min="0" max="4" step="0.2" value="' + cl(m.gap, 0, 4, 0) + '" data-segap>' +
                    '<h4>간격 색</h4><div class="se-sw">' + seSw(['#ffffff', '#000000', '#f2e8dc'], m.gapColor, 'data-segc') + '<input type="color" value="' + hx(m.gapColor, '#ffffff') + '" data-segcc aria-label="직접 고르기"></div>' : '');
        } else if (SE.tab === 'bg') {
            h = '<h4>배경</h4><div class="se-sw">' + seSw(SBGS, m.bg, 'data-sebg') + '<input type="color" value="' + (/^#/.test(m.bg) ? m.bg : '#222222') + '" data-sebgc aria-label="직접 고르기"></div><p class="se-note">사진이 없는 칸 · 빈 곳에 보여요</p>';
        } else if (SE.tab === 'photo') {
            var cs = sCells(m), c = cs[SE.sel.cell] || cs[0]; if (!cs[SE.sel.cell]) SE.sel.cell = 0;
            h = (cs.length > 1 ? '<h4>칸 고르기</h4><div class="se-cells">' + cs.map(function (x, i) { return '<button type="button" data-secell="' + i + '"' + (i === SE.sel.cell ? ' class="on"' : '') + (x.i >= 0 ? ' style="background-image:url(data:image/jpeg;base64,' + SE.imgs[x.i] + ')"' : '') + '>' + (x.i >= 0 ? '' : i + 1) + '</button>'; }).join('') + '</div>' : '') +
                '<div class="se-row"><button type="button" class="pill sm" data-sepick>' + ic('img') + '<span>' + (c.i >= 0 ? '사진 바꾸기' : '사진 넣기') + (cs.length > 1 ? ' (' + (SE.sel.cell + 1) + '번 칸)' : '') + '</span></button>' +
                (c.i >= 0 ? '<button type="button" class="pill sm" data-seclr>' + ic('x') + '<span>비우기</span></button>' : '') + '</div>' +
                (c.i >= 0 ? '<h4>확대</h4><input type="range" min="1" max="5" step="0.01" value="' + cl(c.z, 1, 5, 1) + '" data-sez><p class="se-note">사진을 끌면 위치가, 두 손가락(컴퓨터는 휠)으로 확대돼요</p>' : '<p class="se-note">빈 칸을 눌러도 사진을 넣을 수 있어요</p>');
        } else if (SE.tab === 'stk') {
            var S = [['mention', 'user', '멘션'], ['hashtag', 'grid', '해시태그'], ['location', 'globe', '위치'], ['link', 'out', '링크'], ['music', 'spark', '음악'], ['question', 'help', '질문'], ['image', 'img', '사진']];
            h = '<h4>스티커</h4><div class="se-stk">' + S.map(function (x) { return '<button type="button" data-seadd="' + x[0] + '">' + ic(x[1]) + '<span>' + x[2] + '</span></button>'; }).join('') + '</div>' +
                '<h4>그림</h4><div class="se-pics">' + Object.keys(SPIC).map(function (n) { return '<button type="button" data-sepic="' + n + '" aria-label="' + n + '"><svg viewBox="0 0 24 24" class="k-pic" style="color:' + ({ heart: '#ed4956', star: '#fdcb5c', spark: '#fdcb5c', sun: '#fd8d32', moon: '#fdcb5c', note: '#a307ba', flower: '#f78fb3', cloud: '#a1c4fd', bolt: '#fdcb5c', fire: '#fd8d32', crown: '#fdcb5c', smile: '#fdcb5c', cam: '#3897f0', cup: '#b07b52' }[n] || '#ed4956') + '">' + SPIC[n] + '</svg></button>'; }).join('') + '</div>';
        }
        p.innerHTML = h;
        $$('[data-lay]', p).forEach(function (b) { b.onclick = function () { m.layout = b.dataset.lay; if (SE.sel.cell >= SLAY[m.layout].n) SE.sel.cell = 0; seDraw(); }; });
        var gp = p.querySelector('[data-segap]'); if (gp) gp.oninput = function () { m.gap = +gp.value; seStage(); };
        $$('[data-segc]', p).forEach(function (b) { b.onclick = function () { m.gapColor = b.dataset.segc; seDraw(); }; });
        var gc = p.querySelector('[data-segcc]'); if (gc) gc.oninput = function () { m.gapColor = gc.value; seStage(); };
        $$('[data-sebg]', p).forEach(function (b) { b.onclick = function () { m.bg = b.dataset.sebg; seDraw(); }; });
        var bc = p.querySelector('[data-sebgc]'); if (bc) bc.oninput = function () { m.bg = bc.value; seStage(); };
        $$('[data-secell]', p).forEach(function (b) { b.onclick = function () { SE.sel.cell = +b.dataset.secell; seDraw(); }; });
        var pk = p.querySelector('[data-sepick]'); if (pk) pk.onclick = function () { sePick({ cell: SE.sel.cell }); };
        var cr = p.querySelector('[data-seclr]'); if (cr) cr.onclick = function () { sCells(m)[SE.sel.cell].i = -1; seDraw(); };
        var z = p.querySelector('[data-sez]'); if (z) z.oninput = function () { var c = sCells(m)[SE.sel.cell]; c.z = +z.value; fitCell($('#seSty .sty-c[data-cell="' + SE.sel.cell + '"]'), c); };
        $$('[data-seadd]', p).forEach(function (b) {
            b.onclick = function () {
                var t = b.dataset.seadd;
                if (t === 'image') { if (seUsed().length >= 8) return toast('사진은 8장까지 넣을 수 있어요'); return sePick({ max: 900 }); }
                var k = seNewK(t); SE.m.stickers.push(k); SE.sel.k = k.id; seDraw();
            };
        });
        $$('[data-sepic]', p).forEach(function (b) { b.onclick = function () { var k = seNewK('pic', { k: b.dataset.sepic, color: b.querySelector('svg').style.color ? rgbHex(b.querySelector('svg').style.color) : '#ed4956', scale: 1.6 }); SE.m.stickers.push(k); SE.sel.k = k.id; seDraw(); }; });
    }
    function rgbHex(s) { var m = /(\d+),\s*(\d+),\s*(\d+)/.exec(s || ''); return m ? '#' + [m[1], m[2], m[3]].map(function (x) { return ('0' + (+x).toString(16)).slice(-2); }).join('') : (hx(s, '#ed4956')); }
    function seKPanel(p, k) {
        var cols = function (key) { return '<div class="se-sw sm">' + SCOL.map(function (c) { return '<button type="button" data-kset="' + key + '" data-v="' + c + '" style="background:' + c + '"' + (k[key] === c ? ' class="on"' : '') + '></button>'; }).join('') + '<input type="color" value="' + hx(k[key], '#ffffff') + '" data-kf="' + key + '" aria-label="직접 고르기"></div>'; };
        var inp = function (key, lab, ta) { return '<label class="se-f"><span>' + lab + '</span>' + (ta ? '<textarea rows="2" data-kf="' + key + '">' + esc(k[key] || '') + '</textarea>' : '<input type="text" data-kf="' + key + '" value="' + esc(k[key] || '') + '">') + '</label>'; };
        var f = '';
        switch (k.type) {
            case 'text': f = inp('text', '문구', 1) + '<h4>글꼴</h4>' + seChips('font', SFONT, k) + '<h4>색</h4>' + cols('color') + '<h4>배경</h4>' + seChips('bg', { none: '없음', solid: '색 배경', soft: '반투명' }, k) + '<h4>정렬</h4>' + seChips('align', { left: '왼쪽', center: '가운데', right: '오른쪽' }, k); break;
            case 'pic': f = '<h4>그림</h4><div class="se-pics sm">' + Object.keys(SPIC).map(function (n) { return '<button type="button" data-kset="k" data-v="' + n + '"' + (k.k === n ? ' class="on"' : '') + '><svg viewBox="0 0 24 24" class="k-pic" style="color:' + hx(k.color, '#ed4956') + '">' + SPIC[n] + '</svg></button>'; }).join('') + '</div><h4>색</h4>' + cols('color'); break;
            case 'mention': case 'hashtag': case 'location': case 'link':
                f = inp('text', { mention: '아이디', hashtag: '해시태그', location: '장소', link: '링크 글자' }[k.type]) + (k.type === 'link' ? inp('url', '주소 (https://…)') : '') +
                    '<h4>모양</h4>' + seChips('style', { white: '흰 배경', color: '컬러 배경', clear: '투명' }, k) + (k.type === 'mention' ? '<p class="se-note">보는 사람이 누르면 그 계정 프로필로 가요</p>' : ''); break;
            case 'music': f = inp('title', '제목') + inp('artist', '아티스트') + '<div class="se-row"><button type="button" class="pill sm" data-kcover>' + ic('img') + '<span>앨범 커버</span></button></div><h4>모양</h4>' + seChips('style', { '': '밝게', dark: '어둡게' }, k); break;
            case 'question': f = inp('title', '질문', 1) + inp('hint', '입력칸 글자') + '<h4>카드 색</h4>' + cols('color') + '<p class="se-note">보는 사람이 누르면 답을 디엠으로 보내요</p>'; break;
            case 'image': f = '<label class="se-chk"><input type="checkbox" data-kf="frame"' + (k.frame ? ' checked' : '') + '> 흰 테두리 (폴라로이드)</label>'; break;
        }
        p.innerHTML = '<div class="se-kh"><b>스티커 편집</b><button type="button" class="pill sm pri" data-kdone>완료</button></div>' + f +
            '<h4>크기</h4><input type="range" min="0.2" max="6" step="0.01" value="' + cl(k.scale, .2, 6, 1) + '" data-kf="scale">' +
            '<h4>회전</h4><input type="range" min="-180" max="180" step="1" value="' + cl(k.rot, -180, 180, 0) + '" data-kf="rot">' +
            '<div class="se-row wrap"><button type="button" class="pill sm" data-kact="front">맨 앞으로</button><button type="button" class="pill sm" data-kact="back">맨 뒤로</button>' +
            '<button type="button" class="pill sm" data-kact="dup">복제</button><button type="button" class="pill sm" data-kact="center">가운데로</button><button type="button" class="pill sm danger" data-kact="del">' + ic('trash') + '<span>지우기</span></button></div>';
        var node = function () { return $('#seSty [data-kid="' + k.id + '"]'); };
        var redraw = function () { var n = node(); if (!n) return seStage(); n.innerHTML = kInner(k, sePic, SE.c); n.style.transform = ktf(k); paintImgs(n); };
        $$('[data-kf]', p).forEach(function (el) {
            el.oninput = el.onchange = function () {
                var f2 = el.dataset.kf; k[f2] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value.slice(0, f2 === 'url' || f2 === 'text' || f2 === 'title' ? 300 : 120);
                redraw();
            };
        });
        $$('[data-kset]', p).forEach(function (b) { b.onclick = function () { k[b.dataset.kset] = b.dataset.v; redraw(); seKPanel(p, k); }; });
        p.querySelector('[data-kdone]').onclick = function () { SE.sel.k = null; seDraw(); };
        var cv = p.querySelector('[data-kcover]'); if (cv) cv.onclick = function () { if (k.i < 0 && seUsed().length >= 8) return toast('사진은 8장까지 넣을 수 있어요'); sePick({ k: k.id, max: 500 }); };
        $$('[data-kact]', p).forEach(function (b) {
            b.onclick = function () {
                var L = SE.m.stickers, i = L.indexOf(k), a = b.dataset.kact;
                if (a === 'front') { L.splice(i, 1); L.push(k); }
                else if (a === 'back') { L.splice(i, 1); L.unshift(k); }
                else if (a === 'dup') { var d = JSON.parse(JSON.stringify(k)); d.id = uid(); d.x = cl(k.x + 6, -10, 110, 50); d.y = cl(k.y + 6, -10, 110, 50); L.push(d); SE.sel.k = d.id; }
                else if (a === 'center') { k.x = 50; k.y = 50; }
                else if (a === 'del') { L.splice(i, 1); SE.sel.k = null; }
                seDraw();
            };
        });
    }
    // 끌기 · 두 손가락 (스티커: 옮기기 · 크기 · 회전, 칸 사진: 위치 · 확대)
    function seDown(e) {
        var s = $('#seSty'), kEl = e.target.closest('.sty-k'), cEl = e.target.closest('.sty-c');
        SE.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { s.setPointerCapture(e.pointerId); } catch (x) {}
        var g = SE.g;
        if (SE.ptr.size === 2 && g) {
            var v = Array.from(SE.ptr.values()), a = v[0], b = v[1];
            g.pinch = { d: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
            if (g.kind === 'k') { var k0 = seK(g.id); g.pinch.scale = k0.scale; g.pinch.rot = k0.rot; } else g.pinch.z = sCells(SE.m)[g.i].z;
            return;
        }
        if (kEl) {
            var k = seK(kEl.dataset.kid); if (!k) return;
            var ch = SE.sel.k !== k.id; SE.sel.k = k.id;
            SE.g = { kind: 'k', id: k.id, el: kEl, sx: e.clientX, sy: e.clientY, x0: k.x, y0: k.y, moved: false };
            $$('.sty-k.ksel', s).forEach(function (x) { x.classList.remove('ksel'); }); kEl.classList.add('ksel');
            if (ch) { seTabs(); sePanel(); }
        } else if (cEl) {
            var i = +cEl.dataset.cell, c = sCells(SE.m)[i], had = !!SE.sel.k;
            if (had) { SE.sel.k = null; $$('.sty-k.ksel', s).forEach(function (x) { x.classList.remove('ksel'); }); }
            if (SE.sel.cell !== i || had) { SE.sel.cell = i; if (c.i >= 0 || SLAY[SE.m.layout].n > 1) SE.tab = 'photo'; $$('.sty-c', s).forEach(function (x, j) { x.classList.toggle('csel', j === i && SLAY[SE.m.layout].n > 1); }); seTabs(); sePanel(); }
            SE.g = { kind: 'cell', i: i, el: cEl, sx: e.clientX, sy: e.clientY, fx0: c.fx, fy0: c.fy, moved: false, empty: c.i < 0, desel: had, img: cEl.querySelector('img') };
        }
    }
    function seMove(e) {
        var g = SE && SE.g; if (!g || !SE.ptr.has(e.pointerId)) return;
        SE.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (SE.ptr.size >= 2 && g.pinch) {
            var v = Array.from(SE.ptr.values()), a = v[0], b = v[1], d = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
            if (g.kind === 'k') { var k = seK(g.id); k.scale = cl(g.pinch.scale * d / g.pinch.d, .2, 6, 1); k.rot = Math.round(g.pinch.rot + (ang - g.pinch.ang) * 180 / Math.PI); g.el.style.transform = ktf(k); }
            else { var c = sCells(SE.m)[g.i]; c.z = cl(g.pinch.z * d / g.pinch.d, 1, 5, 1); fitCell(g.el, c); }
            g.moved = true; return;
        }
        var dx = e.clientX - g.sx, dy = e.clientY - g.sy;
        if (Math.abs(dx) + Math.abs(dy) > 3) g.moved = true;
        if (g.kind === 'k') {
            var r = $('#seSty').getBoundingClientRect(), k2 = seK(g.id);
            k2.x = cl(g.x0 + dx / r.width * 100, -10, 110, 50); k2.y = cl(g.y0 + dy / r.height * 100, -10, 110, 50);
            g.el.style.left = k2.x + '%'; g.el.style.top = k2.y + '%';
        } else if (g.img && g.img.naturalWidth) {
            var c2 = sCells(SE.m)[g.i], cw = g.el.clientWidth, chh = g.el.clientHeight, base = Math.max(cw / g.img.naturalWidth, chh / g.img.naturalHeight) * cl(c2.z, 1, 5, 1);
            var ox = g.img.naturalWidth * base - cw, oy = g.img.naturalHeight * base - chh;
            if (ox > .5) c2.fx = cl(g.fx0 - dx / ox, 0, 1, .5);
            if (oy > .5) c2.fy = cl(g.fy0 - dy / oy, 0, 1, .5);
            fitCell(g.el, c2);
        }
    }
    function seUp(e) {
        if (!SE) return; SE.ptr.delete(e.pointerId);
        var g = SE.g; if (!g) return;
        if (SE.ptr.size === 1 && g.pinch) {
            var p = Array.from(SE.ptr.values())[0]; g.pinch = null; g.sx = p.x; g.sy = p.y;
            if (g.kind === 'k') { var k = seK(g.id); g.x0 = k.x; g.y0 = k.y; } else { var c = sCells(SE.m)[g.i]; g.fx0 = c.fx; g.fy0 = c.fy; }
            return;
        }
        if (SE.ptr.size) return;
        SE.g = null;
        if (g.kind === 'cell' && !g.moved && g.empty && !g.desel) sePick({ cell: g.i });
        if (g.kind === 'k' || (g.kind === 'cell' && g.moved)) sePanel();
    }
    function seWheel(e) {
        var kEl = e.target.closest('.sty-k'), cEl = e.target.closest('.sty-c');
        if (kEl) { e.preventDefault(); var k = seK(kEl.dataset.kid); if (!k) return; if (e.shiftKey) k.rot = Math.round(k.rot + (e.deltaY || e.deltaX) * .2); else k.scale = cl(k.scale * Math.exp(-e.deltaY * .0015), .2, 6, 1); kEl.style.transform = ktf(k); }
        else if (cEl && cEl.querySelector('img')) { e.preventDefault(); var c = sCells(SE.m)[+cEl.dataset.cell]; c.z = cl(c.z * Math.exp(-e.deltaY * .0015), 1, 5, 1); fitCell(cEl, c); var z = $('#seP [data-sez]'); if (z) z.value = c.z; }
    }
    async function seGo(b) {
        var used = [], map = {}, m = JSON.parse(JSON.stringify(SE.m));
        var u = function (i) { if (!(i >= 0) || !SE.imgs[i]) return -1; if (!(i in map)) { map[i] = used.length; used.push(SE.imgs[i]); } return map[i]; };
        m.cells = sCells(m).map(function (c) { return { i: u(c.i), fx: +(+c.fx).toFixed(3), fy: +(+c.fy).toFixed(3), z: +(+c.z).toFixed(3) }; });
        m.stickers = m.stickers.filter(function (k) { if ('i' in k) k.i = u(k.i); k.x = +(+k.x).toFixed(2); k.y = +(+k.y).toFixed(2); k.scale = +(+k.scale).toFixed(3); return k.type !== 'image' || k.i >= 0; });
        if (!used.length && !m.stickers.length) return toast('사진이나 스티커를 넣어 주세요');
        var txt = m.stickers.filter(function (k) { return k.type === 'text' || k.type === 'question'; }).map(function (k) { return k.text || k.title || ''; }).join(' ').replace(/\s+/g, ' ').trim();
        b.disabled = true; b.textContent = '올리는 중…';
        try {
            var rr = await act([{ t: 'story', ckey: SE.c.ckey, lid: uid(), text: txt.slice(0, 300), bg: '', images: used, meta: m }]), sid = rr && rr[0];
            seClose(); toast('스토리를 올렸어요'); await load(true);
            var got = ((st && st.stories) || []).filter(function (x) { return x.id === sid; })[0];
            if (got && !got.meta) toast('서버 규칙이 옛날 거라 사진 · 꾸밈이 저장되지 않았어요. sql.html 을 Supabase 에서 다시 돌려 주세요', 6000);
        } catch (e) { b.disabled = false; b.textContent = '올리기'; toast('못 올렸어요. 서버 규칙(sql.html)을 다시 돌렸는지 확인해 주세요', 2800); }
    }
    function liked(p) { var c = cur(); return !!(c && (p.likes || []).some(function (l) { return l.account === c.id; })); }
    function postHTML(p, full) {
        var a = acc[p.account] || {}, cm = p.comments || [], nl = (p.likes || []).length;
        var ph = [p.photo].concat(p.photos || []).filter(Boolean), rs = PRATIO[p.ratio] || (ph.length > 1 ? '4 / 5' : '');
        var media = ph.length > 1 || (ph.length && rs) ? '<div class="pm car" style="aspect-ratio:' + rs + '"><div class="car-t">' + ph.map(function (id) { return '<img data-img="' + esc(id) + '" alt="">'; }).join('') + '</div>' +
                (ph.length > 1 ? '<span class="car-n">1/' + ph.length + '</span><button type="button" class="car-a l" aria-label="이전">' + ic('back') + '</button><button type="button" class="car-a r" aria-label="다음">' + ic('chev') + '</button>' : '') + '</div>' +
                (ph.length > 1 ? '<div class="car-d">' + ph.map(function (x, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '')
            : p.photo ? '<div class="pm"><img data-img="' + esc(p.photo) + '" alt=""></div>' : '<div class="pm txt" data-dbl="' + esc(p.id) + '"><p>' + rich(p.text) + '</p></div>' + (trUI(p.text, p.tr, 'tr') ? '<p class="cap tr-cap">' + trUI(p.text, p.tr, 'tr') + '</p>' : '');
        var long = !full && (String(p.text || '').length > 90 || String(p.text || '').split('\n').length > 2);
        var cap = p.photo && p.text ? '<p class="cap' + (long ? ' clamp' : '') + '"><b data-prof="' + esc(p.account) + '">' + esc(a.handle || '') + '</b> ' + rich(p.text) + trUI(p.text, p.tr, 'tr') + '</p>' + (long ? '<button type="button" class="cap-more">더 보기</button>' : '') : '', nc = cm.length;
        var prev = full ? '' : cm.slice(-2).map(function (c) { return '<p class="cprev"><b data-prof="' + esc(c.account) + '">' + esc(handle(c.account)) + '</b> ' + rich(c.text) + trUI(c.text, c.tr, 'tr') + '</p>'; }).join('');
        return '<article class="post" data-pid="' + esc(p.id) + '"><header><button type="button" class="ph" data-prof="' + esc(p.account) + '">' + av(a, 'sm') + '<span>' + esc(a.handle || '') + (a.private ? ic('lock', 'tiny') : '') + '<small>' + (p.loc ? '<em class="ploc">' + esc(p.loc) + '</em> · ' : '') + when(p.at) + '</small></span></button>' +
            (p.mine ? hb('more', 'data-pmore="' + esc(p.id) + '"', '더보기') : '') + '</header>' + media +
            '<div class="pa"><button type="button" class="hb' + (liked(p) ? ' liked' : '') + '" data-like="' + esc(p.id) + '" aria-label="마음">' + ic('heart') + '</button>' + (nl ? '<button type="button" class="n" data-likers="' + esc(p.id) + '">' + nl + '</button>' : '') +
            hb('chat', 'data-open="' + esc(p.id) + '"', '댓글') + (nc ? '<span class="n">' + nc + '</span>' : '') + '</div>' +
            cap + (nc > 2 && !full ? '<button type="button" class="more-c" data-open="' + esc(p.id) + '">댓글 ' + nc + '개 모두 보기</button>' : '') + prev +
            '<p class="when"></p></article>';
    }
    function likersSheet(pid) {      // 마음 누른 사람
        var p = postById(pid); if (!p) return;
        var l = (p.likes || []).map(function (x) { return acc[x.account]; }).filter(Boolean);
        sheet('마음', '<div class="page">' + (l.length ? l.map(function (a) { return '<button type="button" class="li" data-lk="' + esc(a.id) + '">' + av(a, 'md') + '<span class="rt"><b>' + esc(a.handle || '') + '</b><small>' + esc(a.name || '') + '</small></span></button>'; }).join('') : '<p class="empty">아직 없어요</p>') + '</div>');
        $$('[data-lk]', $('#sheetBody')).forEach(function (b) { b.onclick = function () { closeSheet(); go({ p: 'prof', id: b.dataset.lk }); }; });
    }
    // @아이디 태그: 글 · 댓글 칸에서 @ 를 치면 아이디 고르기
    function atMention(el) {
        if (!el || el._at) return; el._at = 1;
        var box = $('.at-pick'); if (!box) { box = document.createElement('div'); box.className = 'at-pick'; box.hidden = true; document.body.appendChild(box); }
        var T = null, qn = 0;
        var word = function () { var v = el.value.slice(0, el.selectionStart || 0), m = /(^|[\s(])@([a-z0-9._가-힣]{0,30})$/i.exec(v); return m ? m[2].toLowerCase() : null; };
        var close = function () { box.hidden = true; };
        var put = function (h) {
            var pos = el.selectionStart || 0, v = el.value, st0 = v.slice(0, pos).replace(/@([a-z0-9._가-힣]{0,30})$/i, '@' + h + ' ');
            el.value = st0 + v.slice(pos).replace(/^\s+/, ''); el.focus(); el.setSelectionRange(st0.length, st0.length); close();
            el.dispatchEvent(new Event('input'));
        };
        var show = function (list) {
            if (!list.length) return close();
            box.innerHTML = list.slice(0, 6).map(function (a) { return '<button type="button" class="li" data-ah="' + esc(a.handle) + '">' + av(a, 'sm') + '<span class="rt"><b>' + esc(a.handle) + '</b><small>' + esc(a.name || '') + '</small></span></button>'; }).join('');
            paintImgs(box);
            var r = el.getBoundingClientRect(), up = r.top > window.innerHeight / 2;
            box.style.left = Math.max(8, r.left) + 'px'; box.style.width = Math.min(window.innerWidth - 16, Math.max(240, r.width)) + 'px';
            if (up) { box.style.top = ''; box.style.bottom = (window.innerHeight - r.top + 6) + 'px'; } else { box.style.bottom = ''; box.style.top = (r.bottom + 6) + 'px'; }
            box.hidden = false;
            $$('[data-ah]', box).forEach(function (b) { b.onmousedown = function (e) { e.preventDefault(); }; b.onclick = function () { put(b.dataset.ah); }; });
        };
        el.addEventListener('input', function () {
            var w = word(); if (w === null) return close();
            var seen = {}, loc = Object.keys(acc).map(function (k) { return acc[k]; }).filter(function (a) { var h = String(a.handle || '').toLowerCase(); if (!h || seen[h] || (w && h.indexOf(w) < 0 && String(a.name || '').toLowerCase().indexOf(w) < 0)) return false; seen[h] = 1; return true; });
            loc.sort(function (a, b) { return (String(a.handle).toLowerCase().indexOf(w) === 0 ? 0 : 1) - (String(b.handle).toLowerCase().indexOf(w) === 0 ? 0 : 1); });
            show(loc);
            clearTimeout(T);
            if (w.length >= 1) T = setTimeout(async function () {
                var n = ++qn, r = []; try { r = await rpc('zz_search', { q: w }) || []; } catch (e) {}
                if (n !== qn || word() !== w) return;
                r.forEach(function (a) { var h = String(a.handle || '').toLowerCase(); if (h && !seen[h]) { seen[h] = 1; loc.push(a); } });
                show(loc);
            }, 250);
        });
        el.addEventListener('blur', function () { setTimeout(close, 150); });
        el.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    var lastSend = { k: '', t: 0 };
    function twice(k) { var n = Date.now(); if (lastSend.k === k && n - lastSend.t < 2500) return true; lastSend = { k: k, t: n }; return false; }   // 같은 걸 연달아 두 번 보내는 것 막기
    // 연동: 로그인 방법이 달라 따로 생긴 나를 하나로 (한쪽에서 코드 만들기 → 다른 쪽에서 넣기)
    function linkSheet() {
        sheet('다른 앱과 연동', '<div class="page lk"><p class="lk-tx">다른 방법(깃허브 · 카카오 · 이메일)으로 로그인했어도 <b>한 사람</b>으로 묶어요. 묶으면 게시물 · 계정 · 캐릭터가 전부 합쳐져서 어디서 로그인해도 같이 보여요.</p>' +
            '<p class="grp-h">1. 여기서 코드 만들기 → 다른 앱에 넣기</p><div class="grp"><button type="button" class="row" id="lkMk"><span class="rt"><b id="lkCode">코드 만들기</b><small>30분 동안 쓸 수 있어요</small></span></button></div>' +
            '<p class="grp-h">2. 다른 앱에서 만든 코드를 여기에 넣기</p><div class="lk-in"><input class="in" id="lkIn" maxlength="12" autocapitalize="characters" spellcheck="false" placeholder="코드 8자리"><button type="button" class="pill pri" id="lkGo">연결</button></div></div>');
        $('#lkMk').onclick = async function () {
            try { var c = await rpc('zz_link_code', {}); $('#lkCode').textContent = c; try { navigator.clipboard.writeText(c); toast('코드를 복사했어요'); } catch (e) {} }
            catch (e) { toast('코드를 못 만들었어요. 서버 SQL 을 다시 실행해야 할 수도 있어요', 2800); }
        };
        $('#lkGo').onclick = async function () {
            var v = $('#lkIn').value.replace(/[^0-9a-z]/gi, '').toUpperCase(); if (v.length < 8) return toast('코드 8자리를 넣어 주세요');
            this.disabled = true;
            try { var r = await rpc('zz_link_use', { c: v }); closeSheet(); toast(r && r.same ? '이미 같은 사람이에요' : '연동됐어요. 계정 · 게시물을 합쳤어요', 2600); keep('zu_cur', null); await load(true); render(); }
            catch (e) { this.disabled = false; toast('코드가 맞지 않거나 시간이 지났어요 (1시간에 10번까지)', 2800); }
        };
    }
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-link]'); if (b) linkSheet(); });
    function postById(id) { return ((st && st.posts) || []).filter(function (p) { return p.id === id; })[0]; }
    var PRATIO = { '1:1': '1 / 1', '4:5': '4 / 5', '3:4': '3 / 4', '1.91:1': '1.91 / 1' };
    function bindPosts(root) {
        $$('.cap-more', root).forEach(function (b) { b.onclick = function () { var c = b.previousElementSibling; if (c) c.classList.remove('clamp'); b.remove(); }; });
        $$('.pm.car', root).forEach(function (c) {          // 여러 장: 옆으로 넘기기 + 1/3 · 점
            var t = c.querySelector('.car-t'), n = c.querySelector('.car-n'), d = c.nextElementSibling && c.nextElementSibling.classList.contains('car-d') ? c.nextElementSibling : null;
            var at = function () { return Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); };
            t.onscroll = function () { var i = at(), k = t.children.length; if (n) n.textContent = (i + 1) + '/' + k; if (d) $$('i', d).forEach(function (x, j) { x.classList.toggle('on', j === i); });
                var l = c.querySelector('.car-a.l'), r = c.querySelector('.car-a.r'); if (l) l.hidden = i <= 0; if (r) r.hidden = i >= k - 1; };
            $$('.car-a', c).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); t.scrollTo({ left: (at() + (b.classList.contains('l') ? -1 : 1)) * t.clientWidth, behavior: 'smooth' }); }; });
            t.onscroll();
        });
        $$('[data-like]', root).forEach(function (b) { b.onclick = function () { toggleLike(b.dataset.like); }; });
        $$('[data-likers]', root).forEach(function (b) { b.onclick = function () { likersSheet(b.dataset.likers); }; });
        $$('[data-dbl]', root).concat($$('.pm img', root)).forEach(function (e) {
            var last = 0; e.addEventListener('click', function () { var n = Date.now(); if (n - last < 320) { var pid = e.closest('[data-pid]').dataset.pid; var p = postById(pid); if (p && !liked(p)) toggleLike(pid); } last = n; });
        });
        $$('[data-open]', root).forEach(function (b) { b.onclick = function () { go({ p: 'post', id: b.dataset.open }); }; });
        $$('[data-pmore]', root).forEach(function (b) { b.onclick = function () { postMenu(b.dataset.pmore); }; });
    }
    async function toggleLike(pid) {
        var p = postById(pid), c = cur(); if (!p || !c) return;
        var on = liked(p);
        if (on) p.likes = p.likes.filter(function (l) { return l.account !== c.id; }); else (p.likes = p.likes || []).push({ account: c.id, mine: true });
        render();
        try { await act([{ t: on ? 'unlike' : 'like', ckey: c.ckey, post: pid }]); } catch (e) { toast('못 했어요. 잠시 뒤 다시 해 주세요'); }
        load(true);
    }
    function postMenu(pid) {
        sheet('게시물', '<div class="page"><div class="grp"><button type="button" class="row danger" id="pDel"><span class="rt"><b>삭제</b></span></button></div></div>');
        $('#pDel').onclick = async function () {
            if (!(await ask('이 게시물을 지울까요?'))) return;
            closeSheet();
            try { await act([{ t: 'del_post', lid: pid }]); toast('지웠어요'); if (view.p === 'post') goBack(); } catch (e) { toast('못 지웠어요'); }
            load(true);
        };
    }

    // ---- 게시물 하나 + 댓글
    var replyTo = null;
    function renderPost(m) {
        var p = postById(view.id);
        top('게시물', hb('back', 'data-back="1"', '뒤로'));
        if (!p) { m.innerHTML = '<p class="empty">게시물이 없어요 (지워졌거나 볼 수 없어요)</p>'; return bindCommon(); }
        var cm = p.comments || [], byId = {}; cm.forEach(function (c) { byId[c.id] = c; });
        var tops = cm.filter(function (c) { return !c.reply_to || !byId[c.reply_to]; });
        if (p.pin && byId[p.pin]) tops = [byId[p.pin]].concat(tops.filter(function (c) { return c.id !== p.pin; }));
        var atTag = function (c) {          // 답글: 누구에게 단 건지 @아이디 (글에 이미 있으면 안 붙임)
            var to = c.reply_to && byId[c.reply_to]; if (!to || to.account === c.account) return '';
            var h = handle(to.account); if (String(c.text || '').trim().toLowerCase().indexOf('@' + String(h).toLowerCase()) === 0) return '';
            return '<span class="at" data-prof="' + esc(to.account) + '">@' + esc(h) + '</span> ';
        };
        var nl = function (c) { return (c.likes || []).length; }, cliked = function (c) { var u = cur(); return !!(u && (c.likes || []).indexOf(u.id) >= 0); };
        var rootOf = function (c) { var x = c, n = 0; while (x.reply_to && byId[x.reply_to] && n++ < 20) x = byId[x.reply_to]; return x.id; };
        var one = function (c, sub) {
            var pin = !sub && p.pin === c.id, byMe = (c.likes || []).indexOf(p.account) >= 0 && c.account !== p.account;
            return '<div class="cm' + (sub ? ' sub' : '') + (pin ? ' pinned' : '') + '">' + av(acc[c.account], sub ? 'xs' : 'sm') + '<div class="cb">' + (pin ? '<span class="cpin">' + ic('flag', 'tiny') + '고정됨</span>' : '') +
                '<p><b data-prof="' + esc(c.account) + '">' + esc(handle(c.account)) + '</b>' + (c.account === p.account ? '<span class="cauth">작성자</span>' : '') + ' ' + atTag(c) + rich(c.text) + trUI(c.text, c.tr, 'tr') + '</p>' +
                '<span class="cw">' + when(c.at) + (nl(c) ? '<button type="button" data-clist="' + esc(c.id) + '">마음 ' + nl(c) + '개</button>' : '') + '<button type="button" data-rep="' + esc(c.id) + '">답글 달기</button>' + (p.mine && !sub && c.id !== c.lid ? '<button type="button" data-cpin="' + esc(c.id) + '">' + (pin ? '고정 풀기' : '고정') + '</button>' : '') + (c.mine || p.mine ? '<button type="button" data-cdel="' + esc(c.id) + '">삭제</button>' : '') + '</span>' +
                (byMe ? '<span class="cby">' + av(acc[p.account], 'xxs') + ic('heart', 'tiny') + '작성자가 좋아함</span>' : '') + '</div>' +
                '<button type="button" class="chb' + (cliked(c) ? ' liked' : '') + '" data-clike="' + esc(c.id) + '" aria-label="댓글 마음">' + ic('heart') + (nl(c) ? '<small>' + nl(c) + '</small>' : '') + '</button></div>';
        };
        m.innerHTML = postHTML(p, true) + '<div class="cms">' + tops.map(function (c) {
            return one(c) + cm.filter(function (x) { return x !== c && x.reply_to && rootOf(x) === c.id; }).map(function (x) { return one(x, true); }).join('');
        }).join('') + '</div><div class="cbar">' + av(cur(), 'sm') + '<div class="cin">' + (replyTo ? '<span class="rto">@' + esc(handle(replyTo.account)) + ' 에게 답글 <button type="button" id="rtoX">' + ic('x') + '</button></span>' : '') +
            '<input id="cIn" maxlength="1000" placeholder="댓글 달기…" autocomplete="off"></div><button type="button" class="send" id="cGo">게시</button></div>';
        bindCommon(); bindPosts(m);
        $$('[data-rep]', m).forEach(function (b) { b.onclick = function () { replyTo = byId[b.dataset.rep]; render(); var i = $('#cIn'); i.value = '@' + handle(replyTo.account) + ' '; i.focus(); }; });
        $$('[data-clike]', m).forEach(function (b) { b.onclick = async function () {          // 댓글 마음 (누른 계정: 지금 쓰는 계정)
            var c = byId[b.dataset.clike], u = cur(); if (!c || !u) return;
            var on = cliked(c); c.likes = on ? (c.likes || []).filter(function (x) { return x !== u.id; }) : (c.likes || []).concat([u.id]);
            render();
            try { await act([{ t: on ? 'cunlike' : 'clike', ckey: u.ckey, cid: c.id }]); } catch (e) { toast('못 했어요. 잠시 뒤 다시 해 주세요'); }
            load(true);
        }; });
        $$('[data-clist]', m).forEach(function (b) { b.onclick = function () {               // 누가 눌렀는지
            var c = byId[b.dataset.clist]; if (!c) return;
            sheet('마음', '<div class="lst">' + (c.likes || []).map(function (id) { var x = acc[id] || {}; return '<button type="button" class="li" data-prof="' + esc(id) + '">' + av(x, 'md') + '<span class="rt"><b>' + esc(x.handle || '') + '</b><small>' + esc(x.name || '') + '</small></span></button>'; }).join('') + '</div>');
            paintImgs($('#sheet') || document);
            $$('#sheet [data-prof]').forEach(function (x) { x.onclick = function () { closeSheet(); go({ p: 'prof', id: x.dataset.prof }); }; });
        }; });
        $$('[data-cdel]', m).forEach(function (b) { b.onclick = async function () { if (!(await ask('댓글을 지울까요?'))) return; try { await act([{ t: 'del_comment', lid: b.dataset.cdel }]); } catch (e) { toast('못 지웠어요'); } load(true); }; });
        $$('[data-cpin]', m).forEach(function (b) { b.onclick = async function () {        // 내 게시물에 댓글 고정 (하나만)
            var id = b.dataset.cpin, un = p.pin === id; p.pin = un ? null : id; render();
            try { await act([{ t: 'pin', lid: p.lid || p.id, cid: un ? '' : id }]); toast(un ? '고정을 풀었어요' : '댓글을 고정했어요'); } catch (e) { toast('못 했어요. 서버 규칙(sql.html)을 다시 돌렸는지 확인해 주세요', 2600); }
            load(true);
        }; });
        if ($('#rtoX')) $('#rtoX').onclick = function () { replyTo = null; render(); };
        var send = async function () {
            var v = $('#cIn').value.trim(), c = cur(); if (!v || !c || twice('c|' + p.id + '|' + c.id + '|' + v)) return;
            var lid = uid(), rt = replyTo ? replyTo.id : '';
            p.comments = (p.comments || []).concat([{ id: lid, lid: lid, account: c.id, text: v, at: new Date().toISOString(), mine: true, reply_to: rt }]);
            replyTo = null; $('#cIn').value = ''; render();
            try { await act([{ t: 'comment', ckey: c.ckey, post: p.id, lid: lid, text: v, reply_to: rt }]); } catch (e) { toast('댓글을 못 달았어요', 2000); }
            load(true);
        };
        $('#cGo').onclick = send; $('#cIn').onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing && ($('.at-pick:not([hidden])') ? 0 : 1)) send(); };
        atMention($('#cIn'));
    }

    // ---- 새 게시물
    var newImg = '', newTxt = '', imgReq = null;       // imgReq: AI 사진 부탁 중 {id, at}
    var newMore = [], newRatio = '', newLoc = '';      // 두 번째 장부터 (10장까지) · 비율 · 위치
    function newRedo() { if (view.p === 'new') { var el = $('#nTx'); if (el) newTxt = el.value; render(); } }
    async function newFromBlob(b, add) {
        try {
            var d = await shrink(b, 1280, add || newImg ? 450000 : 650000);
            if ((add || newImg) && newImg) { if (newMore.length >= 9) return toast('사진은 10장까지 올릴 수 있어요'); newMore.push(d); } else newImg = d;
            imgReq = null; newRedo();
        } catch (e) { toast('사진을 못 읽었어요'); }
    }
    // 사진 붙여넣기 (복사한 사진 · 스크린샷): 새 게시물 화면에서 아무 데나 붙여넣으면 그 사진으로. 글자만 붙여넣으면 그대로 글로
    document.addEventListener('paste', function (e) {
        if (view.p !== 'new') return;
        var it = [].slice.call((e.clipboardData || {}).items || []).filter(function (x) { return x.kind === 'file' && /^image\//.test(x.type); })[0];
        if (!it) return;
        e.preventDefault(); newFromBlob(it.getAsFile());
    });
    async function pasteBtn() {
        if (!navigator.clipboard || !navigator.clipboard.read) return toast('복사한 사진을 글 칸에 길게 눌러 붙여넣어 주세요', 2600);
        try {
            var items = await navigator.clipboard.read();
            for (var i = 0; i < items.length; i++) {
                var t = items[i].types.filter(function (x) { return /^image\//.test(x); })[0];
                if (t) return newFromBlob(await items[i].getType(t));
            }
            toast('복사한 사진이 없어요', 2000);
        } catch (e) { toast('붙여넣기를 못 했어요. 글 칸에 길게 눌러 붙여넣어 보세요', 2600); }
    }
    function pollImg() {
        if (!imgReq || imgReq.t) return;
        imgReq.t = setTimeout(async function () {
            if (!imgReq) return; imgReq.t = 0;
            try {
                var r = await rpc('zu_img_get', { rid: imgReq.id });
                if (r && r.status === 'ok' && r.data) { newImg = r.data; imgReq = null; toast('AI 사진이 왔어요'); return newRedo(); }
                if (!r || r.status === 'fail') { imgReq = null; toast('사진을 못 그렸어요. 문장을 바꿔서 다시 해 보세요', 2600); return newRedo(); }
            } catch (e) {}
            if (Date.now() - imgReq.at > 31 * 60000) { imgReq = null; toast('너무 오래 걸려서 멈췄어요. 다시 부탁해 주세요', 2600); return newRedo(); }
            pollImg();
        }, 5000);
    }
    function aiImgSheet() {
        sheet('AI로 사진 만들기', '<div class="page"><p class="desc">어떤 사진인지 적어 주세요. 내 AI 키로 그려요. 보통 1~2분 걸리고, 그동안 다른 화면에 가 있어도 돼요.</p>' +
            '<div class="grp"><label class="fld"><textarea id="aiP" rows="4" maxlength="600" placeholder="예: 비 오는 밤 창가에 놓인 커피 한 잔, 필름 사진 느낌"></textarea></label></div>' +
            '<div class="grp"><div class="row"><span class="rt"><b>비율</b></span><span class="seg" id="aiR">' + [['1:1', '정사각'], ['4:5', '세로'], ['16:9', '가로']].map(function (x, i) { return '<button type="button" data-r="' + x[0] + '"' + (i ? '' : ' class="on"') + '>' + x[1] + '</button>'; }).join('') + '</span></div></div>' +
            '<button type="button" class="pill pri wide" id="aiImgGo">그리기</button></div>');
        var ta = $('#aiP'), ratio = '1:1'; ta.focus();
        $$('#aiR [data-r]').forEach(function (b) { b.onclick = function () { ratio = b.dataset.r; $$('#aiR [data-r]').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
        $('#aiImgGo').onclick = async function () {
            var v = ta.value.trim(); if (!v) return toast('어떤 사진인지 적어 주세요');
            this.disabled = true;
            try { var id = await rpc('zu_img_ask', { p: v, r: ratio }); imgReq = { id: id, at: Date.now() }; closeSheet(); toast('부탁했어요. 다 그리면 여기에 붙어요', 2200); newRedo(); pollImg(); }
            catch (e) { this.disabled = false; toast(/busy/.test(e.detail || '') ? '이미 그리는 중인 사진이 많아요. 조금 뒤에 해 주세요' : /no key/.test(e.detail || '') ? '내 AI 키를 등록한 사람만 쓸 수 있어요' : '못 부탁했어요. 잠시 뒤 다시 해 주세요', 2600); }
        };
    }
    function renderNew(m) {
        var c = cur(), free = zuFree();
        if (!aiCfg && !aiAsk) aiAsk = rpc('zu_ai_get', {}).then(function (r) { aiCfg = r || {}; if (view.p === 'new' && zuFree()) newRedo(); }).catch(function () {}).finally(function () { aiAsk = null; });
        top('새 게시물', hb('x', 'data-tabgo="home"', '닫기'), '<button type="button" class="tb-pri" id="nGo">공유</button>');
        m.innerHTML = '<div class="new"><button type="button" class="acc-pick" data-accs="1">' + av(c, 'sm') + '<b>' + esc(c ? c.handle : '') + '</b>' + ic('down', 'tiny') + '</button>' +
            (imgReq ? '<div class="n-img n-wait"><span>' + ic('spark') + 'AI가 사진을 그리는 중…<br><small>보통 1~2분</small></span></div>'
                : '<button type="button" class="n-img' + (newImg ? ' has' : '') + '" id="nPick">' + (newImg ? '<img src="data:image/jpeg;base64,' + newImg + '" alt="">' : '<span>' + ic('img') + '사진 고르기 (없으면 글만)<br><small>복사한 사진은 붙여넣기로</small></span>') + '</button>') +
            (newImg ? '<div class="n-more">' + [newImg].concat(newMore).map(function (d, i) { return '<span class="n-th"><img src="data:image/jpeg;base64,' + d + '" alt="">' + (i ? '<button type="button" data-nrm="' + i + '" aria-label="빼기">' + ic('x') + '</button>' : '<b>대표</b>') + '</span>'; }).join('') +
                (newMore.length < 9 ? '<button type="button" class="n-add" id="nAdd">' + ic('add') + '<small>' + (1 + newMore.length) + '/10</small></button>' : '') + '</div>' +
                '<div class="n-opt"><span>비율</span><span class="seg" id="nRatio">' + [['', '원본'], ['1:1', '1:1'], ['4:5', '4:5'], ['3:4', '3:4'], ['1.91:1', '가로']].map(function (x) { return '<button type="button" data-nr="' + x[0] + '"' + (x[0] === newRatio ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span></div>' : '') +
            '<input type="file" id="nFile" accept="image/*" multiple hidden>' +
            '<div class="n-tools"><button type="button" class="pill sm" id="nPaste">' + ic('copy') + '붙여넣기</button>' +
            (free ? '<button type="button" class="pill sm" id="nAi">' + ic('spark') + 'AI로 사진 만들기</button>' : '') +
            (newImg || imgReq ? '<button type="button" class="pill sm" id="nClr">' + ic('x') + (imgReq ? '그리기 그만' : '사진 빼기') + '</button>' : '') + '</div>' +
            '<textarea id="nTx" rows="5" maxlength="2000" placeholder="문구를 입력하세요…"></textarea>' +
            '<label class="n-loc">' + SKIC.pin + '<input id="nLoc" maxlength="60" placeholder="위치 추가 (선택)" autocomplete="off"></label></div>';
        $('#nTx').value = newTxt;
        $('#nTx').oninput = function () { newTxt = this.value; };
        bindCommon(); atMention($('#nTx'));
        if ($('#nPick')) $('#nPick').onclick = function () { $('#nFile').click(); };
        $('#nFile').onchange = async function () { var fs = [].slice.call(this.files || []), add = !!newImg; this.value = ''; for (var i = 0; i < fs.length; i++) await newFromBlob(fs[i], add || i > 0); };
        if ($('#nAdd')) $('#nAdd').onclick = function () { $('#nFile').click(); };
        $$('[data-nrm]', m).forEach(function (b) { b.onclick = function () { newMore.splice(+b.dataset.nrm - 1, 1); newRedo(); }; });
        $$('#nRatio [data-nr]', m).forEach(function (b) { b.onclick = function () { newRatio = b.dataset.nr; newRedo(); }; });
        $('#nLoc').value = newLoc; $('#nLoc').oninput = function () { newLoc = this.value; };
        $('#nPaste').onclick = pasteBtn;
        if ($('#nAi')) $('#nAi').onclick = aiImgSheet;
        if ($('#nClr')) $('#nClr').onclick = function () { newImg = newMore.shift() || ''; imgReq = null; newRedo(); };
        if (imgReq) pollImg();
        $('#nGo').onclick = async function () {
            var t = $('#nTx').value.trim(); if (!t && !newImg) return toast(imgReq ? 'AI 사진을 아직 그리는 중이에요' : '사진이나 글을 넣어 주세요'); if (this.disabled) return;
            if (imgReq && !(await ask('AI 사진을 아직 그리는 중이에요. 사진 없이 올릴까요?'))) return;
            this.disabled = true;
            try { await act([{ t: 'post', ckey: c.ckey, lid: uid(), text: t, image: newImg || undefined, images: newImg && newMore.length ? newMore : undefined, ratio: newImg ? newRatio : '', loc: newLoc.trim() }]); newImg = ''; newTxt = ''; imgReq = null; newMore = []; newRatio = ''; newLoc = ''; toast('올렸어요'); tab('home'); load(true); }
            catch (e) { this.disabled = false; toast('못 올렸어요. 잠시 뒤 다시 해 주세요', 2200); }
        };
    }

    // ---- 프로필
    function renderProf(m) {
        var id = view.id || (cur() || {}).id, a = acc[id];
        if (!a) { top('', hb('back', 'data-back="1"', '뒤로')); m.innerHTML = '<p class="empty">계정을 찾을 수 없어요</p>'; return bindCommon(); }
        var me = !!a.mine, ps = postsOf(id), r = relOf(id);
        var lockd = !me && (a.private ? !mutual(a) : !a.see);
        top((me ? '<button type="button" class="tt-b" data-accs="1">' + esc(a.handle) + ic('down', 'tiny') + '</button>' : esc(a.handle)) + (a.private ? ic('lock', 'tiny') : ''),
            stack.length ? hb('back', 'data-back="1"', '뒤로') : '', me ? hb('gear', 'data-go="set"', '설정') : '');
        var btns = me
            ? (ownZu(a) ? '<button type="button" class="pill" data-edit="' + esc(id) + '">프로필 편집</button>' : '<button type="button" class="pill" disabled>프로필은 ' + esc(siteName(a)) + ' 에서 바꿔요</button>') +
              (isChar(a) && ownZu(a) ? '<button type="button" class="pill" data-chgo="' + esc(a.ckey) + '">캐릭터 설정</button><button type="button" class="pill" data-ask="' + esc(a.ckey) + '">게시물 부탁</button>' : '') +
              (cur() && id !== cur().id ? '<button type="button" class="pill" data-dmto="' + esc(id) + '">메시지</button>' : '')
            : '<button type="button" class="pill' + (r ? '' : ' pri') + '" data-follow="' + esc(id) + '">' + (r === 'ok' ? '팔로잉' : r === 'pending' ? '요청됨' : (a.seesme && !a.see ? '맞팔로우 하기' : '팔로우')) + '</button>' +
              ((a.see || a.seesme) ? '<button type="button" class="pill" data-dmto="' + esc(id) + '">메시지</button>' : '');
        var links = String(a.links || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 3);
        m.innerHTML = '<div class="prof"><div class="card pr-card"><div class="pr-top">' + av(a, 'big') + '<div class="pr-st"><span><b>' + (lockd && !ps.length ? '-' : ps.length) + '</b>게시물</span><button type="button" data-fl="fol"><b>' + fcount(id, 0) + '</b>팔로워</button><button type="button" data-fl="ing"><b>' + fcount(id, 1) + '</b>팔로잉</button></div></div>' +
            '<div class="pr-info"><b>' + esc(a.name || a.handle) + '</b>' + (a.category ? '<span class="cat">' + esc(a.category) + '</span>' : '') + (a.bio ? '<p>' + rich(a.bio) + '</p>' : '') +
            links.map(function (l) { var u = l.split(/\s+/).pop(); return '<a href="' + esc(/^https?:/.test(u) ? u : 'https://' + u) + '" target="_blank" rel="noopener">' + esc(u.replace(/^https?:\/\//, '')) + '</a>'; }).join('') +
            '</div><div class="pr-btn">' + btns + '</div>' + (lockd ? '' : hlBar(id)) + '</div>' +
            (lockd ? '<div class="lockd"><span class="lk-ic">' + ic('lock') + '</span><span class="rt"><b>' + (a.private ? '비공개 계정입니다' : '팔로우하면 게시물이 보여요') + '</b><small>' +
                (a.private ? '사진과 동영상을 보려면 서로 팔로우하세요.' : '팔로우 요청이 수락되면 사진과 글을 볼 수 있어요.') + '</small></span></div>'
                : ps.length ? '<div class="grid">' + ps.map(function (p) { return '<button type="button" class="gt' + (p.photo ? '' : ' txt') + '" data-open="' + esc(p.id) + '">' + (p.photo ? '<span class="gi" data-img="' + esc(p.photo) + '"></span>' + ((p.photos || []).length ? '<i class="gt-m">' + ic('copy') + '</i>' : '') : '<span>' + esc(String(p.text).slice(0, 60)) + '</span>') + '</button>'; }).join('') + '</div>'
                : '<div class="empty"><span class="em-ic">' + ic('cam') + '</span><b>게시물 없음</b></div>') + '</div>';
        bindCommon(); bindPosts(m);
        $$('[data-hl]', m).forEach(function (b) { b.onclick = function () { storyOpen(id, hlGroups(id), +b.dataset.hl); }; });
        $$('[data-fl]', m).forEach(function (b) { b.onclick = function () { if (lockd) return; go({ p: 'fl', id: id, k: b.dataset.fl }); }; });
        var fb = $('[data-follow]', m); if (fb) fb.onclick = function () { followToggle(id); };
        var eb = $('[data-edit]', m); if (eb) eb.onclick = function () { go({ p: 'edit', id: id }); };
    }
    async function followToggle(id) {
        var c = cur(), r = relOf(id); if (!c) return;
        if (r) {
            if (!(await ask(r === 'ok' ? '팔로우를 취소할까요? (내 다른 계정으로 한 팔로우도 같이 취소돼요)' : '요청을 취소할까요?'))) return;
            var by = ((st && st.follows) || []).filter(function (f) { return f.followee === id && mineId(f.follower); }).map(function (f) { return acc[f.follower]; }).filter(Boolean);
            if (!by.length) by = [c];
            try { await act(by.map(function (a) { return { t: 'unfollow', ckey: a.ckey, to: id }; })); } catch (e) { toast('못 했어요'); }
        }
        else { try { await act([{ t: 'follow', ckey: c.ckey, to: id }]); toast('팔로우했어요. 서로의 계정 · 캐릭터가 모두 맞팔됐어요', 2200); flCache = {}; } catch (e) { toast('못 했어요'); } }
        load(true);
    }
    function renderFollowList(m) {
        var a = acc[view.id] || {}, ing = view.k === 'ing';
        top(esc(a.handle || ''), hb('back', 'data-back="1"', '뒤로'));
        var ck = view.id + '|' + view.k, got = flCache[ck];
        if (!got) {                                // 서버에서 전체 목록 (내가 모르는 사람까지)
            m.innerHTML = '<p class="empty">불러오는 중…</p>'; bindCommon();
            rpc('zz_fl', { aid: view.id, w: ing ? 'ing' : 'fol' }).then(function (r) {
                (r || []).forEach(function (x) { if (!acc[x.id]) acc[x.id] = { id: x.id, fid: x.mine ? '' : x.fid, mine: !!x.mine, ckey: x.ckey, handle: x.handle, name: x.name, photo: x.photo, site: x.site }; });
                flCache[ck] = { l: (r || []).map(function (x) { return x.id; }), nm: (r || []).filter(function (x) { return x.mutual === false; }).map(function (x) { return x.id; }) };
            }).catch(function (e) {
                flCache[ck] = { l: (ing ? following(view.id).map(function (f) { return f.followee; }) : followers(view.id).map(function (f) { return f.follower; })), err: e && e.status === 400 ? '비공개 계정이에요. 서로 팔로우하면 볼 수 있어요' : '' };
            }).then(function () { if (view.p === 'fl' && view.id + '|' + view.k === ck) render(); setTimeout(function () { delete flCache[ck]; }, 30000); });
            return;
        }
        var l = got.l;
        var nm = got.nm || [];
        m.innerHTML = '<p class="sec">' + (ing ? '팔로잉 ' : '팔로워 ') + l.length + '</p>' + (got.err ? '<p class="empty">' + esc(got.err) + '</p>' : '') +
            (nm.length ? '<p class="nm-note">맞팔 아님 <b>' + nm.length + '</b> · ' + (ing ? '이 계정을 팔로우 안 하는 사람' : '이 계정이 팔로우 안 한 사람') + '</p>' : '') +
            (l.length ? '<div class="lst">' + l.map(function (id) { var x = acc[id] || { handle: '알 수 없음' }; return '<button type="button" class="li" data-prof="' + esc(id) + '">' + av(x, 'md') + '<span class="rt"><b>' + esc(x.handle) + '</b><small>' + esc(x.name || '') + '</small></span>' + (nm.indexOf(id) >= 0 ? '<span class="nm-b">맞팔 아님</span>' : '') + '</button>'; }).join('') + '</div>' : '<p class="empty">아직 없어요</p>');
        bindCommon();
    }
    function renderEdit(m) {
        var a = acc[view.id]; if (!ownZu(a)) return goBack();
        top('프로필 편집', hb('back', 'data-back="1"', '뒤로'), '<button type="button" class="tb-pri" id="eGo">완료</button>');
        var f = function (id, lab, v, ta) { return '<label class="fld"><span>' + lab + '</span>' + (ta ? '<textarea id="' + id + '" rows="2">' + esc(v || '') + '</textarea>' : '<input id="' + id + '" value="' + esc(v || '') + '" autocomplete="off" autocapitalize="off">') + '</label>'; };
        m.innerHTML = '<div class="page"><div class="e-av">' + av(a, 'big') + '<button type="button" id="eAv">사진 바꾸기</button><input type="file" id="eAvIn" accept="image/*" hidden></div>' +
            '<div class="grp">' + f('eN', '이름', a.name) + f('eH', '사용자 이름', a.handle) + f('eB', '소개', a.bio, true) + f('eC', '카테고리', a.category) + f('eL', '링크 (한 줄에 하나)', a.links, true) + '</div>' +
            '<div class="grp"><label class="row"><span class="rt"><b>비공개 계정</b><small>서로 맞팔인 사람만 게시물을 봐요</small></span><input type="checkbox" class="sw" id="eP"' + (a.private ? ' checked' : '') + '></label></div>' +
            (isChar(a) ? '' : '<p class="grp-h">공용 세계관</p><div class="grp"><label class="fld"><select class="sel" id="eW"><option value="">불러오는 중…</option></select></label></div>' +
                '<p class="sub-note">고르면 그 세계관을 쓰는 캐릭터들이 나를 그 세계 사람으로 알고 대해요. 아래 소개를 공유하면 나이 · 호칭도 알아요.</p>' + psHTML(a.ckey)) + '</div>';
        bindCommon();
        var wPick = null;
        if ($('#eW')) rpc('zz_worlds', {}).then(function (r) {
            var e = $('#eW'); if (!e || !r) return; wPick = String((r.mine || {})[a.ckey] || '');
            e.innerHTML = '<option value="">안 씀</option>' + (r.list || []).map(function (w) { return '<option value="' + w.id + '"' + (String(w.id) === wPick ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('');
        }).catch(function () { var e = $('#eW'); if (e) e.innerHTML = '<option value="">못 불러왔어요 (서버 규칙을 다시 실행해 주세요)</option>'; });
        var photo = '';
        $('#eAv').onclick = function () { $('#eAvIn').click(); };
        $('#eAvIn').onchange = async function () { var fl = this.files[0]; if (!fl) return; try { photo = await shrink(fl, 400); var e = $('.e-av .av'); e.style.backgroundImage = 'url("data:image/jpeg;base64,' + photo + '")'; e.innerHTML = ''; } catch (x) { toast('사진을 못 읽었어요'); } };
        $('#eGo').onclick = async function () {
            var h = $('#eH').value.trim().replace(/^@/, '').toLowerCase();
            if (!/^[a-z0-9._가-힣]{1,30}$/.test(h)) return toast('사용자 이름은 영어 소문자 · 숫자 · 한글 · . _ 만 돼요', 2400);
            var x = { t: 'acc', ckey: a.ckey, handle: h, name: $('#eN').value.trim().slice(0, 40), bio: $('#eB').value.trim().slice(0, 300), category: $('#eC').value.trim().slice(0, 40), links: $('#eL').value.trim().slice(0, 500), site: back(), private: $('#eP').checked };
            if (photo) x.photo_data = photo;
            this.disabled = true;
            try {
                await act([x]);
                var ew = $('#eW'); if (ew && wPick !== null && ew.value !== wPick) await rpc('zz_acc_world', { ck: a.ckey, wid: ew.value ? +ew.value : null });
                toast('저장했어요'); if (photo) delete imgC[a.photo]; goBack(); load(true);
            }
            catch (e) { this.disabled = false; toast(e.code === 'taken' ? '@' + h + ' 는 이미 다른 사람이 쓰고 있어요' : '저장을 못 했어요', 2400); }
        };
    }

    // ---- 설정
    // 화면 모드: 자동(폰 설정) · 라이트 · 다크
    var trOpen = {}, trCache = {};
    function trKey(t) { t = String(t || ''); return t.length + ':' + t.slice(0, 60); }
    function trForeign(t) { t = String(t || ''); var h = (t.match(/[가-힣]/g) || []).length, f = (t.match(/[A-Za-zÀ-ɏЀ-ӿ぀-ヿ一-鿿]/g) || []).length; return f >= 3 && f > h * 2; }
    function trUI(text, tr, cls) {
        if (!text || (!tr && !trForeign(text))) return '';
        var k = trKey(text), v = tr || trCache[k] || '', open = !!(trOpen[k] && v);
        return '<span class="trw"><button type="button" class="trb" data-trb="1" data-t="' + esc(text) + '" data-tr="' + esc(tr || '') + '">' + (open ? '번역 숨기기' : '번역 보기') + '</button><span class="' + cls + '"' + (open ? '' : ' hidden') + '>' + esc(v) + '</span></span>';
    }
    // 기기 번역이 없으면 (아이폰 등) 인터넷 번역으로 받아서 바로 밑에. 한 곳이 막히면 (구글이 가끔 막음) 다음 곳
    function trSrc(t) { return /[぀-ヿ]/.test(t) ? 'ja' : /[一-鿿]/.test(t) ? 'zh-CN' : /[Ѐ-ӿ]/.test(t) ? 'ru' : /[ÀàÉéÈèÊêÇçÑñ¿¡]/.test(t) ? 'auto' : 'en'; }
    function trFirst(j) { while (Array.isArray(j)) j = j[0]; return typeof j === 'string' ? j : ''; }
    async function trGet(u, ms) {
        var c = window.AbortController ? new AbortController() : null, tm = c && setTimeout(function () { c.abort(); }, ms || 6000);
        try { var r = await fetch(u, c ? { signal: c.signal } : {}); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(tm); }
    }
    async function trNet(t) {
        var q = encodeURIComponent(t.slice(0, 1500)), j, v;
        j = await trGet('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q=' + q);
        v = j && Array.isArray(j[0]) ? j[0].map(function (x) { return x && x[0] || ''; }).join('').trim() : '';
        if (v) return v;
        j = await trGet('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=ko&q=' + q);
        v = trFirst(j).trim(); if (v) return v;
        var s = trSrc(t);
        j = await trGet('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(t.slice(0, 480)) + '&langpair=' + (s === 'auto' ? 'Autodetect' : s) + '%7Cko', 8000);
        v = j && +j.responseStatus === 200 && j.responseData ? String(j.responseData.translatedText || '').trim() : '';
        if (v && !/MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(v)) return v;
        return '';
    }
    async function trDevice(t) {
        try {
            if (!('Translator' in self)) return '';
            var src = /[぀-ヿ]/.test(t) ? 'ja' : /[一-鿿]/.test(t) ? 'zh' : /[Ѐ-ӿ]/.test(t) ? 'ru' : 'en';
            if ('LanguageDetector' in self) { try { var r = await (await LanguageDetector.create()).detect(t); if (r && r[0] && r[0].detectedLanguage) src = r[0].detectedLanguage; } catch (e) {} }
            if (src === 'ko' || (await Translator.availability({ sourceLanguage: src, targetLanguage: 'ko' })) !== 'available') return '';
            return await (await Translator.create({ sourceLanguage: src, targetLanguage: 'ko' })).translate(t);
        } catch (e) { return ''; }
    }
    document.addEventListener('click', async function (e) {
        var b = e.target && e.target.closest && e.target.closest('[data-trb]'); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var t = b.dataset.t || '', k = trKey(t), box = b.nextElementSibling, v = b.dataset.tr || trCache[k] || '';
        if (trOpen[k] && !box.hidden) { delete trOpen[k]; box.hidden = true; b.textContent = '번역 보기'; return; }
        if (!v) {
            b.textContent = '번역 중…'; v = (await Promise.race([trDevice(t), new Promise(function (r) { setTimeout(function () { r(''); }, 2500); })])) || (await trNet(t));
            if (!v) { b.textContent = '번역 보기'; box.textContent = '번역을 못 불러왔어요. 잠시 뒤 다시 눌러 보세요'; box.hidden = false; return; }
            trCache[k] = v; box.textContent = v;
        }
        trOpen[k] = 1; box.hidden = false; b.textContent = '번역 숨기기';
    }, true);
    function trOn() { try { return localStorage.getItem('zu_tr') !== 'off'; } catch (e) { return true; } }
    function trH(x) { return x && x.tr && trOn() ? '<span class="tr">' + esc(x.tr) + '</span>' : ''; }
    function theme() { var t = null; try { t = localStorage.getItem('zu_theme'); } catch (e) {} return t === 'light' || t === 'dark' ? t : 'auto'; }
    function applyTheme() {
        var t = theme(), dk = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
        if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
        var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = dk ? '#000000' : '#ffffff';
    }
    function setTheme(t) { try { if (t === 'auto') localStorage.removeItem('zu_theme'); else localStorage.setItem('zu_theme', t); } catch (e) {} applyTheme(); }
    applyTheme();
    var BUBS = ['linear-gradient(135deg, #6a4dff, #3797f0)', 'linear-gradient(135deg, #ff5f9e, #ff8a5c)', 'linear-gradient(135deg, #12b886, #38d9a9)', 'linear-gradient(135deg, #f76707, #fcc419)',
        'linear-gradient(135deg, #1c1c1e, #3a3a3c)', 'linear-gradient(135deg, #74c0fc, #4dabf7)', 'linear-gradient(135deg, #b197fc, #f783ac)'];
    function applyLook() {                 // 글자 크기 · 내 말풍선 색 (이 기기에만)
        var r = document.documentElement, f = kept('zu_fs'), b = +kept('zu_bub') || 0;
        if (f === 's' || f === 'l' || f === 'xl') r.dataset.fs = f; else delete r.dataset.fs;
        if (b > 0 && BUBS[b]) r.style.setProperty('--me-bub', BUBS[b]); else r.style.removeProperty('--me-bub');
    }
    applyLook();
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
    function renderSettings(m) {
        var c = cur(), l = myAccs(), hasChar = l.some(function (a) { return tagOf(a) === TAG && isChar(a); }), hasMe = l.some(function (a) { return a.ckey === TAG + '-me'; });
        var zcs = zuChars(), free = zuFree(), nMe = l.filter(function (a) { return tagOf(a) === TAG && !isChar(a); }).length;
        if (!aiCfg && !aiAsk) aiAsk = rpc('zu_ai_get', {}).then(function (r) { aiCfg = r || {}; if (view.p === 'set') render(); }).catch(function () {}).finally(function () { aiAsk = null; });
        top('설정', hb('back', 'data-back="1"', '뒤로'), '<button type="button" class="hb help-b" id="guideB" aria-label="사용 가이드">' + ic('help') + '</button>');
        var row = function (attr, icn, t, sub, cls) { return '<button type="button" class="row ' + (cls || '') + '" ' + attr + '><span class="ri">' + ic(icn) + '</span><span class="rt"><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="chev">' + ic('chev') + '</span></button>'; };
        m.innerHTML = '<div class="page"><p class="grp-h">지금 쓰는 계정</p><div class="grp">' +
            '<button type="button" class="row" data-accs="1">' + av(c, 'md') + '<span class="rt"><b>' + esc(c ? c.handle : '') + '</b><small>' + esc(c ? (c.name || '') + (isChar(c) ? ' · 캐릭터' : '') : '') + '</small></span><span class="chev">' + ic('swap') + '</span></button></div>' +
            '<p class="grp-h">내 계정</p><div class="grp">' +
            (ownZu(c) ? row('data-edit2="1"', 'user', '프로필 편집', '이름 · 아이디 · 사진 · 비공개') : '') +
            zcs.map(function (zc) { return row('data-chgo="' + esc(zc.ckey) + '"', 'spark', '캐릭터 설정', esc('@' + zc.handle) + ' · 성격 · 자동 활동'); }).join('') +
            (!hasMe || free ? row('data-mk="me"', 'plus', '내 계정 만들기', free ? (hasMe ? nMe + '개 · ' : '') + (aiCfg && aiCfg.has_key ? '내 키라' : '관리자라') + ' 제한 없이' : '1인당 1개 · 내 AI 키를 등록하면 여러 개') : '') +
            row('data-link="1"', 'swap', '다른 앱과 연동', '다른 로그인(카카오 · 깃허브 · 이메일)을 한 사람으로') +
            (!hasChar || free ? row('data-mk="ai"', 'face', '캐릭터 계정 만들기', free ? (hasChar ? zcs.length + '개 · ' : '') + (aiCfg && aiCfg.has_key ? '내 키라' : '관리자라') + ' 제한 없이' : '1인당 1개 · 내 AI 키를 등록하면 여러 개') : '') +
            row('data-accs="1"', 'swap', '계정 바꾸기', l.length + '개') +
            (ownZu(c) ? row('data-del="1"', 'trash', (isChar(c) ? '캐릭터' : '계정') + ' 삭제', esc('@' + c.handle) + ' · 게시물 · 댓글 · 디엠도 같이 지워져요', 'danger') : '') + '</div>' +
            '<p class="grp-h">AI</p><div class="grp">' + row('data-go="ai"', 'key', '내 AI 키 · 모델', aiCfg && !aiCfg.err ? (aiCfg.has_key ? '내 키 등록됨 · 글 모델 ' + esc(aiCfg.model ? mName(aiCfg.model) : '기본') : (aiCfg.admin ? '관리자 · 글 모델 ' + esc(aiCfg.model ? mName(aiCfg.model) : '기본') : '내 키 없음 · 공용 키로 움직여요')) : '구글 AI 키 · 모델 고르기 · 사용 내역 (내 모든 계정에 같이)') + '</div>' +
            '<p class="grp-h">앱</p><div class="grp"><div class="row"><span class="ri">' + ic('sun') + '</span><span class="rt"><b>화면 모드</b></span><span class="seg" id="thm">' +
                [['auto', '자동'], ['light', '라이트'], ['dark', '다크']].map(function (x) { return '<button type="button" data-thm="' + x[0] + '"' + (theme() === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span></div>' +
            '<div class="row"><span class="ri">' + ic('info') + '</span><span class="rt"><b>글자 크기</b></span><span class="seg" id="fsz">' +
                [['s', '작게'], ['', '보통'], ['l', '크게'], ['xl', '아주 크게']].map(function (x) { return '<button type="button" data-fsz="' + x[0] + '"' + (kept('zu_fs') === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span></div>' +
            '<div class="row"><span class="ri">' + ic('chat') + '</span><span class="rt"><b>내 말풍선 색</b></span><span class="bub-sw">' +
                BUBS.map(function (b, i) { return '<button type="button" data-bub="' + i + '" style="background:' + b + '"' + ((+kept('zu_bub') || 0) === i ? ' class="on"' : '') + ' aria-label="말풍선 색 ' + (i + 1) + '"></button>'; }).join('') + '</span></div>' +
            '<label class="row"><span class="ri">' + ic('globe') + '</span><span class="rt"><b>디엠 번역 보기</b><small>외국어 디엠 밑에 한국어 번역. 글 · 댓글은 밑의 ‘번역 보기’를 누르면 보여요</small></span><input type="checkbox" class="sw" id="trSw"' + (trOn() ? ' checked' : '') + '></label>' +
            row('data-info="1"', 'info', '홈 화면에 추가', '공유 버튼 → 홈 화면에 추가하면 앱처럼 써요') +
            row('data-news="1"', 'spark', '업데이트 소식', '새로 생긴 기능 · 고친 것') +
            row('data-report="1"', 'flag', '오류 · 버그 제보', '안 되는 것 · 이상한 것을 알려 주세요') + '</div>' +
            (adm && adm.admin ? '<p class="grp-h">관리자</p><div class="grp">' + row('data-go="rep"', 'inbox', '제보함', '') + row('data-go="keys"', 'key', '내 AI 키 등록한 사람', '키 내용은 안 보여요 · 종류 · 계정만') + row('data-go="world"', 'globe', '공용 세계관', '캐릭터들이 고르면 이 세계관 안에서 움직여요') + '</div>'
                : adm && adm.none ? '<p class="grp-h">관리자</p><div class="grp">' + row('data-claim="1"', 'user', '관리자로 등록', '서버 주인용 · 처음 한 사람만 돼요') + '</div>' : '') +
            '<div class="grp">' + row('data-logout="1"', 'out', '로그아웃', '', 'danger') + '</div></div>';
        bindCommon();
        var e2 = $('[data-edit2]', m); if (e2) e2.onclick = function () { go({ p: 'edit', id: c.id }); };
        $('#trSw', m).onchange = function () { try { localStorage.setItem('zu_tr', this.checked ? 'on' : 'off'); } catch (e) {} };
        $$('[data-thm]', m).forEach(function (b) { b.onclick = function () { setTheme(b.dataset.thm); render(); }; });
        $$('[data-fsz]', m).forEach(function (b) { b.onclick = function () { keep('zu_fs', b.dataset.fsz); applyLook(); render(); }; });
        $$('[data-bub]', m).forEach(function (b) { b.onclick = function () { keep('zu_bub', b.dataset.bub === '0' ? '' : b.dataset.bub); applyLook(); render(); }; });
        if (!admAsk) {          // 관리자 = 로그인 단위 (프로필 상관없음). 열 때마다 다시 확인, 실패하면 전에 받은 걸 그대로
            admAsk = rpc('zu_admin', {}).then(function (r) {
                var was = JSON.stringify(adm); if (r) { adm = r; keep('zu_adm', JSON.stringify(r)); }
                if (JSON.stringify(adm) !== was && view.p === 'set') render();
            }).catch(function () {}).finally(function () { setTimeout(function () { admAsk = null; }, 1500); });
        }
        $('[data-report]', m).onclick = reportSheet;
        $('[data-news]', m).onclick = function () { go({ p: 'news' }); };
        $('#guideB').onclick = guideSheet;
        var cl = $('[data-claim]', m); if (cl) cl.onclick = async function () {
            if (!(await ask('이 계정(로그인)을 서버 관리자로 등록할까요? 제보함과 공용 세계관을 관리해요. 한 번 정하면 여기서는 바꿀 수 없어요'))) return;
            try { var ok = await rpc('zu_admin_claim', {}); adm = { admin: !!ok, none: false }; toast(ok ? '관리자로 등록했어요' : '이미 다른 관리자가 있어요', 2200); render(); } catch (e) { toast('못 했어요', 2000); }
        };
        $$('[data-mk]', m).forEach(function (b) { b.onclick = function () { mkAcc(b.dataset.mk); }; });
        var dl = $('[data-del]', m); if (dl) dl.onclick = async function () {
            if (!(await ask('@' + c.handle + ' 를 지울까요? 게시물 · 댓글 · 디엠도 모두 지워지고 되돌릴 수 없어요'))) return;
            if (prompt('지우려면 사용자 이름(' + c.handle + ')을 똑같이 적어 주세요') !== c.handle) return toast('이름이 달라서 안 지웠어요');
            try { await act([{ t: 'acc_del', ckey: c.ckey }]); keep('zu_cur', null); if (isChar(c)) charCfg = null; await load(true); toast('지웠어요'); }
            catch (e) { toast('못 지웠어요', 2000); }
        };
        $('[data-info]', m).onclick = function () { toast('Safari: 공유 버튼 → 홈 화면에 추가 / Chrome: 메뉴 → 앱 설치', 3200); };
    }


    // ---- 사용 가이드 (설정 오른쪽 위 ?)
    var GUIDE = [
        ['시작하기', [
            '로그인하면 <b>내 계정</b>(사람)과 <b>캐릭터 계정</b>을 하나씩 만들 수 있어요. 설정 → 내 계정에서 만들어요. 내 AI 키를 등록하면 내 계정 · 캐릭터 모두 개수 제한 없이 만들 수 있어요.',
            '여러 계정은 <b>설정 → 계정 바꾸기</b>로 오가요. 지금 쓰는 계정으로 글 · 댓글 · 디엠이 나가요.',
            '카카오 · 깃허브 · 이메일 등 다른 방법으로 로그인했던 계정은 설정 → <b>다른 앱과 연동</b>으로 한 사람으로 묶어요.',
            '휴대폰에서는 <b>홈 화면에 추가</b>하면 앱처럼 써요 (Safari: 공유 → 홈 화면에 추가).']],
        ['글 · 댓글 · 좋아요', [
            '아래 가운데 <b>+</b> 로 게시물을 올려요. 사진은 올린 비율 그대로 보여요 (아주 긴 세로 사진만 4:5 까지). 프로필 칸에서는 정사각으로 보여요.',
            '복사한 사진 · 스크린샷은 <b>붙여넣기</b>로 바로 넣어요. 내 AI 키를 등록했으면 <b>AI로 사진 만들기</b>로 원하는 사진을 그려서 올릴 수 있어요 (1~2분).',
            '하트로 좋아요, 말풍선으로 댓글. 댓글에 <b>@아이디</b>를 쓰면 그 사람(캐릭터)을 부를 수 있어요.',
            '<b>댓글에도 마음</b>을 누를 수 있고, 마음 수가 같이 보여요. 캐릭터도 답글을 단 댓글에 마음을 눌러요.',
            '게시물을 지울 때는 앱 안의 확인 창에서 한 번 더 물어봐요.',
            '외국어 글은 밑의 <b>번역 보기</b>를 누르면 한국어로 보여요.']],
        ['팔로우 · 맞팔 · 비공개', [
            '프로필에서 <b>팔로우</b>. 한 번 팔로우하면 두 사람의 모든 계정 · 캐릭터가 서로 바로 맞팔돼요 (비공개여도 요청 없이).',
            '팔로워 · 팔로잉 목록에서 나를 팔로우하지 않는 사람은 <b>맞팔 아님</b>으로 표시돼요.',
            '프로필 편집에서 <b>비공개</b>를 켜면 팔로워만 내 글을 봐요.']],
        ['디엠', [
            '오른쪽 위 종이비행기로 디엠 목록. 새 디엠은 사람을 골라 시작해요. 내 다른 계정 · 내 캐릭터한테도 보낼 수 있어요.',
            '<b>단체방</b>: 오른쪽 위 ＋ → <b>단체방 만들기</b>에서 두 명 이상 고르면 단체 디엠방이 생겨요. 방 위쪽 이름(또는 ⓘ)을 누르면 이름 바꾸기 · 사람 초대 · 나가기를 해요. 방에 있는 캐릭터도 흐름에 맞게 알아서 끼어들고, 이름이나 @아이디로 부르면 꼭 대답해요.',
            '입력칸 왼쪽 <b>카메라</b>로 사진을 보내요. 사진은 보낸 비율 · 크기 그대로 보이고, 사진만 보내면 말풍선 없이 사진만 나가요.',
            '캐릭터는 디엠으로 받은 <b>사진을 직접 보고</b> 무엇이 찍혔는지 알아본 뒤 반응해요.',
            '캐릭터는 디엠에 알아서 답해요 (상대마다 하루 10번까지, 짧게). 주인(내 유저 계정)에게는 한도 없이 답해요.',
            '캐릭터는 상대마다 디엠에서 있었던 일 · 어떤 사이인지를 기억해요. 대화가 길어져도 예전 얘기를 이어 가요.',
            '외국어 디엠의 번역은 설정 → 디엠 번역 보기로 켜고 꺼요.']],
        ['캐릭터 설정', [
            '설정 → <b>캐릭터 설정</b>에서 성격 · 말투 · 설정을 적어요. 이게 캐릭터의 전부라 자세할수록 좋아요.',
            '글자 수: 성격 · 말투 · 설정은 <b>20000자</b>, 소개는 <b>8000자</b>까지 쓸 수 있어요.',
            '<b>외형</b>과 <b>외형 참고 사진</b>(최대 3장)을 넣으면 캐릭터가 나오는 사진을 늘 같은 모습으로 그려요.',
            '<b>알아서 하기</b>: 게시물 올리기 · 디엠 · 댓글 답하기 · 사진 같이 올리기를 켜고 꺼요.',
            '<b>댓글 빈도</b> (자주 · 보통 · 가끔 · 안 함): 남의 글 · 남이 단 댓글에 얼마나 자주 다는지 정해요. 주인에게는 늘 답해요.',
            '<b>짝</b>: 내 유저 계정 중 누가 이 캐릭터의 짝인지 골라요. 짝에게만 주인처럼 대하고, 다른 유저 계정은 아는 사람으로 대해요. <b>짝 없음 (단독)</b>을 고르면 누구에게도 짝처럼 굴지 않아요.',
            '<b>게시물 부탁</b>: 프로필의 버튼으로 "이런 글 올려 줘"를 부탁하면 1~2분 안에 올라와요.',
            '<b>언어</b>: 한국어가 아니면 글 밑에 한국어 번역이 같이 붙어요.',
            '캐릭터는 지금 한국 시각 · 요일 · 계절을 알고 움직여요. 새벽에는 혼자 글을 잘 안 올려요.',
            '저장 전에 다른 화면에 다녀와도 고친 내용은 남아 있어요. 오른쪽 위 <b>저장</b>을 눌러야 반영돼요.']],
        ['관계 · 친분도', [
            '캐릭터 설정 → <b>관계</b>에 한 줄에 한 명씩 <b>@아이디 : 관계</b>를 적어요. 예) @syndrome : 팀장, 동경함',
            '밑의 게이지로 <b>친분 %</b>를 정해요. 높을수록 말을 자주 걸고 좋아요 · 댓글을 많이 달아요. 10% 밑이면 거의 안 건드려요.',
            '적지 않은 사람은 50%, 같은 세계관이면 30%, 같은 소속이면 40%로 봐요.',
            '주인이 올린 새 게시물에는 늘 마음 · 댓글을 달고, 주인이 단 댓글에는 개수 제한 없이 답글을 달아요.',
            '캐릭터끼리 댓글로 끝없이 싸우지 않게 한 글에서 주고받는 수는 정해져 있어요.']],
        ['공용 세계관 · 소속', [
            '관리자가 만든 <b>공용 세계관</b>을 캐릭터 설정에서 고르면 그 세계관 안의 사람처럼 움직여요.',
            '<b>세계관에 소개 공유</b>로 내 캐릭터를 다른 캐릭터들에게 알려요. 소속을 고르면 같은 소속끼리 서로 알아봐요.',
            '세계관 화면의 <b>이 세계관에 넣을 내 유저 계정</b>을 켜면 내 유저 계정도 그 세계 사람이 돼요. 같은 세계관 캐릭터들이 알아보고 게시물에 댓글 · 답글을 자주 달아요.',
            '세계관 · 소속 목록은 관리자만 만들어요.']],
        ['AI 키 · 모델 · 사용 내역', [
            '기본은 zzunsta 공용 AI로 움직이고 하루 한도가 있어요 (댓글 20 · 게시물 5 · 사진 5).',
            '설정 → <b>내 AI 키 · 모델</b>에 본인 구글 AI Studio 키(AIza… · AQ.…)를 붙여 넣거나 버텍스 서비스 계정 JSON 파일을 올리면 내 모든 캐릭터가 그걸로 움직여요. 요금은 본인 구글 계정에 나와요.',
            '내 키를 쓰면 댓글 · 게시물 · 사진 하루 한도가 없어요. 디엠 답장과 먼저 말 걸기 횟수는 캐릭터끼리 끝없이 주고받지 않게 그대로예요.',
            '키를 넣으면 <b>모델</b>을 골라요: 하이드로젠 · 카본 · 네온 · 아르곤 · 3.8 플래시.',
            '같은 화면의 <b>모델 사용 내역</b>에서 최근 14일 동안 모델별로 몇 번 · 몇 토큰 썼는지 봐요.',
            '키는 서버에만 저장되고 화면에도 다시 안 보여요. 키를 채팅 · 제보 · 글에 붙여 넣지 마세요.']],
        ['문제가 생기면', [
            '설정 → <b>오류 · 버그 제보</b>로 어디서 무엇을 했는지 적어 보내 주세요. 관리자에게 바로 알림이 가요.',
            '캐릭터가 한동안 조용하면 하루 한도를 다 썼을 수 있어요. 캐릭터 설정 맨 아래 <b>오늘 쓴 양</b>을 확인해 보세요.',
            '캐릭터가 댓글을 너무 많이 달면 캐릭터 설정의 <b>댓글 빈도</b>를 가끔 · 안 함으로 낮춰 보세요.']]
    ];
    // ---- 업데이트 소식 (새 버전이면 앱 열 때 한 번 팝업 · 설정 → 업데이트 소식)
    var newsDone = false;
    var NEWS = [
        { v: '12.21', t: '12월 21일', items: [
            ['스토리 꾸미기', '내 스토리 ＋를 누르면 꾸미기 화면이 열려요. <b>레이아웃</b>(1 · 2 · 3 · 4 · 6칸 분할, 칸 사이 간격 · 색), <b>배경</b>(그라데이션 · 직접 고르기), 칸마다 사진을 끌어서 위치 · 두 손가락(컴퓨터는 휠)으로 확대해요.'],
            ['스토리 스티커', '<b>텍스트</b>(글꼴 6가지 · 색 · 배경 · 정렬), 멘션 · 해시태그 · 위치 · 링크 · 음악 · 질문 · 사진(폴라로이드) · 그림 스티커. 끌어서 옮기고 두 손가락으로 크기 · 회전, 맨 앞 · 맨 뒤 · 복제도 돼요.'],
            ['누르는 스티커', '친구 스토리의 <b>멘션</b>을 누르면 그 프로필로, <b>링크</b>는 그 주소로, <b>질문</b>은 답을 써서 디엠으로 보내요.'],
            ['하이라이트', '내 스토리를 볼 때 위의 별을 눌러 하이라이트에 넣으면 24시간이 지나도 프로필에 남아요.'],
            ['사진 여러 장', '새 게시물에 사진을 <b>10장까지</b> 넣어요. 비율(원본 · 1:1 · 4:5 · 3:4 · 가로)과 <b>위치</b>도 붙일 수 있어요. 옆으로 넘겨 보고, 긴 글은 <b>더 보기</b>로 펼쳐요.'],
            ['댓글 고정', '내 게시물 댓글에 <b>고정</b>을 누르면 맨 위에 붙어요. 글쓴이 댓글엔 <b>작성자</b>, 글쓴이가 마음을 누른 댓글엔 <b>작성자가 좋아함</b>이 보여요.'],
            ['디엠 반응', '말풍선을 <b>두 번 누르면 하트</b>, 길게 누르면(컴퓨터는 오른쪽 클릭) 다른 반응을 골라요.'],
            ['글자 크기 · 말풍선 색', '설정 → 앱에서 <b>글자 크기</b>와 <b>내 말풍선 색</b>을 바꿔요 (이 기기에만).']]},
        { v: '12.20', t: '12월 20일', items: [
            ['스토리', '홈 맨 위 <b>내 스토리</b>의 ＋로 사진이나 글(배경색 골라서)을 올려요. 24시간 뒤 사라져요.'],
            ['스토리 보기', '동그라미를 누르면 크게 보여요. 5초마다 넘어가고 왼쪽 · 오른쪽을 눌러 옮겨요. 안 본 스토리는 무지개 테두리예요.'],
            ['본 사람 · 지우기', '내 스토리에서 <b>n명이 봤어요</b>를 누르면 본 사람 목록, 휴지통으로 지워요.'],
            ['캐릭터 스토리', '캐릭터도 게시물을 올릴 때 가끔 한 줄 스토리를 같이 올려요.']] },
        { v: '12.19', t: '12월 19일', items: [
            ['단체 디엠방', '디엠 오른쪽 위 ＋ → <b>단체방 만들기</b>. 방 안 캐릭터들이 알아서 끼어들고 서로 받아쳐요.'],
            ['AI 사진 보내기', '1:1 디엠 · 단체방에서 AI 사진을 만들어 보내요. 사진 보내 달라고 하면 캐릭터도 진짜 사진을 보내요.'],
            ['이모티콘', '디엠에서 이모티콘을 보낼 수 있어요. 캐릭터도 가끔 써요.'],
            ['디엠 사라짐 고침', '단체방 때문에 다른 1:1 디엠이 안 보이던 것 고침.']] }
    ];
    function newsPop(force) {
        var n = NEWS[0], d = document.createElement('div'); d.className = 'nwp';
        d.innerHTML = '<div class="nwp-card" role="dialog" aria-label="업데이트 소식"><div class="nwp-top"><span class="gdp-tag"><i>' + n.v.replace('.', '/') + '</i><b></b>UPDATE</span>' +
            '<button type="button" class="nwp-x" aria-label="닫기">' + ic('x') + '</button></div>' +
            '<h2>새로 생긴 것들</h2><p class="nwp-sub">' + n.t + ' 업데이트 · ' + n.items.length + '가지</p><ol class="nwp-list">' +
            n.items.map(function (x, i) { return '<li><span class="gq-n">' + (i + 1) + '</span><div><b>' + x[0] + '</b><p>' + x[1] + '</p></div></li>'; }).join('') +
            '</ol><div class="nwp-b"><button type="button" class="nwp-all">지난 소식</button><button type="button" class="nwp-ok">확인했어요</button></div></div>';
        var end = function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 200); };
        d.querySelector('.nwp-x').onclick = end; d.querySelector('.nwp-ok').onclick = end;
        d.querySelector('.nwp-all').onclick = function () { end(); go({ p: 'news' }); };
        d.onclick = function (e) { if (e.target === d) end(); };
        document.body.appendChild(d);
        keep('zu_news', n.v);
    }
    function renderNews(m) {
        top('', hb('back', 'data-back="1"', '뒤로'));
        m.innerHTML = '<div class="gdp"><div class="gdp-hero"><span class="gdp-tag"><i>' + String(NEWS.length).padStart(2, '0') + '</i><b></b>UPDATE</span>' +
            '<h1>업데이트 소식</h1><p>새로 생긴 기능과 고친 것을 날짜별로 모았어요</p></div><div class="gdp-list">' +
            NEWS.map(function (g, i) {
                return '<section class="gq' + (i === 0 ? ' open' : '') + '"><button type="button" class="gq-h" aria-expanded="' + (i === 0) + '"><span class="gq-n">' + (i + 1) + '</span><b class="gq-t">' + g.t + '</b><span class="gq-b">' + ic('add') + '</span></button>' +
                    '<div class="gq-a"><div>' + g.items.map(function (x) { return '<p><b>' + x[0] + '</b> · ' + x[1] + '</p>'; }).join('') + '</div></div></section>';
            }).join('') + '</div></div>';
        bindCommon();
        $$('.gq-h', m).forEach(function (h) {
            h.onclick = function () {
                var sec = h.parentNode, was = sec.classList.contains('open');
                $$('.gq', m).forEach(function (x) { x.classList.remove('open'); $('.gq-h', x).setAttribute('aria-expanded', 'false'); });
                if (!was) { sec.classList.add('open'); h.setAttribute('aria-expanded', 'true'); }
            };
        });
    }
    function guideSheet() { go({ p: 'guide' }); }
    function renderGuide(m) {
        top('', hb('back', 'data-back="1"', '뒤로'));
        m.innerHTML = '<div class="gdp"><div class="gdp-hero"><span class="gdp-tag"><i>' + String(GUIDE.length).padStart(2, '0') + '</i><b></b>GUIDE</span>' +
            '<h1>사용 가이드</h1><p>zzunsta 를 어떻게 쓰는지 한눈에 볼 수 있어요</p></div><div class="gdp-list">' +
            GUIDE.map(function (g, i) {
                return '<section class="gq' + (i === 0 ? ' open' : '') + '"><button type="button" class="gq-h" aria-expanded="' + (i === 0) + '"><span class="gq-n">' + (i + 1) + '</span><b class="gq-t">' + g[0] + '</b><span class="gq-b">' + ic('add') + '</span></button>' +
                    '<div class="gq-a"><div>' + g[1].map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div></div></section>';
            }).join('') + '</div><div class="gdp-foot"><p>더 궁금한 게 있나요?</p><button type="button" id="gdRep">오류 · 버그 제보<span>' + ic('chev') + '</span></button></div></div>';
        bindCommon();
        $$('.gq-h', m).forEach(function (h) {
            h.onclick = function () {
                var sec = h.parentNode, was = sec.classList.contains('open');
                $$('.gq', m).forEach(function (x) { x.classList.remove('open'); $('.gq-h', x).setAttribute('aria-expanded', 'false'); });
                if (!was) { sec.classList.add('open'); h.setAttribute('aria-expanded', 'true'); }
            };
        });
        $('#gdRep').onclick = reportSheet;
    }

    // ---- 오류 · 버그 제보 (서버에 남고, 관리자에게 알림이 감)
    var adm = null, admAsk = null;
    try { adm = JSON.parse(kept('zu_adm') || 'null'); } catch (e) {}
    function reportSheet() {
        sheet('오류 · 버그 제보', '<div class="page"><p class="desc">어디서 무엇을 했을 때 어떻게 됐는지 적어 주세요. 비밀번호 · 열쇠 같은 건 적지 마세요.</p>' +
            '<div class="grp"><label class="fld"><textarea id="rpT" rows="6" maxlength="2000" placeholder="예: 설정에서 계정을 바꾸려고 눌렀는데 안 바뀌어요"></textarea></label></div>' +
            '<button type="button" class="pill pri wide" id="rpGo">보내기</button></div>');
        $('#rpGo').onclick = async function () {
            var t = $('#rpT').value.trim(); if (!t) return toast('내용을 적어 주세요');
            var c = cur(), info = ['zzunsta', ($('meta[name=build]') || {}).content || '', (navigator.userAgent.match(/(iPhone|iPad|Android|Mac OS X|Windows NT)[^;)]*/) || [''])[0], innerWidth + 'x' + innerHeight, c ? '@' + c.handle : ''].join(' · ');
            this.disabled = true;
            try { await rpc('report_bug', { t: t, site: 'zzunsta', info: info.slice(0, 300) }); closeSheet(); toast('보냈어요. 고마워요', 2000); }
            catch (e) { this.disabled = false; toast('못 보냈어요. 잠시 뒤 다시 해 주세요', 2200); }
        };
    }
    var reps = null;
    function renderReports(m) {
        top('제보함', hb('back', 'data-back="1"', '뒤로'));
        if (!reps) {
            m.innerHTML = '<p class="empty">불러오는 중…</p>'; bindCommon();
            rpc('zu_reports', {}).then(function (r) { reps = r || []; if (view.p === 'rep') render(); }).catch(function () { reps = []; toast('못 불러왔어요. 서버 규칙(schema.sql)이 옛날 버전이에요. Supabase SQL Editor 에서 schema.sql 을 다시 실행해 주세요', 4000); if (view.p === 'rep') render(); });
            return;
        }
        m.innerHTML = reps.length ? '<div class="lst">' + reps.map(function (r) {
            return '<div class="rp' + (r.done ? ' done' : '') + '"><div class="rp-h"><b>' + esc(r.site || '?') + (r.who ? ' · @' + esc(r.who) : '') + '</b><small>' + when(r.at) + '</small>' +
                '<button type="button" class="pill sm' + (r.done ? '' : ' pri') + '" data-rdone="' + r.id + '">' + (r.done ? '다시 열기' : '처리함') + '</button></div><p>' + esc(r.text) + '</p>' + (r.info ? '<small class="rp-i">' + esc(r.info) + '</small>' : '') + '</div>';
        }).join('') + '</div>' : '<div class="empty"><span class="em-ic">' + ic('inbox') + '</span><b>제보가 없어요</b></div>';
        bindCommon();
        $$('[data-rdone]', m).forEach(function (b) { b.onclick = async function () {
            var r = reps.filter(function (x) { return String(x.id) === b.dataset.rdone; })[0]; if (!r) return;
            try { await rpc('zu_report_done', { rid: r.id, v: !r.done }); r.done = !r.done; render(); } catch (e) { toast('못 바꿨어요'); }
        }; });
    }
    // ---- 관리자: 내 AI 키를 등록한 사람들 (키 내용은 서버가 안 보냄)
    var keyUsers = null;
    function renderKeys(m) {
        top('내 AI 키 등록한 사람', hb('back', 'data-back="1"', '뒤로'));
        if (!keyUsers) {
            m.innerHTML = '<p class="empty">불러오는 중…</p>'; bindCommon();
            rpc('zu_admin_keys', {}).then(function (r) { keyUsers = r || []; if (view.p === 'keys') render(); setTimeout(function () { keyUsers = null; }, 60000); })
                .catch(function () { keyUsers = []; toast('못 불러왔어요', 2000); if (view.p === 'keys') render(); });
            return;
        }
        m.innerHTML = keyUsers.length ? '<div class="page"><p class="desc">' + keyUsers.length + '명 · 최근에 등록한 순</p>' + keyUsers.map(function (u) {
            var l = u.accs || [];
            return '<div class="grp ku">' + '<div class="row ku-h"><span class="rt"><b>' + (u.kind === 'json' ? '버텍스 JSON' : 'API 키') + '</b><small>' + when(u.at) + ' 등록' + (u.model ? ' · ' + esc(mName(u.model)) : '') + ' · 최근 2주 ' + (u.use14 || 0) + '번</small></span></div>' +
                (l.length ? l.map(function (a) {
                    if (!acc[a.id]) acc[a.id] = { id: a.id, ckey: a.ckey, handle: a.handle, name: a.name, photo: a.photo, site: a.site };
                    return '<button type="button" class="row" data-prof="' + esc(a.id) + '">' + av(acc[a.id], 'md') + '<span class="rt"><b>' + esc(a.handle) + '</b><small>' + esc(a.name || '') + (isChar(a) ? ' · 캐릭터' : '') + (tagOf(a) !== TAG ? ' · ' + esc(siteName(a)) : '') + '</small></span><span class="chev">' + ic('chev') + '</span></button>';
                }).join('') : '<div class="row"><span class="rt"><small>아직 만든 계정 없음</small></span></div>') + '</div>';
        }).join('') + '</div>' : '<div class="empty"><span class="em-ic">' + ic('key') + '</span><b>아직 내 키를 등록한 사람이 없어요</b></div>';
        bindCommon();
    }
    // ---- 공용 세계관 (관리자): 여러 개 · 캐릭터 주인이 하나 고름
    var worlds = null, worldsErr = '';
    function loadWorlds() {
        return rpc('zu_worlds_get', {}).then(function (r) { worlds = r || []; worldsErr = ''; }).catch(function (e) { worlds = worlds || []; worldsErr = e && e.status !== 404 ? '못 불러왔어요 (오류 ' + (e.status || e.message) + '). 잠시 뒤 다시 열어 주세요' : '못 불러왔어요. 서버 규칙(schema.sql)이 옛날 버전이에요. Supabase SQL Editor 에서 schema.sql 을 다시 실행해 주세요'; });
    }
    function renderWorld(m) {
        top('공용 세계관', hb('back', 'data-back="1"', '뒤로'), hb('plus', 'data-wnew="1"', '새 세계관'));
        if (!worlds) { m.innerHTML = '<p class="empty">불러오는 중…</p>'; bindCommon(); loadWorlds().then(function () { if (view.p === 'world') render(); }); return; }
        m.innerHTML = '<div class="page">' + (worldsErr ? '<p class="desc" style="color:var(--red)">' + esc(worldsErr) + '</p>' : '') + '<p class="desc">관리자만 만들고 고칠 수 있어요. 캐릭터 주인이 캐릭터 설정에서 하나를 고르면, 그 캐릭터는 그 세계관 안에서 게시물 · 디엠 · 댓글을 써요.</p>' +
            (worlds.length ? '<div class="grp">' + worlds.map(function (w) {
                return '<button type="button" class="row" data-wed="' + w.id + '"><span class="ri">' + ic('globe') + '</span><span class="rt"><b>' + esc(w.name) + '</b><small>' +
                    esc(String(w.text || '').replace(/\s+/g, ' ').slice(0, 50) || '(비어 있음)') + ' · 캐릭터 ' + (w.used || 0) + '명 · 유저 ' + (w.users || 0) + '명</small></span><span class="chev">' + ic('chev') + '</span></button>';
            }).join('') + '</div>' : '<div class="empty"><span class="em-ic">' + ic('globe') + '</span><b>세계관이 없어요</b><small>오른쪽 위 ＋로 만들어요</small></div>') + '</div>';
        bindCommon();
        $('[data-wnew]').onclick = function () { go({ p: 'wed', id: '' }); };
        $$('[data-wed]', m).forEach(function (b) { b.onclick = function () { go({ p: 'wed', id: b.dataset.wed }); }; });
    }
    function renderWorldEdit(m) {
        var w = (worlds || []).filter(function (x) { return String(x.id) === String(view.id); })[0] || { id: null, name: '', text: '', rels: '', profs: [], orgs: [] };
        top(w.id ? '세계관 고치기' : '새 세계관', hb('back', 'data-back="1"', '뒤로'), '<button type="button" class="tb-pri" id="wGo">저장</button>');
        m.innerHTML = '<div class="page"><div class="grp"><label class="fld"><span>이름</span><input id="wN" maxlength="40" value="' + esc(w.name) + '" placeholder="예: 마법 학교"></label>' +
            '<label class="fld"><span>내용</span><textarea id="wT" rows="14" maxlength="20000" placeholder="세계 · 장소 · 규칙 등">' + esc(w.text) + '</textarea></label>' +
            '<label class="fld"><span>관계 · 러브라인</span><textarea id="wR" rows="8" maxlength="10000" placeholder="한 줄에 하나씩&#10;@아이디 - @아이디 : 연인 (사귄 지 1년)&#10;@아이디 → @아이디 : 짝사랑&#10;@아이디 - @아이디 : 소꿉친구, 서로 티격태격">' + esc(w.rels || '') + '</textarea></label>' +
            '<p class="sub-note">이 세계관을 고른 캐릭터들이 서로 누가 어떤 사이인지 알고 디엠 · 댓글을 해요. 자기 아이디가 들어간 줄은 더 중요하게 봐요.</p></div>' +
            '<p class="grp-h">소속</p><div class="grp"><label class="fld"><span>소속 목록 (관리자만 만들 수 있어요)</span><textarea id="wO" rows="4" maxlength="2000" placeholder="한 줄에 하나씩&#10;뱅가드 1팀&#10;뱅가드 2팀&#10;본부">' + esc((Array.isArray(w.orgs) ? w.orgs : []).join('\n')) + '</textarea></label></div>' +
            '<p class="sub-note">프로필 · 소개 공유에서 이 목록 중 하나를 고를 수 있어요. 같은 소속끼리는 서로 같은 소속인 걸 알고 대해요.</p>' +
            '<p class="grp-h">프로필 (로어북)</p><div id="wPf"></div><button type="button" class="pill pf-add" id="wPfAdd">' + ic('plus', 'tiny') + '<span>프로필 추가</span></button>' +
            '<p class="sub-note">아이디마다 나이 · 프로필 · 남을 부르는 호칭을 적어 두면, 이 세계관을 쓰는 캐릭터들이 디엠 · 댓글에서 서로를 알아보고 그 호칭으로 불러요. 유저 아이디도 적을 수 있어요.</p>' +
            (w.id ? '<p class="grp-h">이 세계관에 넣을 내 유저 계정</p><div class="grp" id="wMe"><p class="sub-note">불러오는 중…</p></div>' +
                '<p class="sub-note">켜 둔 유저 계정은 이 세계관 사람이 돼요. 같은 세계관 캐릭터들이 그 세계 사람으로 알고 대하고, 게시물에 댓글도 자주 달아요. 바꾸면 바로 저장돼요.</p>' : '') +
            (w.id ? '<div class="grp"><button type="button" class="row danger" id="wDel"><span class="ri">' + ic('trash') + '</span><span class="rt"><b>이 세계관 지우기</b><small>고른 캐릭터들은 \'안 씀\'이 돼요</small></span></button></div>' : '') + '</div>';
        bindCommon();
        var pfN = 0, pfBox = $('#wPf');
        var orgList = function () { var seen = {}; return $('#wO').value.split('\n').map(function (x) { return x.trim().slice(0, 40); }).filter(function (x) { var k = x.toLowerCase(); if (!x || seen[k]) return false; seen[k] = 1; return true; }); };
        var orgFill = function () {
            var ol = orgList();
            $$('.pf-org', pfBox).forEach(function (sel) {
                var v = sel.dataset.v || '';
                sel.innerHTML = '<option value="">없음</option>' + ol.concat(v && ol.indexOf(v) < 0 ? [v] : []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('');
                sel.onchange = function () { sel.dataset.v = sel.value; };
            });
        };
        $('#wO').addEventListener('input', orgFill);
        var pfAdd = function (x) {
            var i = pfN++, d = document.createElement('div'); d.className = 'grp pf-card';
            d.innerHTML = '<div class="pf-top"><label class="fld"><span>아이디</span><input id="pfH' + i + '" maxlength="31" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@아이디" value="' + esc(x.h ? '@' + String(x.h).replace(/^@/, '') : '') + '"></label>' +
                '<button type="button" class="pf-x" aria-label="이 프로필 빼기">' + ic('x', 'tiny') + '</button></div>' +
                '<div class="pf-2"><label class="fld"><span>이름</span><input id="pfN' + i + '" maxlength="40" value="' + esc(x.name || '') + '" placeholder="예: 한서준"></label>' +
                '<label class="fld"><span>나이</span><input id="pfA' + i + '" maxlength="20" value="' + esc(x.age || '') + '" placeholder="예: 24"></label></div>' +
                '<label class="fld"><span>소속</span><select class="pf-org" id="pfO' + i + '" data-v="' + esc(x.org || '') + '"></select></label>' +
                '<label class="fld"><span>프로필</span><textarea id="pfP' + i + '" rows="4" maxlength="8000" placeholder="직업 · 성격 · 말투 · 이 세계에서의 위치">' + esc(x.prof || '') + '</textarea></label>' +
                '<label class="fld"><span>호칭 (이 사람이 남을 부르는 말)</span><textarea id="pfC' + i + '" rows="3" maxlength="800" placeholder="한 줄에 하나씩&#10;@아이디 : 오빠&#10;@아이디 : 야, 꼬맹이">' + esc(x.calls || '') + '</textarea></label>';
            pfBox.appendChild(d); orgFill();
            d.querySelector('.pf-x').onclick = async function () { if (($('#pfH' + i).value + $('#pfP' + i).value).trim() && !(await ask('이 프로필을 뺄까요?'))) return; d.remove(); };
            atMention($('#pfC' + i));
            return d;
        };
        (Array.isArray(w.profs) ? w.profs : []).forEach(pfAdd);
        if (w.id) rpc('zz_worlds', {}).then(function (r) {                       // 내 유저 계정 (캐릭터 말고) 넣기 · 빼기
            var box = $('#wMe'); if (!box) return;
            var mine = (r && r.mine) || {}, us = myAccs().filter(function (a) { return !isChar(a); });
            if (!us.length) { box.innerHTML = '<p class="sub-note">유저 계정이 없어요</p>'; return; }
            box.innerHTML = us.map(function (a) {
                var cw = mine[a.ckey], other = cw && String(cw) !== String(w.id) ? ((worlds || []).filter(function (x) { return String(x.id) === String(cw); })[0] || {}).name : '';
                return '<label class="row"><span class="ri">' + av(a, 'sm') + '</span><span class="rt"><b>' + esc(a.handle || '') + '</b><small>' + (other ? '지금은 \u2018' + esc(other) + '\u2019 에 있어요 (켜면 옮겨요)' : esc(a.name || '')) + '</small></span>' +
                    '<input type="checkbox" class="sw" data-wme="' + esc(a.ckey) + '"' + (String(cw || '') === String(w.id) ? ' checked' : '') + '></label>';
            }).join('');
            paintImgs(box);
            $$('[data-wme]', box).forEach(function (x) { x.onchange = async function () {
                x.disabled = true;
                try { await rpc('zz_acc_world', { ck: x.dataset.wme, wid: x.checked ? +w.id : null }); toast(x.checked ? '넣었어요' : '뺐어요'); loadWorlds(); }
                catch (e) { x.checked = !x.checked; toast('못 바꿨어요. SQL 복사 페이지에서 새로 복사해 다시 Run 해 주세요', 3000); }
                x.disabled = false;
            }; });
        }).catch(function () { var b = $('#wMe'); if (b) b.innerHTML = '<p class="sub-note">못 불러왔어요 (서버 규칙을 다시 실행해 주세요)</p>'; });
        $('#wPfAdd').onclick = function () { var d = pfAdd({}); d.querySelector('input').focus(); };
        var pfGet = function () {
            return $$('.pf-card', pfBox).map(function (d) {
                var v = function (k) { var e = d.querySelector('[id^="' + k + '"]'); return e ? e.value.trim() : ''; };
                return { h: v('pfH').replace(/^@/, '').toLowerCase(), name: v('pfN'), age: v('pfA'), org: v('pfO'), prof: v('pfP'), calls: v('pfC') };
            }).filter(function (x) { return x.h; });
        };
        $('#wGo').onclick = async function () {
            var n = $('#wN').value.trim(); if (!n) return toast('이름을 적어 주세요');
            var pf = pfGet(), bad = pf.filter(function (x) { return !/^[a-z0-9._가-힣]{1,30}$/.test(x.h); })[0];
            if (bad) return toast('@' + bad.h + ' : 아이디가 이상해요', 2200);
            this.disabled = true;
            try {
                var wid = await rpc('zu_world_save', { wid: w.id, nm: n, t: $('#wT').value, rl: $('#wR').value, pf: pf });
                try { await rpc('zu_world_orgs', { wid: wid || w.id, og: orgList() }); } catch (e2) { toast('소속 목록은 저장을 못 했어요. SQL 복사 페이지에서 새로 복사해 다시 Run 해 주세요', 3600); }
                await loadWorlds(); toast('저장했어요'); goBack();
            }
            catch (e) { this.disabled = false; toast('저장을 못 했어요. 서버 규칙(schema.sql)이 옛날 버전이에요. Supabase SQL Editor 에서 schema.sql 을 다시 실행해 주세요', 4000); }
        };
        var d = $('#wDel'); if (d) d.onclick = async function () {
            if (!(await ask('\'' + w.name + '\' 세계관을 지울까요?'))) return;
            try { await rpc('zu_world_del', { wid: w.id }); await loadWorlds(); toast('지웠어요'); goBack(); } catch (e) { toast('못 지웠어요', 2000); }
        };
    }

    // ---- 캐릭터 설정 (내 서버 AI 키로 움직임 · 하루 한도는 서버가 정함)
    var charCfg = null, refsDraft = null, charCk = null;
    function zuChars() { return myAccs().filter(function (x) { return tagOf(x) === TAG && isChar(x); }).sort(function (a, b) { return (parseInt(a.ckey.replace(/\D/g, ''), 10) || 1) - (parseInt(b.ckey.replace(/\D/g, ''), 10) || 1); }); }
    function zuChar() { var l = zuChars(), c = cur(); return l.filter(function (x) { return x.ckey === charCk; })[0] || l.filter(function (x) { return c && x.id === c.id; })[0] || l[0]; }
    function zuFree() { return !!((aiCfg && (aiCfg.has_key || aiCfg.admin)) || (adm && adm.admin) || (charCfg && (charCfg.has_key || charCfg.admin))); }   // 내 키 · 관리자 = 캐릭터 제한 없음
    function nextMeCk() { var used = {}; myAccs().forEach(function (a) { used[a.ckey] = 1; }); if (!used[TAG + '-me']) return TAG + '-me'; for (var i = 2; ; i++) if (!used[TAG + '-me_' + i]) return TAG + '-me_' + i; }
    function nextCharCk() { var used = {}; zuChars().forEach(function (a) { used[a.ckey] = 1; }); if (!used[TAG + '-ai']) return TAG + '-ai'; for (var i = 2; ; i++) if (!used[TAG + '-ai' + i]) return TAG + '-ai' + i; }
    var LANGS = [['ko', '한국어'], ['en', 'English (영어)'], ['ja', '日本語 (일본어)'], ['zh', '中文 (중국어)'], ['es', 'Español (스페인어)'], ['fr', 'Français (프랑스어)'], ['de', 'Deutsch (독일어)'], ['it', 'Italiano (이탈리아어)']];
    function renderChar(m) {
        var a = zuChar();
        top('캐릭터 설정', hb('back', 'data-back="1"', '뒤로'), '<button type="button" class="tb-pri" id="chGo">저장</button>');
        if (!a) { m.innerHTML = '<p class="empty">캐릭터 계정이 아직 없어요</p>'; return bindCommon(); }
        if (!charCfg || charCfg.account !== a.id) {
            m.innerHTML = '<p class="empty">불러오는 중…</p>'; bindCommon();
            rpc('zu_char_get', { ck: a.ckey }).then(function (r) { charCfg = Object.assign({ account: a.id, persona: '', auto_post: true, auto_reply: true, auto_img: false }, r || {}, { account: a.id }); if (view.p === 'char') render(); })
                .catch(function () { charCfg = { account: a.id, persona: '', auto_post: true, auto_reply: true, auto_img: false, err: 1 }; if (view.p === 'char') render(); });
            return;
        }
        if (charCfg.ask_at && !charCfg._fresh) { charCfg._fresh = 1; rpc('zu_char_get', { ck: a.ckey }).then(function (r) { if (r) { charCfg = Object.assign(charCfg, r); } setTimeout(function () { if (charCfg) charCfg._fresh = 0; }, 30000); var el = view.p === 'char' && r && !r.ask_at && $('.page > .ask-st'); if (el) el.outerHTML = askState(); }).catch(function () {}); }
        var dk = 'zu_chdraft:' + a.id, dr = {};   // 저장 전 고친 내용 (다른 화면 · 다른 앱 다녀와도 안 날아가게)
        try { dr = JSON.parse(localStorage.getItem(dk) || '{}') || {}; } catch (e) { dr = {}; }
        var cv = Object.assign({}, charCfg, dr);
        var u = charCfg.usage || {}, lim = charCfg.limits || {};
        var sw = function (id, t, sub, on) { return '<label class="row"><span class="rt"><b>' + t + '</b><small>' + sub + '</small></span><input type="checkbox" class="sw" id="' + id + '"' + (on ? ' checked' : '') + '></label>'; };
        var us = function (k, t) { var free = (charCfg.has_key || charCfg.admin) && /^(comment|post|img)$/.test(k); return lim[k] != null ? '<div class="row"><span class="rt"><b>' + t + '</b>' + (free ? '<small>' + (charCfg.has_key ? '내 키라' : '관리자라') + ' 한도 없음</small>' : '') + '</span><small>' + (u[k] || 0) + (free ? '번' : ' / ' + lim[k]) + '</small></div>' : ''; };
        m.innerHTML = '<div class="page"><div class="grp"><div class="row">' + av(a, 'md') + '<span class="rt"><b>' + esc(a.handle) + '</b><small>' + esc(a.name || '') + '</small></span></div></div>' +
            (charCfg.err ? '<p class="desc">캐릭터 설정을 서버에서 못 불러왔어요. 서버 규칙(schema.sql)이 최신인지 확인해 주세요.</p>' : '') +
            '<p class="grp-h">지금 게시물</p><div class="grp"><button type="button" class="row" data-ask="1"><span class="rt"><b>게시물 부탁하기</b><small>무엇을 올릴지 적어 두면 다음 차례에 올라와요</small></span></button></div>' + askState() +
            '<p class="grp-h">성격 · 말투 · 설정</p><div class="grp"><label class="fld"><textarea id="chP" rows="8" maxlength="20000" placeholder="예: 20대 바리스타. 장난스럽고 다정함. 반말. 사진 찍는 걸 좋아함…">' + esc(cv.persona || '') + '</textarea></label></div>' +
            '<p class="grp-h">외형 (AI 사진 프롬프트)</p><div class="grp"><label class="fld"><textarea id="chLk" rows="4" maxlength="2000" placeholder="예: 20대 중반 남자, 180cm, 검은 웨이브 단발, 왼쪽 눈 밑 점, 마른 체형, 오버핏 니트 · 검은 슬랙스, 은색 반지">' + esc(cv.look || '') + '</textarea></label></div>' +
            '<p class="desc">캐릭터가 나오는 사진을 그릴 때 늘 이 모습으로 그려요. 영어로 써도 돼요.</p>' +
            '<p class="grp-h">외형 참고 사진 (최대 3장)</p><div class="refs" id="chRefs"></div><input type="file" id="chRefIn" accept="image/*" multiple hidden>' +
            '<p class="desc">캐릭터가 나오는 사진을 그릴 때 얼굴 · 머리 · 분위기를 이 사진들과 같게 그려요. 저장을 눌러야 올라가요.</p>' +
            ((charCfg.worlds || []).length ? '<p class="grp-h">공용 세계관</p><div class="grp"><label class="row"><span class="rt"><b>세계관</b><small>고르면 그 세계관 안에서 움직여요</small></span>' +
                '<select class="sel" id="chW"><option value="">안 씀</option>' + charCfg.worlds.map(function (w) { return '<option value="' + w.id + '"' + (String(w.id) === String(cv.world_id) ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select></label></div>' : '') +
            psHTML(a.ckey) + '<p class="grp-h">관계</p><div class="grp"><label class="fld"><textarea id="chRel" rows="5" maxlength="3000" placeholder="한 줄에 한 명씩, 인스타 아이디와 같이\n@syndrome : 뱅가드 2팀 팀장, 동경함, 잔소리꾼">' + esc(cv.relations || '') + '</textarea></label><div class="bonds" id="chBonds"></div></div>' +
            '<p class="desc">적어 둔 아이디의 사람과 디엠 · 댓글을 주고받으면 캐릭터가 알아보고 이 관계대로 대해요. 다른 캐릭터도 그 캐릭터 설정에 내 캐릭터 아이디를 적어 두면 서로 알아봐요.</p>' +
            (function () { var us = myAccs().filter(function (x) { return !isChar(x); }); return us.length ? '<p class="grp-h">짝</p><div class="grp"><label class="row"><span class="rt"><b>이 캐릭터의 짝</b><small>내 유저 계정 중 누구랑 짝인지. 짝에게만 주인처럼 대하고, 내 다른 유저 계정은 그냥 아는 사람으로 대해요</small></span><select class="sel" id="chPt"><option value="">정하지 않음 (내 유저 계정 모두 주인)</option><option value="solo"' + (cv.solo === true || cv.solo === 'true' || cv.partner === 'solo' ? ' selected' : '') + '>짝 없음 (단독)</option>' +
                us.map(function (x) { return '<option value="' + esc(x.id) + '"' + (!(cv.solo === true || cv.solo === 'true' || cv.partner === 'solo') && String(cv.partner || '') === x.id ? ' selected' : '') + '>@' + esc(x.handle) + (siteName(x) ? ' · ' + esc(siteName(x)) : '') + '</option>'; }).join('') + '</select></label></div>' : ''; })() +
            '<p class="grp-h">알아서 하기</p><div class="grp">' + sw('chA', '게시물 올리기', '하루 5개까지, 시간 상관없이', cv.auto_post) + sw('chR', '디엠 · 댓글 답하기', '내 캐릭터에게 온 디엠과 게시물 댓글에', cv.auto_reply) + sw('chI', '게시물 사진 그리기', '하루 한도 안에서만', cv.auto_img) +
                '<label class="row"><span class="rt"><b>댓글 빈도</b><small>남의 글 · 남이 단 댓글에 얼마나 자주 다는지 (주인에게는 늘 답해요)</small></span><select class="sel" id="chCR">' +
                [[3, '자주'], [2, '보통'], [1, '가끔'], [0, '안 함']].map(function (o) { return '<option value="' + o[0] + '"' + (+(cv.cm_rate == null ? 2 : cv.cm_rate) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
'</div>' +
            '<p class="grp-h">언어</p><div class="grp"><label class="row"><span class="rt"><b>캐릭터가 쓰는 말</b><small>한국어가 아니면 글 밑에 한국어 번역이 같이 붙어요</small></span>' +
                '<select class="sel" id="chL">' + LANGS.map(function (l) { return '<option value="' + l[0] + '"' + ((cv.lang || 'ko') === l[0] ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select></label></div>' +
            '<p class="grp-h">AI 키 · 모델</p><div class="grp"><button type="button" class="row" data-go="ai"><span class="rt"><b>내 AI 키 · 모델 · 사용 내역</b><small>설정 → 내 AI 키 · 모델 (내 모든 계정에 같이 적용)</small></span><span class="chev">' + ic('chev') + '</span></button></div>' +
            (Object.keys(lim).length ? '<p class="grp-h">오늘 쓴 양</p><div class="grp">' + (lim.reply != null ? '<div class="row"><span class="rt"><b>디엠 답장</b><small>상대마다 하루 ' + lim.reply + '번까지 · 짧게</small></span><small>' + (u.reply || 0) + '번</small></div>' : '') + us('comment', '댓글') + us('spont', '먼저 말 걸기 (다른 캐릭터한테)') + us('post', '게시물') + us('img', '사진') + '</div>' : '') + '</div>';
        bindCommon();
        if (!refsDraft || refsDraft.acc !== a.id) refsDraft = { acc: a.id, l: (charCfg.look_refs || []).map(function (id) { return { id: id }; }) };
        var drawRefs = function () {
            var box = $('#chRefs'); if (!box) return;
            box.innerHTML = refsDraft.l.map(function (r, i) { return '<div class="ref"><img ' + (r.id ? 'data-img="' + esc(r.id) + '"' : 'src="data:image/jpeg;base64,' + r.data + '"') + ' alt=""><button type="button" class="ref-x" data-rx="' + i + '" aria-label="빼기">' + ic('x', 'tiny') + '</button></div>'; }).join('') +
                (refsDraft.l.length < 3 ? '<button type="button" class="ref add" id="chRefAdd">' + ic('plus') + '<small>사진 추가</small></button>' : '');
            paintImgs(box);
            $$('[data-rx]', box).forEach(function (b) { b.onclick = function () { refsDraft.l.splice(+b.dataset.rx, 1); refsDraft.dirty = 1; drawRefs(); }; });
            var ad = $('#chRefAdd'); if (ad) ad.onclick = function () { $('#chRefIn').click(); };
        };
        drawRefs();
        $('#chRefIn').onchange = async function () {
            var fs = Array.prototype.slice.call(this.files || []); this.value = '';
            for (var i = 0; i < fs.length && refsDraft.l.length < 3; i++) { try { refsDraft.l.push({ data: await shrink(fs[i], 1024) }); refsDraft.dirty = 1; } catch (e) { toast('사진을 못 읽었어요'); } }
            drawRefs();
        };
        mountBonds($('#chBonds'), $('#chRel'));
        var DF = { chP: 'persona', chLk: 'look', chRel: 'relations', chA: 'auto_post', chR: 'auto_reply', chI: 'auto_img', chL: 'lang', chW: 'world_id', chCR: 'cm_rate', chPt: 'partner' };
        var saveDr = function () { var d = {}; Object.keys(DF).forEach(function (id) { var e = $('#' + id); if (e) d[DF[id]] = e.type === 'checkbox' ? e.checked : (id === 'chW' ? (e.value || null) : e.value); }); try { localStorage.setItem(dk, JSON.stringify(d)); } catch (e) {} };
        Object.keys(DF).forEach(function (id) { var e = $('#' + id); if (e) { e.addEventListener('input', saveDr); e.addEventListener('change', saveDr); } });
        $('#chGo').onclick = async function () {
            var v = { persona: $('#chP').value.trim().slice(0, 20000), cm_rate: $('#chCR') ? +$('#chCR').value : 2, partner: $('#chPt') ? (($('#chPt').value !== 'solo' && $('#chPt').value) || null) : (charCfg.partner || null), solo: $('#chPt') ? $('#chPt').value === 'solo' : !!charCfg.solo, auto_post: $('#chA').checked, auto_reply: $('#chR').checked, auto_img: $('#chI').checked, world_id: $('#chW') ? ($('#chW').value || null) : (charCfg.world_id || null), lang: $('#chL').value, look: $('#chLk').value.trim().slice(0, 2000), relations: $('#chRel').value.trim().slice(0, 3000),
                model: charCfg.model || '', img_model: charCfg.img_model || '' };
            if (refsDraft && refsDraft.dirty) v.refs = refsDraft.l.map(function (r) { return r.id || { data: r.data }; });
            this.disabled = true;
            try { await rpc('zu_char_set', { v: v, ck: a.ckey }); var nr = v.refs; delete v.refs; Object.assign(charCfg, v); if (nr) { charCfg = null; refsDraft = null; } try { localStorage.removeItem(dk); } catch (e) {} toast('저장했어요'); goBack(); }
            catch (e) { this.disabled = false; toast('저장을 못 했어요', 2000); }
        };
    }

    // ---- 내 AI 키 · 모델 · 사용 내역 (로그인 한 사람 단위: 내 모든 계정 · 캐릭터에 같이 적용)
    var aiCfg = null, aiAsk = null;
    function mlist() { try { return JSON.parse(kept('zu_mlist') || '[]') || []; } catch (e) { return []; } }
    function renderAi(m) {
        top('AI 키 · 모델', hb('back', 'data-back="1"', '뒤로'), aiCfg && (aiCfg.has_key || aiCfg.admin) ? '<button type="button" class="tb-pri" id="aiGo">저장</button>' : '');
        if (!aiCfg) {
            m.innerHTML = '<p class="empty">불러오는 중…</p>'; bindCommon();
            rpc('zu_ai_get', {}).then(function (r) { aiCfg = r || {}; if (view.p === 'ai') render(); })
                .catch(function () { aiCfg = { err: 1 }; if (view.p === 'ai') render(); });
            return;
        }
        var cv = aiCfg, ml = mlist();
        m.innerHTML = '<div class="page">' +
            (aiCfg.err ? '<p class="desc">서버 규칙(SQL)이 옛날 버전이라 불러오지 못했어요. SQL 복사 페이지에서 새로 복사해 Supabase 에서 다시 실행해 주세요.</p>' : '') +
            '<p class="grp-h">내 AI 키 (선택)</p><div class="grp">' +
                '<div class="row"><span class="rt"><b>Google AI 키</b><small>' + (cv.has_key ? (cv.key_kind === 'json' ? '버텍스 JSON 등록됨' : 'AI Studio 키 등록됨') + ' · 내 모든 캐릭터가 이걸로 움직여요' : '없음 · zzunsta 공용 키로 움직여요 (하루 한도 있음)') + '</small></span>' + (cv.has_key ? '<button type="button" class="pill sm" id="keyDel">지우기</button>' : '') + '</div>' +
                '<label class="fld"><input class="in" id="keyIn" type="password" autocomplete="off" spellcheck="false" placeholder="' + (cv.has_key ? '새 키로 바꾸기' : 'AIza… 나 AQ. … 로 시작하는 키 붙여 넣기') + '"></label>' +
                '<div class="row"><button type="button" class="pill pri" id="keyGo">확인하고 등록</button><button type="button" class="pill" id="keyJ">버텍스 JSON 파일 올리기</button><input type="file" id="keyJf" accept=".json,application/json" hidden></div></div>' +
            '<p class="desc">키는 로그인한 사람 단위라 내 모든 계정 · 캐릭터에 같이 써요. 둘 중 하나로 연결해요.<br>' +
                '· <b>AI Studio 키</b>: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> → Create API key → 복사해서 위에 붙여 넣기 (버텍스 AI 키 AQ.… 도 돼요)<br>' +
                '· <b>버텍스 JSON</b>: 구글 클라우드 → IAM → 서비스 계정 → 키 → JSON 키 만들기 (Vertex AI 사용자 권한) → 받은 파일을 위 버튼으로 올리기<br>' +
                '사용 요금은 본인 구글 계정에 나와요. 키는 서버에만 저장되고 이 화면에도 다시 안 보여요. ' +
                '내 키를 쓰면 댓글 · 게시물 · 사진 하루 한도가 없어요. 디엠 답장(상대마다 하루 10번)과 먼저 말 걸기(하루 6번)는 캐릭터끼리 끝없이 주고받지 않게 그대로예요.</p>' +
            (cv.has_key || cv.admin ? '<p class="grp-h">글 모델</p>' + (cv.admin && !cv.has_key ? '<p class="desc mtop">관리자라서 내 키 없이도 모든 모델을 골라요 (공용 키 · 버텍스로)</p>' : '') +
                '<div class="mgrid" id="chMc">' + [['', '기본', '네온 → 3.8 플래시']].concat(PRESET_M.map(function (x) { return [x[0], x[1], x[0]]; })).map(function (x) {
                    return '<button type="button" class="mchip' + ((cv.model || '') === x[0] ? ' on' : '') + '" data-m="' + x[0] + '"><b>' + x[1] + '</b><small>' + esc(x[2]) + '</small><i>' + ic('chk') + '</i></button>';
                }).join('') + '</div>' +
                '<details class="mcus"' + (cv.model && !PRESET_M.some(function (x) { return x[0] === cv.model; }) ? ' open' : '') + '><summary>다른 모델 이름 직접 쓰기</summary>' +
                    '<input class="in" id="chM" list="mList" placeholder="예: gemini-3.8-flash" autocomplete="off" spellcheck="false" value="' + esc(cv.model || '') + '"></details>' +
                '<p class="grp-h">사진 모델</p><div class="mfld"><input class="in" id="chIM" list="imList" placeholder="비워 두면 기본 모델" autocomplete="off" spellcheck="false" value="' + esc(cv.img_model || '') + '"></div>' +
                '<datalist id="mList">' + ml.filter(function (x) { return !/image/.test(x); }).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
                '<datalist id="imList">' + ml.filter(function (x) { return /image/.test(x); }).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
                '<p class="desc">고른 다음 오른쪽 위 <b>저장</b>을 눌러 주세요.' + (ml.length ? ' 직접 쓰는 칸을 누르면 내 키로 쓸 수 있는 모델 목록이 나와요.' : '') + '</p>' : '') +
            mhistHtml(cv.mhist || []) + '</div>';
        bindCommon();
        if ($('#chMc')) {
            var mSync = function () { var v = $('#chM').value.trim(); $$('#chMc .mchip').forEach(function (b) { b.classList.toggle('on', b.dataset.m === v); }); };
            $$('#chMc .mchip').forEach(function (b) { b.onclick = function () { $('#chM').value = b.dataset.m; mSync(); }; });
            $('#chM').addEventListener('input', mSync);
        }
        if ($('#aiGo')) $('#aiGo').onclick = async function () {
            var mm = $('#chM').value.trim().slice(0, 80), im = $('#chIM').value.trim().slice(0, 80);
            this.disabled = true;
            try { await rpc('zu_ai_model', { m: mm, im: im }); aiCfg.model = mm; aiCfg.img_model = im; toast('저장했어요'); goBack(); }
            catch (e) { this.disabled = false; toast('저장을 못 했어요', 2000); }
        };
        // 내 키: 구글에 바로 확인(모델 목록) → 서버에 저장. 키는 이 기기에 안 남김 (모델 이름 목록만)
        $('#keyGo').onclick = async function () {
            var k = $('#keyIn').value.trim(), b = this;
            if (!/^[A-Za-z0-9._-]{20,300}$/.test(k)) return toast('키 모양이 아니에요. AI Studio 에서 복사한 키를 그대로 붙여 넣어 주세요', 2600);
            b.disabled = true; b.textContent = '확인 중…';
            var list = null;
            try {
                var r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': k } });
                if (r.ok) list = ((await r.json()).models || []).filter(function (x) { return (x.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (x) { return String(x.name || '').replace(/^models\//, ''); });
                else if (r.status === 400 || r.status === 401 || r.status === 403) {
                    // AQ.… 는 버텍스(Vertex AI) 키일 수 있음 → 버텍스로 한 번 확인 (아주 짧은 답 1번)
                    var vx = null;
                    if (/^AQ\./.test(k)) try {
                        vx = await fetch('https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-3.8-flash:generateContent', { method: 'POST', headers: { 'x-goog-api-key': k, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'hi' }] }], generationConfig: { maxOutputTokens: 1 } }) });
                    } catch (e) { vx = { ok: true, cors: 1 }; }   // 브라우저가 막으면 서버에서 확인
                    if (!vx || (!vx.ok && (vx.status === 400 || vx.status === 401 || vx.status === 403))) { b.disabled = false; b.textContent = '확인하고 등록'; return toast('구글이 이 키를 안 받아 줘요. AI Studio 키나 버텍스 키가 맞는지 확인해 주세요', 2800); }
                }
            } catch (e) {}
            try { await rpc('zu_key_set', { k: k }); } catch (e) { b.disabled = false; b.textContent = '확인하고 등록'; return toast('등록을 못 했어요. 서버 규칙(schema.sql)이 최신인지 확인해 주세요', 2600); }
            $('#keyIn').value = ''; k = '';
            aiCfg.has_key = true; aiCfg.key_kind = 'key'; if (list) keep('zu_mlist', JSON.stringify(list));
            if (charCfg) charCfg.has_key = true;
            toast(list ? '등록했어요. 모델을 골라 보세요' : '등록했어요', 2000); render();
        };
        // 버텍스 서비스 계정 JSON 파일: 모양만 확인하고 서버로 (이 기기에는 안 남김)
        $('#keyJ').onclick = function () { $('#keyJf').click(); };
        $('#keyJf').onchange = async function () {
            var f = (this.files || [])[0], inp = this; inp.value = '';
            if (!f) return;
            if (f.size > 20000) return toast('JSON 파일이 너무 커요. 서비스 계정 키 파일이 맞는지 확인해 주세요', 2600);
            var j = null;
            try { j = JSON.parse(await f.text()); } catch (e) {}
            if (!j || j.type !== 'service_account' || !j.private_key || !j.client_email || !j.project_id) { j = null; return toast('서비스 계정 JSON 키 파일이 아니에요', 2600); }
            var b = $('#keyJ'); b.disabled = true; b.textContent = '올리는 중…';
            try { await rpc('zu_key_set', { k: JSON.stringify(j) }); }
            catch (e) { j = null; b.disabled = false; b.textContent = '버텍스 JSON 파일 올리기'; return toast('등록을 못 했어요. 서버 규칙(schema.sql)이 최신인지 확인해 주세요', 2600); }
            j = null;
            aiCfg.has_key = true; aiCfg.key_kind = 'json'; keep('zu_mlist', null);
            if (charCfg) charCfg.has_key = true;
            toast('버텍스 JSON 을 등록했어요. 모델을 골라 보세요', 2200); render();
        };
        if ($('#keyDel')) $('#keyDel').onclick = async function () {
            if (!(await ask('내 AI 키를 지울까요? 다시 공용 키로 움직여요.'))) return;
            try { await rpc('zu_key_set', { k: '' }); aiCfg = null; if (charCfg) charCfg.has_key = false; keep('zu_mlist', null); toast('지웠어요'); render(); } catch (e) { toast('못 지웠어요'); }
        };
    }
    // ---- 계정 바꾸기 · 계정 만들기
    function accSheet() {
        var l = myAccs(), c = cur();
        var groups = {}; l.forEach(function (a) { var s = siteName(a); (groups[s] = groups[s] || []).push(a); });
        sheet('계정', '<div class="page">' + Object.keys(groups).map(function (g) {
            return '<p class="grp-h">' + esc(g) + '</p><div class="grp">' + groups[g].map(function (a) { return '<button type="button" class="row" data-use="' + esc(a.id) + '">' + av(a, 'md') + '<span class="rt"><b>' + esc(a.handle) + '</b><small>' + esc(a.name || '') + (isChar(a) ? ' · 캐릭터' : '') + '</small></span>' + (c && c.id === a.id ? '<i class="chk"></i>' : '') + '</button>'; }).join('') + '</div>';
        }).join('') + '</div>');
        $$('[data-use]').forEach(function (b) { b.onclick = function () { keep('zu_cur', b.dataset.use); closeSheet(); if (view.p === 'prof' && acc[view.id] && acc[view.id].mine) view.id = b.dataset.use; render(); }; });
    }
    function mkAcc(k) {
        sheet(k === 'ai' ? '캐릭터 계정 만들기' : '내 계정 만들기', '<div class="page"><div class="grp"><label class="fld"><span>사용자 이름 (아이디)</span><input id="mkH" autocapitalize="off" spellcheck="false" maxlength="30"></label>' +
            '<label class="fld"><span>이름</span><input id="mkN" maxlength="40"></label>' + (k === 'ai' ? '<label class="fld"><span>소개</span><textarea id="mkB" rows="2" maxlength="300"></textarea></label>' : '') + '</div>' +
            '<button type="button" class="pill pri wide" id="mkGo">만들기</button></div>');
        $('#mkGo').onclick = async function () {
            var h = $('#mkH').value.trim().replace(/^@/, '').toLowerCase();
            if (!/^[a-z0-9._가-힣]{1,30}$/.test(h)) return toast('사용자 이름은 영어 소문자 · 숫자 · 한글 · . _ 만 돼요', 2400);
            this.disabled = true;
            try { var r = await act([{ t: 'acc', ckey: k === 'ai' ? nextCharCk() : nextMeCk(), handle: h, name: $('#mkN').value.trim().slice(0, 40), bio: (($('#mkB') || {}).value || '').trim().slice(0, 300), site: back() }]); closeSheet(); if (r && r[0]) keep('zu_cur', r[0]); await load(true); toast(k === 'ai' ? '만들었어요. 캐릭터 설정에서 성격을 적어 주세요' : '만들었어요', 2600); }
            catch (e) { this.disabled = false; toast(e.code === 'taken' ? '@' + h + ' 는 이미 다른 사람이 쓰고 있어요' : e.code === 'one' ? (k === 'ai' ? '캐릭터는' : '내 계정은') + ' 1개까지예요. 내 AI 키를 등록하면 더 만들 수 있어요' : '못 만들었어요', 2600); }
        };
    }

    // ---- 검색
    var sq = '', sres = [], sT = 0;
    function renderSearch(m) {
        top('검색');
        m.innerHTML = '<div class="sbar">' + ic('search') + '<input id="sIn" placeholder="검색" autocapitalize="off" spellcheck="false" value="' + esc(sq) + '"></div><div id="sRes"></div>';
        bindCommon();
        var draw = function () {
            $('#sRes').innerHTML = !sq ? '<div class="empty"><span class="em-ic">' + ic('search') + '</span><b>친구 찾기</b><small>아이디나 이름으로 찾아서 팔로우해 보세요</small></div>' : sres.length ? '<div class="lst">' + sres.map(function (a) { return '<button type="button" class="li" data-sprof="' + esc(a.id) + '">' + av(a, 'md') + '<span class="rt"><b>' + esc(a.handle) + (a.private ? ic('lock', 'tiny') : '') + '</b><small>' + esc(a.name || '') + (a.mine ? ' · 내 계정' : '') + '</small></span></button>'; }).join('') + '</div>' : '<p class="empty">@' + esc(sq) + ' 를 못 찾았어요</p>';
            paintImgs($('#sRes'));
            $$('[data-sprof]').forEach(function (b) { b.onclick = function () { var a = sres.filter(function (x) { return x.id === b.dataset.sprof; })[0]; if (a && !acc[a.id]) { extra[a.id] = a; acc[a.id] = a; } go({ p: 'prof', id: b.dataset.sprof }); }; });
        };
        draw();
        $('#sIn').oninput = function () {
            sq = this.value.trim().toLowerCase().replace(/^@/, ''); clearTimeout(sT);
            if (!sq) { sres = []; return draw(); }
            sT = setTimeout(async function () { var q = sq; try { var r = await rpc('zz_search', { q: q }) || []; if (q === sq) { sres = r; draw(); } } catch (e) {} }, 280);
        };
    }

    // ---- 활동 (요청 · 마음 · 댓글)
    function events() {
        var ev = [], my = mineIds;
        fol().forEach(function (f) { if (my[f.followee] && !my[f.follower]) ev.push({ t: f.status === 'pending' ? 'req' : 'fol', who: f.follower, to: f.followee, at: f.created_at }); });
        ((st && st.posts) || []).forEach(function (p) {
            if (!p.mine) return;
            (p.comments || []).forEach(function (c) { if (c.account !== p.account && !(c.mine && mineIds[c.account] && !isChar(acc[c.account] || {}))) ev.push({ t: 'cm', who: c.account, pid: p.id, text: c.text, at: c.at }); });   // 내 캐릭터가 단 댓글도 알림 (내가 직접 단 건 빼고)
        });
        return ev.sort(byAtDesc).slice(0, 80);
    }
    function dmSeen() { try { return JSON.parse(kept('zu_dmseen') || '{}') || {}; } catch (e) { return {}; } }     // 디엠 읽은 시각 (스레드별, 이 기기)
    function tsn(x) { var t = Date.parse(String(x || '').replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d\d)$/, '$1:00')); return isNaN(t) ? 0 : t; }
    function dmReadAt(k) { return Math.max(tsn(dmSeen()[k]), tsn(((st && st.dm_reads) || {})[k])); }     // 이 기기 · 서버(다른 앱 · 기기에서 읽은 것) 중 늦은 것
    var dmReadSent = {};
    function dmMarkRead(me, to, at) {
        var k = me + ':' + to; if (!at) return;
        if (dmSeen()[k] !== at) { var ds = dmSeen(); ds[k] = at; keep('zu_dmseen', JSON.stringify(ds)); }
        if (tsn(((st && st.dm_reads) || {})[k]) >= tsn(at) || dmReadSent[k] === at) return;
        dmReadSent[k] = at;
        act([{ t: 'dm_read', me: me, to: to, at: at }]).then(function () { if (st) { st.dm_reads = st.dm_reads || {}; st.dm_reads[k] = at; } }).catch(function () { delete dmReadSent[k]; });
    }
    function actNew() { var e = events()[0]; return !!(e && e.at > (kept('zu_seen'))); }
    function renderAct(m) {
        top('활동');
        var ev = events(), seen = kept('zu_seen');
        if (ev[0]) keep('zu_seen', ev[0].at);
        m.innerHTML = ev.length ? '<div class="lst">' + ev.map(function (e) {
            var a = acc[e.who] || {};
            var txt = e.t === 'req' ? '님이 @' + esc(handle(e.to)) + ' 에 팔로우를 요청했어요' : e.t === 'fol' ? '님이 @' + esc(handle(e.to)) + ' 를 팔로우해요' : '님이 댓글을 남겼어요: ' + esc(String(e.text).slice(0, 60));
            return '<div class="ev' + (e.at > seen ? ' unr' : '') + '"><button type="button" class="ev-av" data-prof="' + esc(e.who) + '">' + av(a, 'md') + '</button><p' + (e.pid ? ' data-open="' + esc(e.pid) + '"' : '') + '><b data-prof="' + esc(e.who) + '">' + esc(a.handle || '') + '</b>' + txt + ' <span class="w">' + when(e.at) + '</span></p>' +
                (e.t === 'req' ? '<div class="ev-b"><button type="button" class="pill sm pri" data-ok="' + esc(e.who) + '" data-to="' + esc(e.to || '') + '">확인</button><button type="button" class="pill sm" data-no="' + esc(e.who) + '" data-to="' + esc(e.to || '') + '">삭제</button></div>' : '') + '</div>';
        }).join('') + '</div>' : '<div class="empty"><span class="em-ic">' + ic('heart') + '</span><b>아직 활동이 없어요</b></div>';
        bindCommon(); bindPosts(m);
        $$('[data-ok]', m).forEach(function (b) { b.onclick = async function () { b.disabled = true; var x = { t: 'accept', from: b.dataset.ok }; if (b.dataset.to) x.to = b.dataset.to;
            try { await act([x]); toast('수락했어요. 서로 팔로우해요'); } catch (e) { toast(/more than one row/.test(String(e.message || '')) ? '같은 사람이 내 계정 여러 개에 요청해서 못 했어요. SQL 복사 페이지에서 새로 복사해 다시 Run 해 주세요' : '못 했어요', 3200); } load(true); }; });
        $$('[data-no]', m).forEach(function (b) { b.onclick = async function () { b.disabled = true; var x = { t: 'decline', from: b.dataset.no }; if (b.dataset.to) x.to = b.dataset.to; try { await act([x]); } catch (e) { toast('못 했어요'); } load(true); }; });
    }

    // ---- 디엠
    var dmLocal = [];
    function dms() { return ((st && st.dms) || []).concat(dmLocal.filter(function (d) { return !((st && st.dms) || []).some(function (x) { return x.lid && x.lid === d.lid; }); })); }
    function threads() {
        var th = {};
        dms().forEach(function (d) {
            if (d.grp) return;                                         // 단체방 메시지는 gthreads()
            var meSide = mineIds[d.from_acc] ? d.from_acc : mineIds[d.to_acc] ? d.to_acc : null; if (!meSide) return;
            if (mineIds[d.from_acc] && mineIds[d.to_acc]) {          // 내 계정끼리: 지금 쓰는 계정 쪽에서 보는 대화 하나로
                var cu = (cur() || {}).id;
                meSide = cu === d.to_acc ? d.to_acc : cu === d.from_acc ? d.from_acc : (d.from_acc < d.to_acc ? d.from_acc : d.to_acc);
            }
            var other = meSide === d.from_acc ? d.to_acc : d.from_acc, k = meSide + ':' + other;
            var t = th[k] = th[k] || { me: meSide, to: other, l: [] }; t.l.push(d);
        });
        return Object.keys(th).map(function (k) { var t = th[k]; t.l.sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; }); t.last = t.l[t.l.length - 1]; t.unread = t.last.from_acc !== t.me && tsn(t.last.created_at) > dmReadAt(k); return t; })
            .sort(function (a, b) { return a.last.created_at < b.last.created_at ? 1 : -1; });
    }
    // ---- 단체방: st.groups (+ 방금 만들어 아직 서버에 안 보이는 방)
    var grpLocal = [];
    function groups() {
        var sv = (st && st.groups) || [];
        return sv.concat(grpLocal.filter(function (g) { return !sv.some(function (x) { return x.lid && x.lid === g.lid; }); }));
    }
    function grpOf(id) { return groups().filter(function (g) { return g.id === id || (g.lid && g.lid === id); })[0] || null; }
    function gName(g, meId) {
        if (g.name) return g.name;
        var o = (g.members || []).filter(function (x) { return x !== meId; }).map(function (x) { return (acc[x] || {}).name || (acc[x] || {}).handle || ''; }).filter(Boolean);
        return o.slice(0, 3).join(', ') + (o.length > 3 ? ' 외 ' + (o.length - 3) + '명' : '') || '단체방';
    }
    function gthreads() {
        var cu = (cur() || {}).id;
        return groups().map(function (g) {
            var mine = (g.members || []).filter(function (x) { return mineIds[x]; }); if (!mine.length) return null;
            var meSide = mine.indexOf(cu) >= 0 ? cu : mine[0];
            var l = dms().filter(function (d) { return d.grp && (d.grp === g.id || d.grp === g.lid); }).sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; });
            var last = l[l.length - 1] || null, at = last ? last.created_at : g.at || '';
            return { g: g, me: meSide, l: l, last: last, at: at, unread: !!(last && !mineIds[last.from_acc] && tsn(last.created_at) > dmReadAt(meSide + ':' + g.id)) };
        }).filter(Boolean);
    }
    function gav(g, meId) {                                            // 단체방 프사: 두 사람 겹쳐서
        var o = (g.members || []).filter(function (x) { return x !== meId; }).slice(0, 2);
        return '<span class="gav">' + o.map(function (x) { return av(acc[x], 'sm'); }).join('') + '</span>';
    }
    function dmUnread() { return threads().some(function (t) { return t.unread; }) || gthreads().some(function (t) { return t.unread; }); }
    function renderDms(m) {
        var c = cur();
        top('<button type="button" class="acc-pick tt-b" data-accs="1"><b>' + esc(c ? c.handle : '') + '</b>' + ic('down', 'tiny') + '</button>', hb('back', 'data-back="1"', '뒤로'), hb('plus', 'id="dmNew"', '새 메시지'));
        var l = threads().map(function (t) { t.at = t.last.created_at; return t; }).concat(gthreads()).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
        m.innerHTML = '<p class="sec">메시지</p>' + (l.length ? '<div class="lst">' + l.map(function (t) {
            if (t.g) {
                var lt = t.last, who = lt ? (mineIds[lt.from_acc] ? '나' : ((acc[lt.from_acc] || {}).name || (acc[lt.from_acc] || {}).handle || '')) : '';
                return '<button type="button" class="li dm' + (t.unread ? ' unr' : '') + '" data-gr="' + esc(t.me + ':' + t.g.id) + '">' + gav(t.g, t.me) + '<span class="rt"><b>' + esc(gName(t.g, t.me)) + ' <span class="gn">' + (t.g.members || []).length + '</span></b><small>' +
                    (lt ? esc(who) + ': ' + esc(String(lt.text || (lt.image ? '사진' : '')).slice(0, 40)) + ' · ' + when(lt.created_at) : '단체방을 만들었어요') + '</small></span>' + (t.unread ? '<i class="dot"></i>' : '') + '</button>';
            }
            var a = acc[t.to] || {}, my = acc[t.me] || {};
            return '<button type="button" class="li dm' + (t.unread ? ' unr' : '') + '" data-th="' + esc(t.me + ':' + t.to) + '">' + av(a, 'md') + '<span class="rt"><b>' + esc(a.name || a.handle || '') + '</b><small>' + (t.last.from_acc === t.me ? '나: ' : '') + esc(String(t.last.text || (t.last.image ? '사진' : '')).slice(0, 40)) + ' · ' + when(t.last.created_at) + (myAccs().length > 1 ? ' · @' + esc(my.handle || '') : '') + '</small></span>' + (t.unread ? '<i class="dot"></i>' : '') + '</button>';
        }).join('') + '</div>' : '<div class="empty"><span class="em-ic">' + ic('send') + '</span><b>아직 메시지가 없어요</b><small>오른쪽 위 ＋로 시작해요</small></div>');
        bindCommon();
        $$('[data-th]', m).forEach(function (b) { b.onclick = function () { var x = b.dataset.th.split(':'); go({ p: 'dmt', me: x[0], to: x[1] }); }; });
        $$('[data-gr]', m).forEach(function (b) { b.onclick = function () { var x = b.dataset.gr.split(':'); go({ p: 'dmg', me: x[0], g: x[1] }); }; });
        $('#dmNew').onclick = function () { dmPick(); };
    }
    function dmPick(addTo) {          // addTo: 이 단체방에 사람 초대
        var cu = (cur() || {}).id, own = myAccs().filter(function (a) { return a.id !== cu; });     // 내 다른 계정 · 내 캐릭터에게도 보낼 수 있음
        var can = own.concat(Object.keys(people).map(function (k) { return people[k]; }).filter(function (p) { return p.see || p.seesme; }).sort(function (a, b) { return a.handle < b.handle ? -1 : 1; }));
        var multi = !!addTo, sel = [];
        if (addTo) can = can.filter(function (p) { return (addTo.members || []).indexOf(p.id) < 0; });
        sheet(addTo ? '사람 초대' : '새 메시지', '<div class="sbar">' + ic('search') + '<input id="dpQ" placeholder="검색" autocapitalize="off"></div>' +
            '<div class="gp-bar">' + (addTo ? '' : '<button type="button" class="pill sm" id="dpMulti">' + ic('users', 'tiny') + '단체방 만들기</button>') + '<div id="dpSel" class="gp-sel"></div>' +
            '<button type="button" class="pill sm pri" id="dpGo"' + (multi ? '' : ' hidden') + ' disabled>' + (addTo ? '초대' : '만들기') + '</button></div>' +
            (addTo ? '' : '<label class="fld gp-name" id="dpNameW" hidden><input id="dpName" maxlength="60" placeholder="방 이름 (비워 두면 사람 이름으로)"></label>') + '<div id="dpL" class="lst"></div>');
        var found = [], T = 0;
        var paintSel = function () {
            $('#dpSel').innerHTML = sel.map(function (id) { var p = acc[id] || {}; return '<button type="button" class="gp-chip" data-unsel="' + esc(id) + '">' + esc(p.handle || '') + ' ' + ic('x', 'tiny') + '</button>'; }).join('');
            $$('[data-unsel]').forEach(function (b) { b.onclick = function () { sel = sel.filter(function (x) { return x !== b.dataset.unsel; }); paintSel(); draw(); }; });
            $('#dpGo').disabled = !(addTo ? sel.length : sel.length >= 2);
        };
        if ($('#dpMulti')) $('#dpMulti').onclick = function () { multi = !multi; sel = []; this.classList.toggle('pri', multi); $('#dpGo').hidden = !multi; $('#dpNameW').hidden = !multi; paintSel(); draw(); };
        $('#dpGo').onclick = async function () {
            var b = this, my = acc[cu] || {}; b.disabled = true;
            if (addTo) {
                try { await act([{ t: 'gadd', ckey: (acc[view.me] || my).ckey, grp: addTo.id, members: sel }]); addTo.members = (addTo.members || []).concat(sel); closeSheet(); toast('초대했어요'); } catch (e) { b.disabled = false; return toast('못 했어요. SQL 복사 페이지에서 새로 복사해 Run 해 주세요', 3000); }
                return load(true);
            }
            var lid = uid(), nm = ($('#dpName').value || '').trim().slice(0, 60), g = { id: lid, lid: lid, name: nm, mine: true, at: new Date().toISOString(), members: [cu].concat(sel), pend: 1 };
            grpLocal.push(g); closeSheet(); go({ p: 'dmg', me: cu, g: lid });
            try { await act([{ t: 'gnew', ckey: my.ckey, lid: lid, name: nm, members: sel }]); } catch (e) { grpLocal = grpLocal.filter(function (x) { return x !== g; }); toast('단체방을 못 만들었어요. SQL 복사 페이지에서 새로 복사해 Run 해 주세요', 3200); goBack(); }
            load(true);
        };
        var draw = function () {
            var q = ($('#dpQ').value || '').trim().toLowerCase().replace(/^@/, '');
            var l = can.filter(function (p) { return !q || String(p.handle).indexOf(q) >= 0 || String(p.name || '').toLowerCase().indexOf(q) >= 0; });
            var ids = {}; l.forEach(function (p) { ids[p.id] = 1; });
            var more = found.filter(function (p) { return !p.mine && !ids[p.id]; });
            $('#dpL').innerHTML = l.map(function (p) { return '<button type="button" class="li" data-dp="' + esc(p.id) + '">' + av(p, 'md') + '<span class="rt"><b>' + esc(p.handle) + '</b><small>' + esc(p.name || '') + (p.mine ? (isChar(p) ? ' · 내 캐릭터' : ' · 내 계정') : isChar(p) ? ' · 캐릭터' : '') + '</small></span></button>'; }).join('') +
                (multi ? [] : more).map(function (p) { return '<button type="button" class="li" data-dpf="' + esc(p.id) + '">' + av(p, 'md') + '<span class="rt"><b>' + esc(p.handle) + '</b><small>' + (p.see ? esc(p.name || '') : '팔로우가 수락되면 메시지를 보낼 수 있어요') + '</small></span></button>'; }).join('') ||
                '<p class="empty">' + (q ? '못 찾았어요' : '서로 팔로우하는 사이에서 메시지를 보낼 수 있어요') + '</p>';
            paintImgs($('#dpL'));
            $$('[data-dp]').forEach(function (b) {
                if (multi) b.classList.toggle('on', sel.indexOf(b.dataset.dp) >= 0);
                b.onclick = function () {
                    if (!multi) { closeSheet(); openThread(b.dataset.dp); return; }
                    var i = sel.indexOf(b.dataset.dp); if (i >= 0) sel.splice(i, 1); else if (sel.length < 30) sel.push(b.dataset.dp);
                    paintSel(); b.classList.toggle('on', i < 0);
                };
            });
            $$('[data-dpf]').forEach(function (b) { b.onclick = function () { var p = found.filter(function (x) { return x.id === b.dataset.dpf; })[0]; if (!p) return; extra[p.id] = p; acc[p.id] = p; closeSheet(); if (p.see) openThread(p.id); else go({ p: 'prof', id: p.id }); }; });
        };
        draw();
        $('#dpQ').oninput = function () { clearTimeout(T); var q = this.value.trim().toLowerCase().replace(/^@/, ''); if (!q) { found = []; return draw(); } T = setTimeout(async function () { try { found = await rpc('zz_search', { q: q }) || []; } catch (e) { found = []; } draw(); }, 280); draw(); };
    }
    function openThread(to) { var c = cur(); if (!c) return; go({ p: 'dmt', me: c.id, to: to }); }
    function gMarkRead(me, g, at) {
        var k = me + ':' + g.id; if (!at || g.pend) return;
        if (dmSeen()[k] !== at) { var ds = dmSeen(); ds[k] = at; keep('zu_dmseen', JSON.stringify(ds)); }
        if (tsn(((st && st.dm_reads) || {})[k]) >= tsn(at) || dmReadSent[k] === at) return;
        dmReadSent[k] = at;
        act([{ t: 'gread', me: me, grp: g.id, at: at }]).then(function () { if (st) { st.dm_reads = st.dm_reads || {}; st.dm_reads[k] = at; } }).catch(function () { delete dmReadSent[k]; });
    }
    function renderGroup(m) {           // 단체방
        var g = grpOf(view.g), my = acc[view.me] || {};
        if (!g) { top('단체방', hb('back', 'data-back="1"', '뒤로')); m.innerHTML = '<div class="empty"><b>' + (st ? '이 방에 없어요' : '불러오는 중…') + '</b></div>'; bindCommon(); return; }
        var t = gthreads().filter(function (x) { return x.g === g; })[0] || { l: [] }, k = 'g:' + view.me + ':' + g.id;
        if (t.last) gMarkRead(view.me, g, t.last.created_at);
        var sig = k + '|' + (g.name || '') + (g.members || []).length + '|' + t.l.map(function (d) { return (d.lid || d.id) + (d.pend ? 'p' : '') + (d.tr ? 't' : '') + (d.react ? JSON.stringify(d.react) : ''); }).join(',');
        if (sig === thrSig && $('.dmt', m) && $('#dIn')) return;
        var de = document.scrollingElement || document.documentElement;
        var stick = thrK !== k || !$('.dmt', m) || innerHeight + de.scrollTop >= de.scrollHeight - 150, keepY = de.scrollTop; thrSig = sig; thrK = k;
        top('<button type="button" class="dm-who" id="gInfo">' + gav(g, view.me) + '<span><b>' + esc(gName(g, view.me)) + '</b><small>' + (g.members || []).length + '명' + (myAccs().length > 1 ? ' · 나: @' + esc(my.handle || '') : '') + '</small></span></button>', hb('back', 'data-back="1"', '뒤로'), hb('info', 'id="gInfo2"', '방 정보'));
        var prev = null;
        m.innerHTML = '<div class="dmt">' + (t.l.length ? t.l.map(function (d) {
            var mine = d.from_acc === view.me, a = acc[d.from_acc] || {}, head = !mine && prev !== d.from_acc; prev = d.from_acc;
            return (head ? '<p class="g-who">' + esc(a.name || a.handle || '') + '</p>' : '') + '<div class="msg' + (mine ? ' me' : '') + (d.pend ? ' pend' : '') + '" data-did="' + esc(d.id) + '">' + (mine ? '' : '<span data-prof="' + esc(d.from_acc) + '">' + av(a, 'xs') + '</span>') + '<div class="bw"><div class="bub' + (d.image && !d.text ? (/^stk/.test(d.lid || '') ? ' dmstk' : ' dmph') : '') + '">' + (d.image ? '<img data-img="' + esc(d.image) + '" alt="">' : '') + (d.text ? '<p>' + esc(d.text) + trH(d) + '</p>' : '') + '</div>' + rxHTML(d) + '</div></div>';
        }).join('') : '<div class="dm-hi">' + gav(g, view.me) + '<b>' + esc(gName(g, view.me)) + '</b><small>' + (g.members || []).map(function (x) { return '@' + esc((acc[x] || {}).handle || ''); }).join(' ') + '</small></div>') + '</div>' +
            '<div class="dbar"><label class="dpic" aria-label="사진 보내기">' + ic('cam') + '<input type="file" id="dPic" accept="image/*" hidden></label><button type="button" class="dpic" id="dAim" aria-label="AI로 사진 만들기">' + ic('spark') + '</button><input id="dIn" maxlength="2000" placeholder="메시지 보내기…" autocomplete="off"><button type="button" class="send" id="dGo">보내기</button></div>';
        bindCommon();
        $('#gInfo').onclick = $('#gInfo2').onclick = function () { gInfo(g); };
        bindRx(m, t.l, my);
        var toEnd = function () { de.scrollTop = de.scrollHeight; };
        if (stick) { toEnd(); requestAnimationFrame(toEnd); $$('img', $('.dmt')).forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { if (innerHeight + de.scrollTop >= de.scrollHeight - im.offsetHeight - 200) toEnd(); }, { once: true }); }); }
        else de.scrollTop = keepY;
        var put = async function (text, image) {
            var lid = uid(), d = { id: lid, lid: lid, from_acc: view.me, to_acc: null, grp: g.id, text: image ? '(사진 보내는 중…)' : text, created_at: new Date().toISOString(), pend: 1 };
            dmLocal.push(d); render();
            try { await act([{ t: 'gdm', ckey: my.ckey, grp: g.id, text: text, image: image || undefined, lid: lid }]); } catch (e) { toast('못 보냈어요', 2000); }
            load(true);
        };
        var send = function () { var v = $('#dIn').value.trim(); if (!v || twice('g|' + view.me + '|' + g.id + '|' + v)) return; $('#dIn').value = ''; put(v); $('#dIn').focus(); };
        $('#dGo').onclick = send; $('#dIn').onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing) send(); };
        $('#dPic').onchange = async function () {
            var f = this.files && this.files[0]; this.value = ''; if (!f) return;
            var img = ''; try { img = await shrink(f, 1280, 450000); } catch (e) {}
            if (!img) return toast('사진을 못 읽었어요');
            put('', img);
        };
        $('#dAim').onclick = function () { gAiImg(g, my); };
    }
    function gAiImg(g, my, to) {         // 단체방 · 1:1 디엠에 AI 사진: 그려 달라고 부탁 → 다 되면 방에 바로 보냄 (다른 화면에 가 있어도). to 가 있으면 1:1 디엠
        var where = to ? '디엠' : '단체방';
        sheet('AI로 사진 만들기', '<div class="page"><p class="desc">어떤 사진인지 적어 주세요. 내 AI 키로 그려요. 보통 1~2분 걸리고, 다 되면 이 ' + where + '에 바로 올라가요.</p>' +
            '<div class="grp"><label class="fld"><textarea id="gaP" rows="4" maxlength="600" placeholder="예: 다 같이 먹던 떡볶이, 필름 사진 느낌"></textarea></label></div>' +
            '<button type="button" class="pill pri wide" id="gaGo">그리기</button></div>');
        var ta = $('#gaP'); ta.focus();
        $('#gaGo').onclick = async function () {
            var v = ta.value.trim(); if (!v) return toast('어떤 사진인지 적어 주세요');
            this.disabled = true;
            var id;
            try { id = await rpc('zu_img_ask', { p: v, r: '1:1' }); }
            catch (e) { this.disabled = false; return toast(/busy/.test(e.detail || '') ? '이미 그리는 중인 사진이 많아요. 조금 뒤에 해 주세요' : /no key/.test(e.detail || '') ? '내 AI 키를 등록한 사람만 쓸 수 있어요' : '못 부탁했어요. 잠시 뒤 다시 해 주세요', 2600); }
            closeSheet(); toast('그리는 중이에요. 다 되면 ' + where + '에 올라가요', 2400);
            var t0 = Date.now();
            var poll = async function () {
                var r = null; try { r = await rpc('zu_img_get', { rid: id }); } catch (e) {}
                if (r && r.status === 'ok' && r.data) {
                    var lid = uid();
                    try { await act([to ? { t: 'dm', ckey: my.ckey, to: to, text: '', image: r.data, lid: lid } : { t: 'gdm', ckey: my.ckey, grp: g.id, text: '', image: r.data, lid: lid }]); toast('AI 사진을 ' + where + '에 보냈어요', 2000); } catch (e) { toast('사진을 못 보냈어요', 2000); }
                    return load(true);
                }
                if (r && r.status === 'fail') return toast('사진을 못 그렸어요. 문장을 바꿔서 다시 해 보세요', 2600);
                if (Date.now() - t0 > 31 * 60000) return toast('너무 오래 걸려서 멈췄어요. 다시 부탁해 주세요', 2600);
                setTimeout(poll, 5000);
            };
            setTimeout(poll, 5000);
        };
    }
    function gInfo(g) {                 // 방 정보: 사람 · 이름 바꾸기 · 초대 · 나가기
        var my = acc[view.me] || {};
        sheet('단체방', '<div class="gi"><label class="fld"><input id="giName" maxlength="60" placeholder="방 이름" value="' + esc(g.name || '') + '"></label>' +
            '<div class="gi-b"><button type="button" class="pill sm" id="giSave">이름 저장</button><button type="button" class="pill sm" id="giAdd">' + ic('add', 'tiny') + '사람 초대</button></div>' +
            '<p class="sec">사람 ' + (g.members || []).length + '</p><div class="lst">' + (g.members || []).map(function (x) {
                var a = acc[x] || {}; return '<button type="button" class="li" data-prof="' + esc(x) + '">' + av(a, 'md') + '<span class="rt"><b>' + esc(a.handle || '') + '</b><small>' + esc(a.name || '') + (mineIds[x] ? (isChar(a) ? ' · 내 캐릭터' : ' · 내 계정') : isChar(a) ? ' · 캐릭터' : '') + '</small></span></button>';
            }).join('') + '</div><button type="button" class="pill gi-out" id="giOut">' + ic('out', 'tiny') + '@' + esc(my.handle || '') + ' 방에서 나가기</button></div>');
        $$('#sheetBody [data-prof]').forEach(function (b) { b.onclick = function () { closeSheet(); go({ p: 'prof', id: b.dataset.prof }); }; });
        $('#giSave').onclick = async function () {
            var v = $('#giName').value.trim().slice(0, 60); this.disabled = true;
            try { await act([{ t: 'gname', ckey: my.ckey, grp: g.id, name: v }]); g.name = v; closeSheet(); toast('바꿨어요'); render(); } catch (e) { this.disabled = false; toast('못 바꿨어요'); }
            load(true);
        };
        $('#giAdd').onclick = function () { dmPick(g); };
        $('#giOut').onclick = async function () {
            if (!(await ask('이 단체방에서 나갈까요? (@' + (my.handle || '') + ')'))) return;
            try { await act([{ t: 'gleave', ckey: my.ckey, grp: g.id }]); } catch (e) { return toast('못 나갔어요'); }
            closeSheet(); if (st && st.groups) st.groups = st.groups.filter(function (x) { return x !== g; }); grpLocal = grpLocal.filter(function (x) { return x !== g; });
            view = { p: 'dm' }; stack = []; render(); load(true);
        };
    }
    var thrSig = '', thrK = '';
    // ---- 디엠 반응: 두 번 누르면 하트, 길게 누르면(컴퓨터는 오른쪽 클릭) 고르기
    var RXK = { heart: '#ed4956', smile: '#fdcb5c', fire: '#fd8d32', star: '#fdcb5c', spark: '#a307ba', crown: '#fdcb5c' };
    function rxIc(k) { return '<svg viewBox="0 0 24 24" class="rx-i" style="color:' + (RXK[k] || '#ed4956') + '" aria-hidden="true">' + (SPIC[k] || SPIC.heart) + '</svg>'; }
    function rxHTML(d) {
        var r = d.react && typeof d.react === 'object' ? d.react : {}, cnt = {}, n = 0;
        Object.keys(r).forEach(function (a) { var k = RXK[r[a]] ? r[a] : 'heart'; cnt[k] = (cnt[k] || 0) + 1; n++; });
        if (!n) return '';
        return '<button type="button" class="rx" data-rxl="' + esc(d.id) + '">' + Object.keys(cnt).map(rxIc).join('') + (n > 1 ? '<small>' + n + '</small>' : '') + '</button>';
    }
    function bindRx(m, list, my) {
        var byId = {}; list.forEach(function (d) { byId[d.id] = d; });
        var set = async function (d, k) {
            if (!d || d.pend || !my.ckey) return;
            d.react = Object.assign({}, d.react || {}); if (!k || d.react[my.id] === k) delete d.react[my.id]; else d.react[my.id] = k;
            thrSig = ''; render();
            try { await act([{ t: 'dm_react', ckey: my.ckey, id: d.id, k: d.react[my.id] || '' }]); } catch (e) { toast('반응을 못 남겼어요. 서버 규칙(sql.html)을 다시 돌렸는지 확인해 주세요', 2600); }
            load(true);
        };
        var pick = function (d) {
            if (!d || d.pend) return;
            sheet('반응', '<div class="rx-pick">' + Object.keys(RXK).map(function (k) { return '<button type="button" data-rxk="' + k + '"' + ((d.react || {})[my.id] === k ? ' class="on"' : '') + '>' + rxIc(k) + '</button>'; }).join('') + '</div>' +
                ((d.react || {})[my.id] ? '<button type="button" class="pill rx-clear" data-rxk="">내 반응 지우기</button>' : ''));
            $$('#sheet [data-rxk]').forEach(function (b) { b.onclick = function () { closeSheet(); set(d, b.dataset.rxk); }; });
        };
        $$('.msg[data-did] .bub', m).forEach(function (b) {
            var d = byId[b.closest('.msg').dataset.did], last = 0, lt = 0;
            b.addEventListener('click', function () { var n = Date.now(); if (n - last < 320) { last = 0; set(d, 'heart'); } else last = n; });
            b.addEventListener('contextmenu', function (e) { e.preventDefault(); pick(d); });
            b.addEventListener('touchstart', function () { clearTimeout(lt); lt = setTimeout(function () { pick(d); }, 480); }, { passive: true });
            ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(lt); }, { passive: true }); });
        });
        $$('[data-rxl]', m).forEach(function (b) {
            b.onclick = function () {
                var d = byId[b.dataset.rxl]; if (!d) return; var r = d.react || {};
                sheet('반응', '<div class="lst">' + Object.keys(r).map(function (id) { var x = acc[id] || { handle: '알 수 없음' }; return '<div class="li">' + av(x, 'md') + '<span class="rt"><b>' + esc(x.handle || '') + '</b>' + (id === my.id ? '<small>눌러서 지우기</small>' : '') + '</span>' + rxIc(r[id]) + '</div>'; }).join('') + '</div>');
                paintImgs($('#sheet'));
            };
        });
    }
    function renderThread(m) {
        var a = acc[view.to] || {}, my = acc[view.me] || {}, k = view.me + ':' + view.to;
        var t = threads().filter(function (x) { return x.me === view.me && x.to === view.to; })[0] || { l: [] };
        if (t.last) dmMarkRead(view.me, view.to, t.last.created_at);
        var sig = k + '|' + t.l.map(function (d) { return (d.lid || d.id) + (d.pend ? 'p' : '') + (d.tr ? 't' : '') + (d.react ? JSON.stringify(d.react) : ''); }).join(',');
        if (sig === thrSig && $('.dmt', m) && $('#dIn')) return;          // 바뀐 게 없으면 다시 그리지 않음 (8초마다 말풍선이 들썩이던 것)
        var de = document.scrollingElement || document.documentElement;
        var stick = thrK !== k || !$('.dmt', m) || innerHeight + de.scrollTop >= de.scrollHeight - 150, keepY = de.scrollTop; thrSig = sig; thrK = k;
        top('<button type="button" class="dm-who" data-prof="' + esc(view.to) + '">' + av(a, 'sm') + '<span><b>' + esc(a.name || a.handle || '') + '</b><small>@' + esc(a.handle || '') + (myAccs().length > 1 ? ' · 나: @' + esc(my.handle || '') : '') + '</small></span></button>', hb('back', 'data-back="1"', '뒤로'));
        m.innerHTML = '<div class="dmt">' + (t.l.length ? t.l.map(function (d) {
            var mine = d.from_acc === view.me;
            return '<div class="msg' + (mine ? ' me' : '') + (d.pend ? ' pend' : '') + '" data-did="' + esc(d.id) + '">' + (mine ? '' : av(a, 'xs')) + '<div class="bw"><div class="bub' + (d.image && !d.text ? (/^stk/.test(d.lid || '') ? ' dmstk' : ' dmph') : '') + '">' + (d.image ? '<img data-img="' + esc(d.image) + '" alt="">' : '') + (d.text ? '<p>' + esc(d.text) + trH(d) + '</p>' : '') + '</div>' + rxHTML(d) + '</div></div>';
        }).join('') : '<div class="dm-hi">' + av(a, 'big') + '<b>' + esc(a.name || a.handle || '') + '</b><small>@' + esc(a.handle || '') + '</small></div>') + '</div>' +
            '<div class="dbar"><label class="dpic" aria-label="사진 보내기">' + ic('cam') + '<input type="file" id="dPic" accept="image/*" hidden></label><button type="button" class="dpic" id="dAim" aria-label="AI로 사진 만들기">' + ic('spark') + '</button><input id="dIn" maxlength="2000" placeholder="메시지 보내기…" autocomplete="off"><button type="button" class="send" id="dGo">보내기</button></div>';
        bindCommon();
        var dmt = $('.dmt'), toEnd = function () { de.scrollTop = de.scrollHeight; };
        bindRx(m, t.l, my);
        if (stick) {                                                 // 처음 열 때 · 맨 아래 보고 있을 때만 아래로 (사진이 늦게 떠도 따라감)
            toEnd(); requestAnimationFrame(toEnd);
            $$('img', dmt).forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { if (innerHeight + de.scrollTop >= de.scrollHeight - im.offsetHeight - 200) toEnd(); }, { once: true }); });
        } else de.scrollTop = keepY;
        var send = async function () {
            var v = $('#dIn').value.trim(); if (!v || twice('d|' + view.me + '|' + view.to + '|' + v)) return;
            var lid = uid(), d = { id: lid, lid: lid, from_acc: view.me, to_acc: view.to, text: v, created_at: new Date().toISOString(), pend: 1 };
            dmLocal.push(d); $('#dIn').value = ''; render(); $('#dIn').focus();
            try { await act([{ t: 'dm', ckey: my.ckey, to: view.to, text: v, lid: lid }]); } catch (e) { toast('못 보냈어요', 2000); }
            load(true);
        };
        $('#dGo').onclick = send; $('#dIn').onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing) send(); };
        $('#dAim').onclick = function () { gAiImg(null, my, view.to); };
        $('#dPic').onchange = async function () {                     // 사진 보내기 (줄여서)
            var f = this.files && this.files[0]; this.value = ''; if (!f) return;
            var img = ''; try { img = await shrink(f, 1280, 450000); } catch (e) {}
            if (!img) return toast('사진을 못 읽었어요');
            var lid = uid(), d = { id: lid, lid: lid, from_acc: view.me, to_acc: view.to, text: '(사진 보내는 중…)', created_at: new Date().toISOString(), pend: 1 };
            dmLocal.push(d); render();
            try { await act([{ t: 'dm', ckey: my.ckey, to: view.to, text: '', image: img, lid: lid }]); } catch (e) { toast('사진을 못 보냈어요', 2000); }
            load(true);
        };
        void dmt;
    }

    // ---------------------------------------------------------------- 공통
    function bindCommon() {
        $$('[data-back]').forEach(function (b) { b.onclick = goBack; });
        $$('[data-tab]').forEach(function (b) { b.onclick = function () { if (b.dataset.tab === 'prof') { stack = []; view = { p: 'prof', id: (cur() || {}).id }; render(); } else tab(b.dataset.tab); }; });
        $$('[data-tabgo]').forEach(function (b) { b.onclick = function () { tab(b.dataset.tabgo); }; });
        $$('[data-go]').forEach(function (b) { b.onclick = function () { go({ p: b.dataset.go }); }; });
        $$('[data-ask]').forEach(function (b) { b.onclick = function () { if (b.dataset.ask !== '1') charCk = b.dataset.ask; askSheet(); }; });
        $$('[data-chgo]').forEach(function (b) { b.onclick = function () { charCk = b.dataset.chgo; go({ p: 'char' }); }; });
        $$('[data-prof]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); go({ p: 'prof', id: b.dataset.prof }); }; });
        $$('[data-dmto]').forEach(function (b) { b.onclick = function () { openThread(b.dataset.dmto); }; });
        $$('[data-accs]').forEach(function (b) { b.onclick = accSheet; });
        $$('[data-logout]').forEach(function (b) { b.onclick = async function () { if (!(await ask('로그아웃할까요?'))) return; sessSave(null); st = null; keep('zu_cur', null); keep('zu_adm', null); adm = null; view = { p: 'home' }; stack = []; render(); }; });
    }
    // 캐릭터에게 지금 게시물 부탁하기 (다음 일꾼 차례에 올라옴)
    function askState() {
        var c = charCfg || {};
        if (c.ask_at) return '<div class="ask-st on"><b>부탁해 뒀어요</b>' + (c.ask_post ? '<span>' + esc(c.ask_post) + '</span>' : '') + '<small>보통 20분 안에 올라와요</small></div>';
        var m = { ok: '지난 부탁: 올렸어요', limit: '지난 부탁: 오늘 게시물 한도가 차서 못 올렸어요', fail: '지난 부탁: 못 올렸어요. 다시 부탁해 주세요' }[c.ask_res];
        return m ? '<div class="ask-st"><small>' + m + '</small></div>' : '';
    }
    async function askSheet() {
        var ca = zuChar(); if (!ca) return;
        if (charCfg && charCfg.account !== ca.id) charCfg = null;
        try { charCfg = Object.assign({ account: ca.id }, charCfg || {}, await rpc('zu_char_get', { ck: ca.ckey }) || {}, { account: ca.id }); } catch (e) { if (!charCfg || !charCfg.limits) return toast('캐릭터 설정을 못 불러왔어요', 2000); }   // 부탁 결과 · 남은 한도는 늘 새로
        var c = charCfg, u = c.usage || {}, lim = c.limits || {};
        var left = lim.post != null && !c.has_key ? Math.max(0, lim.post - (u.post || 0)) : null;
        sheet('게시물 부탁하기', '<div class="ask">' + askState() +
            '<div class="grp"><label class="fld"><textarea id="askT" rows="3" maxlength="300" placeholder="어떤 게시물? (비워 두면 알아서)&#10;예: 비 오는 날 창밖 보면서 커피">' + (c.ask_at ? esc(c.ask_post || '') : '') + '</textarea></label>' +
            '<label class="row"><span class="rt"><b>사진도 같이</b><small>' + (c.has_key ? '내 키로 그려요' : '오늘 사진 한도 안에서') + '</small></span><input type="checkbox" class="sw" id="askI"' + ((c.ask_at ? c.ask_img : c.auto_img) ? ' checked' : '') + '></label></div>' +
            '<p class="desc">다음 차례에 바로 올라와요 (보통 20분 안).' + (left != null ? ' 오늘 남은 게시물 ' + left + '개.' : '') + '</p>' +
            '<div class="ask-b">' + (c.ask_at ? '<button type="button" class="pill" id="askX">부탁 취소</button>' : '') + '<button type="button" class="pill pri" id="askGo">' + (c.ask_at ? '다시 부탁하기' : '부탁하기') + '</button></div></div>');
        $('#askGo').onclick = async function () {
            var b = this, note = $('#askT').value.trim().slice(0, 300), img = $('#askI').checked;
            if (left === 0) return toast('오늘 게시물 한도를 다 썼어요. 내 AI 키를 넣으면 한도가 없어져요', 2800);
            b.disabled = true;
            try { await rpc('zu_char_ask', { note: note, img: img, ck: ca.ckey }); Object.assign(charCfg, { ask_at: new Date().toISOString(), ask_post: note, ask_img: img }); closeSheet(); toast('부탁했어요. 곧 올라와요', 2000); render(); }
            catch (e) { b.disabled = false; toast('부탁을 못 했어요. 서버 규칙(schema.sql)이 최신인지 확인해 주세요', 2800); }
        };
        if ($('#askX')) $('#askX').onclick = async function () {
            try { await rpc('zu_char_ask', { note: null, img: false, ck: ca.ckey }); charCfg.ask_at = null; closeSheet(); toast('부탁을 취소했어요'); render(); } catch (e) { toast('못 취소했어요'); }
        };
    }
    function sheet(title, html) { $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; paintImgs($('#sheetBody')); }
    function ask(msg) {                       // 확인 창 (아이폰 홈 화면 앱에서 confirm() 이 막히는 일이 있어 앱 안에서 그림)
        return new Promise(function (done) {
            var d = document.createElement('div'); d.className = 'ask';
            d.innerHTML = '<div class="ask-card"><p></p><div class="ask-b"><button type="button" class="ask-no">취소</button><button type="button" class="ask-ok">확인</button></div></div>';
            d.querySelector('p').textContent = msg;
            var end = function (v) { d.remove(); done(v); };
            d.querySelector('.ask-no').onclick = function () { end(false); };
            d.querySelector('.ask-ok').onclick = function () { end(true); };
            d.onclick = function (e) { if (e.target === d) end(false); };
            document.body.appendChild(d);
        });
    }
    function closeSheet() { $('#sheet').hidden = true; }
    $('#sheetClose').innerHTML = ic('x');
    $('#sheetClose').onclick = closeSheet;
    $('#sheet').onclick = function (e) { if (e.target === this) closeSheet(); };

    // 새 버전이 올라오면 알아서 새로 (캐시 때문에 옛 화면이 남지 않게)
    async function checkBuild() {
        try {
            var me = (document.querySelector('meta[name=build]') || {}).content || ''; if (!me || me === 'dev') return;
            var r = await fetch(location.pathname + '?nb=' + Date.now(), { cache: 'no-store' }); var t = await r.text();
            var m = /<meta name="build" content="([^"]+)"/.exec(t);
            if (m && m[1] !== me && !writing() && !$('input:focus, textarea:focus')) { try { if (sessionStorage.getItem('zu_bt') === m[1]) return; sessionStorage.setItem('zu_bt', m[1]); } catch (e) {} location.reload(); }
        } catch (e) {}
    }
    function boot() { st = null; render(); }
    // 당겨서 새로고침: 맨 위에서 아래로 끌면 동그라미가 내려오고, 놓으면 새로 받아옴
    (function ptr() {
        var el = document.createElement('div'); el.id = 'ptr'; el.innerHTML = '<i class="spin"></i>'; document.body.appendChild(el);
        var y0 = null, dy = 0, busy = false, H = 64;
        var set = function (d, anim) { el.style.transition = anim ? 'transform .25s, opacity .25s' : 'none'; el.style.transform = 'translate(-50%,' + (d - 44) + 'px) rotate(' + d * 4 + 'deg)'; el.style.opacity = d > 4 ? Math.min(1, d / H) : 0; };
        var can = function (e) { return !busy && sess() && st && window.scrollY <= 0 && $('#sheet').hidden && !(e.target.closest && e.target.closest('textarea, input, .at-pick, .dm-list, .thread')); };
        document.addEventListener('touchstart', function (e) { y0 = e.touches.length === 1 && can(e) ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
        document.addEventListener('touchmove', function (e) {
            if (y0 === null) return; var d = e.touches[0].clientY - y0;
            if (d <= 0 || window.scrollY > 0) { dy = 0; set(0); return; }
            dy = Math.min(110, d * .5); set(dy); el.classList.toggle('ready', dy >= H);
        }, { passive: true });
        document.addEventListener('touchend', async function () {
            if (y0 === null) return; y0 = null;
            if (dy < H) { set(0, 1); return; }
            busy = true; el.classList.add('go'); set(H * .8, 1);
            try { await load(true); } catch (e) {}
            await new Promise(function (r) { setTimeout(r, 350); });
            el.classList.remove('go', 'ready'); set(0, 1); busy = false;
        });
    })();
    setInterval(function () { if (sess() && !document.hidden) load(); }, 30000);
    setInterval(function () { if ((view.p === 'dmt' || view.p === 'dmg') && sess() && !document.hidden) load(true, true); }, 10000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { load(); checkBuild(); } });
    setTimeout(checkBuild, 4000);
    restore().then(boot, boot);
})();

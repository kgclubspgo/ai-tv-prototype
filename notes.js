/* 수정 요청 사항: 말풍선을 누르면 열리고, 저장한 글은 이 페이지를 보는 사람 모두에게 쌓인다 */
(() => {
const $ = s => document.querySelector(s), box = $('#notes'), form = $('#nform'), list = $('#nlist'), msg = $('#nmsg'), text = $('#ntext'), name = $('#nname'), save = $('#nsave'), bub = $('#bubble button'), cnt = $('#ncount');
const say = t => { msg.textContent = t; msg.hidden = !t; };
const why = e => e?.code === 'denied' ? '이 페이지를 만든 사람만 할 수 있어요.' : e?.code === 'invalid_argument' ? '바꿀 권한이 없어요. 만든 사람에게 참여 권한을 요청해 주세요.' : e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요.' : '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';

/* 로컬에서 만들 때만 쓰는 저장소. 올린 페이지에서는 쓰지 않는다 */
function localDb() {
  const K = 'tv-notes', read = () => JSON.parse(localStorage[K] || '{}'), subs = [];
  const emit = () => { const o = read(), docs = Object.keys(o).sort((a, b) => o[b].at - o[a].at).map(id => ({id, data: () => o[id]})); subs.forEach(f => f({docs, metadata: {fromCache: false}})); };
  const put = async (id, d) => { const o = read(); o[id] = {...o[id], ...d}; localStorage[K] = JSON.stringify(o); emit(); };
  const c = {orderBy: () => c, limit: () => c, onSnapshot: f => { subs.push(f); emit(); }, add: d => put('n' + Date.now(), d), doc: id => ({update: d => put(id, d), delete: async () => { const o = read(); delete o[id]; localStorage[K] = JSON.stringify(o); emit(); }})};
  return {collection: () => c};
}

/* 깃허브 페이지에서는 Firebase 실시간 데이터베이스에 쌓인다. 보기와 쓰기는 누구나, 리젝, 해결, 삭제는 주인 계정만. 권한은 Firebase의 규칙이 지킨다 */
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const shared = location.hostname.endsWith('.github.io') || local && new URLSearchParams(location.search).has('fb');
const FB = {databaseURL: 'https://ai-tv-prototype-9be4b-default-rtdb.firebaseio.com', authDomain: 'ai-tv-prototype-9be4b.firebaseapp.com', projectId: 'ai-tv-prototype-9be4b', apiKey: 'AIzaSyCoc5qKYkdsH9YQyfdjju9sA29q9MhEJyI'};
let auth = null, me = null; // 주인이 로그인할 때만 불러온다
const loadAuth = () => auth ??= (async () => {
  const v = 'https://www.gstatic.com/firebasejs/12.7.0/firebase-', [a, m] = await Promise.all([import(v + 'app.js'), import(v + 'auth.js')]), o = m.getAuth(a.initializeApp(FB)); await o.authStateReady();
  return {o, login: () => m.signInWithPopup(o, new m.GoogleAuthProvider()), out: () => m.signOut(o)};
})().catch(e => { auth = null; throw e; });
function fireDb() {
  const at = (id, q = '') => `${FB.databaseURL}/feedback${id ? '/' + id : ''}.json${q}`, all = new Map();
  const send = async (url, method, body) => { const r = await fetch(url, {method, body: body && JSON.stringify(body)}); if (!r.ok) throw {code: r.status === 401 || r.status === 403 ? 'denied' : 'net'}; };
  const c = {orderBy: () => c, limit: () => c,
    onSnapshot: (f, fail) => {
      const es = new EventSource(at()); let got = false;
      const emit = () => { got = true; f({docs: [...all].filter(([, v]) => v && typeof v.text === 'string').sort((a, b) => b[1].at - a[1].at).map(([id, v]) => ({id, data: () => v})), metadata: {fromCache: false}}); };
      const on = merge => e => {
        const {path, data} = JSON.parse(e.data), [id, k] = path.split('/').slice(1);
        if (!id) { if (!merge) all.clear(); for (const x in data || {}) data[x] === null ? all.delete(x) : all.set(x, data[x]); }
        else if (k) all.set(id, {...all.get(id), [k]: data});
        else if (data === null) all.delete(id); else all.set(id, merge ? {...all.get(id), ...data} : data);
        emit();
      };
      es.addEventListener('put', on(false)); es.addEventListener('patch', on(true)); es.onerror = () => { if (es.readyState === 2 && !got) fail(); };
    },
    add: d => send(at(), 'POST', {...d, at: {'.sv': 'timestamp'}}),
    doc: id => ({update: async d => send(at(id, '?auth=' + await me.getIdToken()), 'PATCH', d), delete: async () => send(at(id, '?auth=' + await me.getIdToken()), 'DELETE')})};
  return {collection: () => c};
}

const rows = new Map(); let col = null;
const LABEL = {rejected: '리젝', resolved: '해결'};
const when = t => new Date(t).toLocaleString('ko-KR', {month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit'});
const setMenu = (li, on) => { li.querySelector('.nopt').setAttribute('aria-expanded', on); li.querySelector('.nact').hidden = !on; li.querySelector('[data-s=del]').textContent = '삭제'; delete li.dataset.sure; };
function row(id) {
  const li = document.createElement('li');
  li.innerHTML = '<div><p></p><small></small></div><button type="button" class="nopt" aria-expanded="false">옵션</button><span class="nact" hidden><button type="button" data-s="rejected">리젝</button><button type="button" data-s="resolved">해결</button><button type="button" data-s="del">삭제</button></span>';
  li.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || li.busy) return;
    if (b.className === 'nopt') { const on = li.querySelector('.nact').hidden; rows.forEach(r => setMenu(r, r === li && on)); if (on) li.scrollIntoView({block: 'nearest'}); return; }
    const s = b.dataset.s;
    if (s === 'del' && !li.dataset.sure) { li.dataset.sure = 1; b.textContent = '한 번 더 누르면 삭제'; return; }
    li.busy = true; say('');
    try { const d = col.doc(id); await (s === 'del' ? d.delete() : d.update({status: li.dataset.s === s ? 'open' : s})); setMenu(li, false); if (li.isConnected) li.querySelector('.nopt').focus(); else text.focus(); } catch (x) { say(why(x)); }
    li.busy = false;
  });
  return li;
}
function draw(docs) {
  const seen = new Set(); let open = 0, prev = null;
  for (const d of docs) {
    const v = d.data(), s = LABEL[v.status] ? v.status : 'open'; seen.add(d.id); if (s === 'open') open++;
    let li = rows.get(d.id); if (!li) rows.set(d.id, li = row(d.id));
    li.dataset.s = s; li.querySelector('p').textContent = String(v.text ?? '');
    li.querySelector('small').textContent = [v.name || '요청자 없음', v.at && when(v.at), LABEL[s]].filter(Boolean).join(' · ');
    for (const k in LABEL) li.querySelector(`[data-s=${k}]`).textContent = LABEL[k] + (k === s ? ' 취소' : '');
    const at = prev ? prev.nextSibling : list.firstChild; if (at !== li) list.insertBefore(li, at); prev = li;
  }
  for (const [id, li] of rows) if (!seen.has(id)) { li.remove(); rows.delete(id); }
  $('#nempty').hidden = docs.length > 0; $('#nempty').textContent = '아직 등록된 요청이 없어요.';
  cnt.textContent = open; cnt.hidden = !open; bub.setAttribute('aria-label', `수정 요청 사항, 확인할 글 ${open}개`);
}

/* 공개 페이지: 주인이 로그인했을 때만 옵션 버튼이 보인다 */
function gate() {
  const b = $('#nown'), set = on => { box.classList.toggle('guest', !on); b.textContent = on ? '로그아웃' : '관리자'; try { on ? localStorage['tv-own'] = 1 : delete localStorage['tv-own']; } catch {} };
  // 주인인지는 서버에 물어본다. 주소를 이 파일에 적지 않아도 되고, 화면만 고쳐서는 통과하지 못한다
  const check = async a => { me = a.o.currentUser; let ok = false; if (me) { const r = await fetch(`${FB.databaseURL}/owner.json?auth=${await me.getIdToken()}`); ok = r.ok; if (!ok && r.status !== 401 && r.status !== 403) throw 0; if (!ok) { me = null; await a.out(); } } set(ok); return ok; };
  b.hidden = false; set(false);
  let was = false; try { was = !!localStorage['tv-own']; } catch {}
  b.addEventListener('pointerenter', () => loadAuth().catch(() => {}), {once: true}); // 누르기 전에 불러와야 팝업이 막히지 않는다
  if (was) loadAuth().then(check).catch(() => {});
  b.addEventListener('click', async () => {
    if (b.disabled) return; b.disabled = true; say('');
    try { const a = await loadAuth(); if (me) { me = null; await a.out(); set(false); } else { await a.login(); if (!await check(a)) say('이 계정으로는 관리할 수 없어요.'); } }
    catch (e) { say(/closed|cancelled/.test(e?.code) ? '' : /blocked/.test(e?.code) ? '팝업이 막혔어요. 이 사이트의 팝업을 허용해 주세요.' : '로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); }
    b.disabled = false;
  });
}

const off = '여기서는 요청을 저장할 수 없어요. claude.ai에 로그인한 뒤 다시 열어 주세요.';
const ready = (async () => {
  let db = null; try { db = await window.claude?.use('db'); } catch {}
  if (!db && shared) { db = fireDb(); gate(); } else if (!db && local) db = localDb();
  if (!db) { $('#nempty').hidden = true; say(off); return; }
  col = db.collection('feedback');
  const slow = setTimeout(() => say('글을 아직 불러오지 못했어요. 연결되면 자동으로 나타나요.'), 10000); let loaded = false;
  col.orderBy('at', 'desc').limit(1000).onSnapshot(s => { if (s.metadata.fromCache && !s.docs.length) return; if (!s.metadata.fromCache && !loaded) { loaded = true; clearTimeout(slow); say(''); } draw(s.docs); },
    () => { clearTimeout(slow); say('글을 불러오지 못했어요. 새로고침해 주세요.'); });
})();

form.addEventListener('submit', async e => {
  e.preventDefault(); const t = text.value.trim(); if (!t) return text.focus();
  save.disabled = true; save.textContent = '저장 중'; say('');
  await ready;
  try {
    if (!col) throw 0;
    const n = name.value.trim(); await col.add({text: t, name: n, status: 'open', at: Date.now()});
    try { localStorage['tv-name'] = n; } catch {}
    if (text.value.trim() === t) text.value = ''; list.scrollTop = 0;
  } catch (x) { say(col ? why(x) : off); }
  save.disabled = false; save.textContent = '저장'; text.focus();
});
const show = on => { box.hidden = !on; bub.setAttribute('aria-expanded', on); if (on) text.focus(); else bub.focus(); };
bub.addEventListener('click', () => show(box.hidden)); $('#nclose').addEventListener('click', () => show(false));
/* 글을 쓰는 동안 키가 TV 리모컨으로 가지 않게 */
for (const el of [box, $('#bubble')]) el.addEventListener('keydown', e => { if (el === box || e.key === 'Enter' || e.key === ' ') e.stopPropagation(); if (el === box && e.key === 'Escape' && !e.isComposing) show(false); });
try { name.value = localStorage['tv-name'] || ''; } catch {}
})();

/* 수정 요청 사항: 말풍선을 누르면 열리고, 저장한 글은 이 페이지를 보는 사람 모두에게 쌓인다 */
(() => {
const $ = s => document.querySelector(s), box = $('#notes'), form = $('#nform'), list = $('#nlist'), msg = $('#nmsg'), text = $('#ntext'), name = $('#nname'), save = $('#nsave'), bub = $('#bubble button'), cnt = $('#ncount');
const say = t => { msg.textContent = t; msg.hidden = !t; };
const why = e => e?.code === 'denied' ? '이 페이지를 만든 사람만 할 수 있어요.' : e?.code === 'invalid_argument' ? '바꿀 권한이 없어요. 만든 사람에게 참여 권한을 요청해 주세요.' : e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요.' : '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';

/* 로컬에서 만들 때만 쓰는 저장소. 올린 페이지에서는 쓰지 않는다 */
function localDb() {
  return {collection: n => {
    const K = n === 'feedback' ? 'tv-notes' : 'tv-' + n, read = () => JSON.parse(localStorage[K] || '{}'), subs = [];
    const emit = () => { const o = read(), docs = Object.keys(o).map(id => ({id, data: () => o[id]})); subs.forEach(f => f({docs, metadata: {fromCache: false}})); };
    const put = async (id, d) => { const o = read(); d ? o[id] = d : delete o[id]; localStorage[K] = JSON.stringify(o); emit(); };
    const c = {orderBy: () => c, limit: () => c, onSnapshot: f => { subs.push(f); emit(); }, add: d => put('n' + Date.now(), d), doc: id => ({set: d => put(id, d), update: d => put(id, {...read()[id], ...d}), delete: () => put(id)})};
    return c;
  }};
}
/* 글, 답변, 반응을 세 묶음에 나눠 담고 글마다 모아서 보여준다 (claude.ai와 로컬) */
function packStore(db) {
  const F = db.collection('feedback'), R = db.collection('replies'), E = db.collection('reacts'), last = {};
  const docs = k => last[k]?.docs.map(d => [d.id, d.data()]) || [];
  return {
    watch(f, fail) {
      const emit = () => {
        if (!last.f) return; const m = new Map(docs('f').map(([id, v]) => [id, {...v, replies: {}, reacts: {}}]));
        for (const [id, r] of docs('r')) if (m.has(r.note)) m.get(r.note).replies[id] = r;
        for (const [id, r] of docs('e')) if (m.has(r.note)) m.get(r.note).reacts[id] = true;
        f([...m]);
      };
      const on = k => s => { if (s.metadata.fromCache && !s.docs.length) return; last[k] = s; emit(); };
      F.orderBy('at', 'desc').limit(1000).onSnapshot(on('f'), fail);
      R.orderBy('at', 'desc').limit(1000).onSnapshot(on('r'), () => {}); E.orderBy('at', 'desc').limit(1000).onSnapshot(on('e'), () => {});
    },
    add: d => F.add({...d, at: Date.now()}), status: (id, status) => F.doc(id).update({status, gone: status === 'deleted' ? Date.now() : null}),
    reply: (id, d) => R.add({...d, note: id, at: Date.now()}), react: (id, key, on) => on ? E.doc(key).set({note: id, at: Date.now()}) : E.doc(key).delete(),
    unreply: async (id, ids) => { for (const r of ids) await R.doc(r).delete(); },
    del: async id => { await F.doc(id).delete(); for (const [r, v] of docs('r')) if (v.note === id) await R.doc(r).delete(); for (const [r, v] of docs('e')) if (v.note === id) await E.doc(r).delete(); }
  };
}

/* 깃허브 페이지에서는 Firebase 실시간 데이터베이스에 쌓인다. 보기, 쓰기, 답변은 누구나, 반응, 리젝, 해결, 삭제는 주인 계정만. 답변과 반응은 그 글 안에 담긴다. 권한은 Firebase의 규칙이 지킨다 */
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const shared = location.hostname.endsWith('.github.io') || local && new URLSearchParams(location.search).has('fb');
const FB = {databaseURL: 'https://ai-tv-prototype-9be4b-default-rtdb.firebaseio.com', authDomain: 'ai-tv-prototype-9be4b.firebaseapp.com', projectId: 'ai-tv-prototype-9be4b', apiKey: 'AIzaSyCoc5qKYkdsH9YQyfdjju9sA29q9MhEJyI'};
let auth = null, me = null; // 주인이 로그인할 때만 불러온다
const loadAuth = () => auth ??= (async () => {
  const v = 'https://www.gstatic.com/firebasejs/12.7.0/firebase-', [a, m] = await Promise.all([import(v + 'app.js'), import(v + 'auth.js')]), o = m.getAuth(a.initializeApp(FB)); await o.authStateReady();
  return {o, login: () => m.signInWithPopup(o, new m.GoogleAuthProvider()), out: () => m.signOut(o)};
})().catch(e => { auth = null; throw e; });
function fireStore() {
  const at = (path = '', q = '') => `${FB.databaseURL}/feedback${path}.json${q}`; let all = {};
  const send = async (url, method, body) => { const r = await fetch(url, {method, body: body && JSON.stringify(body)}); if (!r.ok) throw {code: r.status === 401 || r.status === 403 ? 'denied' : 'net'}; };
  const mine = async () => '?auth=' + await me.getIdToken(), now = {'.sv': 'timestamp'};
  return {
    watch(f, fail) {
      const es = new EventSource(at()); let got = false;
      const put = (keys, v) => { if (!keys.length) { all = v || {}; return; } let o = all; for (const k of keys.slice(0, -1)) o = o[k] ??= {}; const k = keys.at(-1); v === null ? delete o[k] : o[k] = v; };
      const on = merge => e => {
        const {path, data} = JSON.parse(e.data), keys = path.split('/').filter(Boolean);
        if (merge) for (const k in data) put([...keys, ...k.split('/')], data[k]); else put(keys, data);
        got = true; f(Object.entries(all).filter(([, v]) => v && typeof v.text === 'string'));
      };
      es.addEventListener('put', on(false)); es.addEventListener('patch', on(true)); es.onerror = () => { if (es.readyState === 2 && !got) fail(); };
    },
    add: d => send(at(), 'POST', {...d, at: now}), status: async (id, status) => send(at('/' + id, await mine()), 'PATCH', {status, gone: status === 'deleted' ? now : null}), del: async id => send(at('/' + id, me ? await mine() : ''), 'DELETE'), // 한 달 지난 글은 누가 열어도 지워진다
    reply: (id, d) => send(at(`/${id}/replies`), 'POST', {...d, at: now}), react: async (id, key, on) => send(at(`/${id}/reacts/${key}`, await mine()), on ? 'PUT' : 'DELETE', on || undefined),
    unreply: async (id, ids) => { const a = await mine(); for (const r of ids) await send(at(`/${id}/replies/${r}`, a), 'DELETE'); }
  };
}

const rows = new Map(); let db = null;
const LABEL = {rejected: '리젝', resolved: '해결', deleted: '삭제'}, MONTH = 30 * 864e5, SURE = {purge: '완전 삭제', del: '삭제'}, swept = new Set(),
  lists = {open: list, resolved: $('#nl-resolved'), rejected: $('#nl-rejected'), deleted: $('#nl-deleted')}, EMO = {up: ['따봉', '👍'], yep: ['넵', '<i class="yep">넵</i>']};
const who = (() => { const n = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0'); try { return localStorage['tv-who'] ||= n() + n(); } catch { return n() + n(); } })(); // 내 반응을 알아보는 이 브라우저의 번호
const when = t => new Date(t).toLocaleString('ko-KR', {month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit'});
const shut = el => { if (!el) return; const o = el.querySelector(':scope>.nopt'), d = el.querySelector(':scope>.nact [data-s=purge],:scope>.nbar [data-s=del]'); if (o) { o.setAttribute('aria-expanded', false); el.querySelector(':scope>.nact').hidden = true; } d.textContent = SURE[d.dataset.s]; delete el.dataset.sure; };
const place = (ul, li, prev) => { const at = prev ? prev.nextSibling : ul.firstChild; if (at !== li) ul.insertBefore(li, at); return li; };

/* 따봉과 넵은 관리자만 누른다. 남긴 반응은 누구에게나 보인다 */
const lock = () => { const g = box.classList.contains('guest'); box.querySelectorAll('[data-e]').forEach(b => b.disabled = g); };
/* 글 하나 또는 답변 하나. note는 글 번호, rid는 답변 번호(글이면 없음) */
function row(note, rid) {
  const li = document.createElement('li'), key = rid || note; li.className = rid ? 'nrep' : 'nitem';
  li.innerHTML = `<div class="nb"><p></p><small></small></div>${rid ? '' : '<button type="button" class="nopt" aria-expanded="false">옵션</button><span class="nact" hidden><button type="button" data-s="rejected">리젝</button><button type="button" data-s="resolved">해결</button><button type="button" data-s="deleted">삭제</button><button type="button" data-s="open">되살리기</button><button type="button" data-s="purge">완전 삭제</button></span>'}
    <div class="nbar">${Object.entries(EMO).map(([k, [n, e]]) => `<button type="button" class="no" data-e="${k}" aria-label="${n}" aria-pressed="false">${e}<b></b></button>`).join('')}<button type="button" class="nre">답변</button>${rid ? '<button type="button" class="ndel" data-s="del">삭제</button>' : ''}</div><ul class="nsub"></ul>`;
  li.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.closest('li') !== li || b.closest('form') || li.busy) return;
    if (b.className === 'nopt') { const on = li.querySelector('.nact').hidden; rows.forEach(shut); if (on) { b.setAttribute('aria-expanded', true); li.querySelector('.nact').hidden = false; } return; }
    if (b.className === 'nre') return answer(li, note, rid);
    const s = b.dataset.s, k = b.dataset.e;
    if (SURE[s] && !li.dataset.sure) { li.dataset.sure = 1; b.textContent = `한 번 더 누르면 ${SURE[s]}`; return; }
    li.busy = true; say('');
    try {
      if (k) { await db.react(note, `${key}~${k}~${who}`, b.getAttribute('aria-pressed') !== 'true'); }
      else if (SURE[s]) { await (rid ? db.unreply(note, [rid, ...li.kids]) : db.del(note)); text.focus({preventScroll: true}); }
      else { await db.status(note, li.dataset.s === s ? 'open' : s); shut(li); (li.offsetParent ? li.querySelector('.nopt') : text).focus({preventScroll: true}); }
    } catch (x) { say(why(x)); }
    li.busy = false;
  });
  return li;
}
/* 답변 쓰는 칸은 한 번에 하나만 열린다 */
const af = document.createElement('form'); af.className = 'nans';
af.innerHTML = '<input maxlength="30" placeholder="이름" aria-label="이름" autocomplete="off"><input maxlength="1000" placeholder="답변을 작성해 주세요" aria-label="답변" autocomplete="off"><button>등록</button>';
const [an, at] = af.querySelectorAll('input'), ab = af.querySelector('button'); let aim = null;
function answer(li, note, rid) {
  if (af.parentNode === li) return af.remove();
  if (aim?.key !== (rid || note)) at.value = '';
  aim = {key: rid || note, note, rid}; an.value ||= name.value; li.insertBefore(af, li.querySelector(':scope>.nsub')); (an.value ? at : an).focus({preventScroll: true}); af.scrollIntoView({block: 'nearest'});
}
af.addEventListener('keydown', e => { if (e.key === 'Enter' && e.isComposing) e.preventDefault(); if (e.key === 'Escape' && !e.isComposing) { e.stopPropagation(); const b = af.parentNode.querySelector('.nre'); af.remove(); b.focus(); } });
af.addEventListener('submit', async e => {
  e.preventDefault(); const t = at.value.trim(), n = an.value.trim(), to = aim; if (!t) return at.focus(); if (ab.disabled) return;
  ab.disabled = true; say('');
  try { await db.reply(to.note, {text: t, name: n, ...(to.rid ? {to: to.rid} : {})}); try { localStorage['tv-name'] = n; } catch {} name.value ||= n; if (aim === to) { at.value = ''; const li = af.parentNode; af.remove(); li?.querySelector('.nre').focus({preventScroll: true}); } }
  catch (x) { say(why(x)); }
  ab.disabled = false;
});

function draw(notes) {
  const seen = new Set(); const prev = {}, n = {open: 0, resolved: 0, rejected: 0, deleted: 0};
  // 삭제한 지 한 달이 지난 글은 보여주지 않고 저장소에서도 지운다
  notes = notes.filter(([id, v]) => { if (v.status !== 'deleted' || !(v.gone < Date.now() - MONTH)) return true; if (!swept.has(id)) { swept.add(id); Promise.resolve(db.del(id)).catch(() => {}); } });
  const get = (note, rid) => { const k = rid || note; seen.add(k); let li = rows.get(k); if (!li) rows.set(k, li = row(note, rid)); return li; };
  const fill = (li, v, tail, reacts, to) => {
    const p = li.querySelector('p'), t = String(v.text ?? ''); p.textContent = t; if (to) { const s = document.createElement('span'); s.textContent = '@' + to + ' '; p.prepend(s); }
    li.querySelector('small').textContent = [v.name || (li.className === 'nitem' ? '요청자 없음' : '이름 없음'), v.at && when(v.at), tail].filter(Boolean).join(' · ');
    for (const k in EMO) { const all = reacts.filter(r => r[1] === k), b = li.querySelector(`:scope>.nbar [data-e=${k}]`); b.querySelector('b').textContent = all.length || ''; b.classList.toggle('no', !all.length); b.setAttribute('aria-pressed', all.some(r => r[2] === who)); b.setAttribute('aria-label', `${EMO[k][0]} ${all.length}개`); }
  };
  for (const [id, v] of notes.sort((a, b) => (b[1].gone || b[1].at) - (a[1].gone || a[1].at))) {
    const s = LABEL[v.status] ? v.status : 'open', li = get(id), reps = Object.entries(v.replies || {}).filter(([, r]) => typeof r?.text === 'string').sort((a, b) => a[1].at - b[1].at), R = new Map(reps); n[s]++;
    const re = {}; for (const k in v.reacts || {}) { const r = k.split('~'); (re[r[0]] ||= []).push(r); }
    li.dataset.s = s; fill(li, v, s === 'deleted' && v.gone ? `${Math.max(1, Math.ceil((v.gone + MONTH - Date.now()) / 864e5))}일 뒤 완전 삭제` : '', re[id] || []); prev[s] = place(lists[s], li, prev[s]);
    const g = document.createElement('span'); g.className = 'nbdg'; g.dataset.s = s; g.textContent = LABEL[s] + '됨'; if (s !== 'open') li.querySelector('small').prepend(g);
    for (const k of ['rejected', 'resolved']) li.querySelector(`.nact [data-s=${k}]`).textContent = LABEL[k] + (k === s ? ' 취소' : '');
    // 답변은 글 아래, 답변의 답변은 그 답변 아래에 모인다. 더 깊은 답변은 누구에게 쓴 글인지 이름을 붙인다
    const root = r => { let k = r; for (let n = 0; n < 99 && R.has(R.get(k).to); n++) k = R.get(k).to; return k; }, ends = new Map(), kids = new Map(); let end = null;
    for (const [rid, r] of reps) for (let k = r.to, n = 0; R.has(k) && n < 99; k = R.get(k).to, n++) kids.set(k, [...kids.get(k) || [], rid]);
    for (const [rid, r] of reps) {
      const top = root(rid), el = get(id, rid); el.kids = kids.get(rid) || [];
      fill(el, r, '', re[rid] || [], top !== rid && r.to !== top ? R.get(r.to).name || '이름 없음' : '');
      if (top === rid) end = place(li.querySelector(':scope>.nsub'), el, end); else ends.set(top, place(get(id, top).querySelector(':scope>.nsub'), el, ends.get(top)));
    }
  }
  for (const [id, li] of rows) if (!seen.has(id)) { li.remove(); rows.delete(id); }
  lock(); $('#nempty').hidden = n.open > 0; $('#nempty').textContent = notes.length ? '새로 확인할 요청이 없어요.' : '아직 등록된 요청이 없어요.';
  for (const k in LABEL) box.querySelector(`[data-b=${k}] b`).textContent = n[k];
  const open = n.open;
  cnt.textContent = open; cnt.hidden = !open; bub.setAttribute('aria-label', `수정 요청 사항, 확인할 글 ${open}개`);
}

/* 공개 페이지: 주인이 로그인했을 때만 옵션 버튼이 보인다 */
function gate() {
  const b = $('#nown'), set = on => { box.classList.toggle('guest', !on); lock(); b.textContent = on ? '로그아웃' : '관리자'; try { on ? localStorage['tv-own'] = 1 : delete localStorage['tv-own']; } catch {} };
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
  let c = null; try { c = await window.claude?.use('db'); } catch {}
  if (c || !shared && local) db = packStore(c || localDb()); else if (shared) { db = fireStore(); gate(); }
  if (!db) { $('#nempty').hidden = true; say(off); return; }
  const slow = setTimeout(() => say('글을 아직 불러오지 못했어요. 연결되면 자동으로 나타나요.'), 10000); let loaded = false;
  db.watch(notes => { if (!loaded) { loaded = true; clearTimeout(slow); say(''); } draw(notes); }, () => { clearTimeout(slow); say('글을 불러오지 못했어요. 새로고침해 주세요.'); });
})();

form.addEventListener('submit', async e => {
  e.preventDefault(); const t = text.value.trim(); if (!t) return text.focus();
  save.disabled = true; save.textContent = '저장 중'; say('');
  await ready;
  try {
    if (!db) throw 0;
    const n = name.value.trim(); await db.add({text: t, name: n, status: 'open'});
    try { localStorage['tv-name'] = n; } catch {}
    if (text.value.trim() === t) text.value = ''; list.scrollTop = 0;
  } catch (x) { say(db ? why(x) : off); }
  save.disabled = false; save.textContent = '저장'; text.focus();
});
const show = on => { box.hidden = !on; bub.setAttribute('aria-expanded', on); if (on) text.focus(); else bub.focus(); };
/* 해결됨, 리젝됨, 삭제됨은 접어 두고 하나씩 펼친다 */
box.querySelectorAll('.nfold').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-expanded') !== 'true'; box.querySelectorAll('.nfold').forEach(x => { const o = on && x === b; x.setAttribute('aria-expanded', o); x.nextElementSibling.hidden = !o; }); }));
bub.addEventListener('click', () => show(box.hidden)); $('#nclose').addEventListener('click', () => show(false));
/* 글을 쓰는 동안 키가 TV 리모컨으로 가지 않게 */
for (const el of [box, $('#bubble')]) el.addEventListener('keydown', e => { if (el === box || e.key === 'Enter' || e.key === ' ') e.stopPropagation(); if (el === box && e.key === 'Escape' && !e.isComposing) show(false); });
try { name.value = localStorage['tv-name'] || ''; } catch {}
})();

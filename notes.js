/* 수정 요청 사항: 말풍선을 누르면 열리고, 저장한 글은 이 페이지를 보는 사람 모두에게 쌓인다 */
(() => {
const $ = s => document.querySelector(s), box = $('#notes'), form = $('#nform'), list = $('#nlist'), msg = $('#nmsg'), text = $('#ntext'), name = $('#nname'), save = $('#nsave'), bub = $('#bubble button'), cnt = $('#ncount');
const say = t => { msg.textContent = t; msg.hidden = !t; };
const why = e => e?.code === 'invalid_argument' ? '바꿀 권한이 없어요. 만든 사람에게 참여 권한을 요청해 주세요.' : e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요.' : '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';

/* 로컬에서 만들 때만 쓰는 저장소. 올린 페이지에서는 쓰지 않는다 */
function localDb() {
  const K = 'tv-notes', read = () => JSON.parse(localStorage[K] || '{}'), subs = [];
  const emit = () => { const o = read(), docs = Object.keys(o).sort((a, b) => o[b].at - o[a].at).map(id => ({id, data: () => o[id]})); subs.forEach(f => f({docs, metadata: {fromCache: false}})); };
  const put = async (id, d) => { const o = read(); o[id] = {...o[id], ...d}; localStorage[K] = JSON.stringify(o); emit(); };
  const c = {orderBy: () => c, limit: () => c, onSnapshot: f => { subs.push(f); emit(); }, add: d => put('n' + Date.now(), d), doc: id => ({update: d => put(id, d), delete: async () => { const o = read(); delete o[id]; localStorage[K] = JSON.stringify(o); emit(); }})};
  return {collection: () => c};
}

/* 깃허브 페이지에서는 저장소의 이슈가 요청이 된다. 열쇠를 페이지에 넣을 수 없으므로 쓰기는 깃허브 화면에서 마친다 */
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const repo = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] + '/' + (location.pathname.split('/')[1] || location.hostname) : local && new URLSearchParams(location.search).get('gh');
function githubDb() {
  const TAG = '[요청] ', page = 'https://github.com/' + repo + '/issues/'; let next, fail, last = 0;
  const load = async () => {
    if (Date.now() - last < 4000) return; last = Date.now();
    try {
      const r = await fetch('https://api.github.com/repos/' + repo + '/issues?state=all&per_page=100', {cache: 'no-store'}); if (!r.ok) throw 0;
      const docs = (await r.json()).filter(i => !i.pull_request && i.title.startsWith(TAG)).map(i => {
        const m = /^([^]*?)(?:\n\n— ([^\n]*))?$/.exec((i.body || i.title.slice(TAG.length)).replace(/\r/g, '').trim());
        return {id: String(i.number), data: () => ({text: m[1], name: m[2] || i.user?.login, at: Date.parse(i.created_at), status: i.state === 'open' ? 'open' : i.state_reason === 'completed' ? 'resolved' : 'rejected'})};
      });
      next({docs, metadata: {fromCache: false}});
    } catch { fail(); }
  };
  addEventListener('focus', () => next && load());
  const go = u => open(u, '_blank', 'noopener');
  const c = {orderBy: () => c, limit: () => c, onSnapshot: (f, e) => { next = f; fail = e; load(); },
    add: async d => { go(page + 'new?' + new URLSearchParams({title: TAG + d.text.replace(/\s+/g, ' ').slice(0, 40), body: d.text + (d.name ? '\n\n— ' + d.name : '')})); return '열린 깃허브 창에서 Create를 누르면 등록돼요. 돌아오면 여기에 나타나요.'; },
    doc: id => ({update: async d => { go(page + id); return d.status === 'open' ? '열린 깃허브 창에서 Reopen을 누르면 취소돼요.' : `열린 깃허브 창에서 ${d.status === 'resolved' ? 'Close as completed' : 'Close as not planned'}를 누르면 줄이 그어져요.`; },
      delete: async () => { go(page + id); return '열린 깃허브 창 오른쪽 아래의 Delete issue를 누르면 삭제돼요. 저장소 주인만 할 수 있어요.'; }})};
  return {collection: () => c};
}
if (repo) text.maxLength = 600;

const rows = new Map(); let col = null, sent = null;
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
    try { const d = col.doc(id), m = await (s === 'del' ? d.delete() : d.update({status: li.dataset.s === s ? 'open' : s})); if (typeof m === 'string') say(m); setMenu(li, false); if (li.isConnected) li.querySelector('.nopt').focus(); else text.focus(); } catch (x) { say(why(x)); }
    li.busy = false;
  });
  return li;
}
function draw(docs) {
  if (sent && docs.some(d => d.data().text === sent)) { if (text.value.trim() === sent) text.value = ''; sent = null; say(''); }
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

const off = '여기서는 요청을 저장할 수 없어요. claude.ai에 로그인한 뒤 다시 열어 주세요.';
const ready = (async () => {
  let db = null; try { db = await window.claude?.use('db'); } catch {}
  if (!db && repo) db = githubDb(); else if (!db && local) db = localDb();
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
    const n = name.value.trim(); const m = await col.add({text: t, name: n, status: 'open', at: Date.now()});
    try { localStorage['tv-name'] = n; } catch {}
    if (typeof m === 'string') { say(m); sent = t; } else if (text.value.trim() === t) text.value = ''; list.scrollTop = 0;
  } catch (x) { say(col ? why(x) : off); }
  save.disabled = false; save.textContent = '저장'; text.focus();
});
const show = on => { box.hidden = !on; bub.setAttribute('aria-expanded', on); if (on) text.focus(); else bub.focus(); };
bub.addEventListener('click', () => show(box.hidden)); $('#nclose').addEventListener('click', () => show(false));
/* 글을 쓰는 동안 키가 TV 리모컨으로 가지 않게 */
for (const el of [box, $('#bubble')]) el.addEventListener('keydown', e => { if (el === box || e.key === 'Enter' || e.key === ' ') e.stopPropagation(); if (el === box && e.key === 'Escape' && !e.isComposing) show(false); });
try { name.value = localStorage['tv-name'] || ''; } catch {}
})();

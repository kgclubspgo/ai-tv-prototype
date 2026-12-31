(() => {
'use strict';
const $ = s => document.querySelector(s), tv = $('#tv'), scr = $('#screen'), askEl = $('#ask');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const won = n => n.toLocaleString('ko-KR') + '원';
const I = {cast: '<path d="M4 9V5h16v14h-6M4 13a6 6 0 0 1 6 6M4 17a2 2 0 0 1 2 2"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', go: '<path d="M5 12h14M13 6l6 6-6 6"/>', web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', hdmi: '<path d="M4 8h16v5l-3 4H7l-3-4zM8 12h8"/>', more: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M17 14v6M14 17h6"/>', play: '<path d="M7 5l12 7-12 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>'};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const SUN = `<svg class="wx" viewBox="0 0 48 48" role="img" aria-label="맑음"><path d="M24 3v6M24 39v6M3 24h6M39 24h6M9.2 9.2l4.2 4.2M34.6 34.6l4.2 4.2M38.8 9.2l-4.2 4.2M13.4 34.6l-4.2 4.2" stroke="#f6b45c" stroke-width="3.6" stroke-linecap="round"/><circle cx="24" cy="24" r="10.5" fill="url(#gSun)"/><ellipse cx="20.5" cy="19.5" rx="4.6" ry="3" fill="#fff" opacity=".6" transform="rotate(-35 20.5 19.5)"/></svg>`;
/* 실제 시각과 날씨. 시각은 보는 사람의 기기, 날씨는 서울 기준(Open-Meteo). 날씨를 못 받으면 처음 문구를 그대로 둔다 */
const wx = (label, body) => `<svg class="wx" viewBox="0 0 48 48" role="img" aria-label="${label}">${body}</svg>`;
const CLOUD = (c = '#fff', y = 0) => `<path transform="translate(0 ${y})" d="M14 37a8.5 8.5 0 0 1-.6-17A12 12 0 0 1 36.200 18.600 9.300 9.300 0 0 1 35 37Z" fill="${c}"/>`;
const drops = (c, d) => `<path d="${d}" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`, MOON = '<path d="M31 6A18 18 0 1 0 42 30 15 15 0 0 1 31 6Z" fill="#ffe39a"/>';
const WX = {
  sun: () => SUN, moon: () => wx('맑은 밤', MOON), cloud: () => wx('흐림', CLOUD('#d3dcec', -5) + CLOUD('#fff', 3)),
  part: night => wx('구름 조금', (night ? `<g transform="translate(14 -2) scale(.7)">${MOON}</g>` : '<circle cx="32" cy="15" r="10" fill="url(#gSun)"/>') + CLOUD('#fff', 3)),
  rain: () => wx('비', CLOUD('#fff', -8) + drops('#8fc4ff', 'M15 36l-2 6M25 36l-2 6M35 36l-2 6')), snow: () => wx('눈', CLOUD('#fff', -8) + drops('#fff', 'M14 37v.1M24 37v.1M34 37v.1M19 43.500v.1M29 43.500v.1')),
  fog: () => wx('안개', CLOUD('#ffffffd9', -9) + drops('#ffffffd9', 'M9 36h30M14 43h20')), storm: () => wx('천둥번개', CLOUD('#fff', -8) + '<path d="M26 27l-8 11h6l-2 8 9-12h-6l3-7Z" fill="#ffd24a"/>')
};
// 날씨 번호(WMO) → [이름, 그림, 문장]
const sky = c => c === 0 ? ['맑음', 'sun', '맑아요'] : c <= 2 ? ['구름 조금', 'part', '구름이 조금 있어요'] : c === 3 ? ['흐림', 'cloud', '흐려요'] : c <= 48 ? ['안개', 'fog', '안개가 꼈어요'] : c >= 95 ? ['천둥번개', 'storm', '천둥번개가 쳐요'] : c >= 71 && c <= 77 || c === 85 || c === 86 ? ['눈', 'snow', '눈이 와요'] : ['비', 'rain', '비가 와요'];
const deg = t => (t = Math.round(t), t < 0 ? `영하 ${-t}도` : `${t}도`);
let air = {code: 0, t: -2, max: 5, day: 1};
const wxIcon = () => { const k = sky(air.code)[1]; return k === 'sun' && !air.day ? WX.moon() : WX[k](!air.day); }, wxLine = () => `${wxIcon()}${sky(air.code)[0]}, ${deg(air.t)}`;
const clock = (d = new Date()) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`, today = () => new Date().toLocaleDateString('ko-KR', {month: 'long', day: 'numeric', weekday: 'long'});
const part = () => { const h = new Date().getHours(); return h >= 5 && h < 11 ? '아침' : h >= 11 && h < 17 ? '오후' : h >= 17 && h < 22 ? '저녁' : '밤'; }, hail = () => part() === '밤' ? '편안한 밤입니다' : `좋은 ${part()}입니다`;
const live = () => { for (const [k, f] of [['clock', clock], ['today', today]]) document.querySelectorAll(`[data-t=${k}]`).forEach(x => { const v = f(); if (x.textContent !== v) x.textContent = v; }); };
const weather = async () => {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=37.57&longitude=126.98&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max&timezone=Asia%2FSeoul&forecast_days=1'), {current: c, daily: d} = await r.json();
    if (![c.temperature_2m, c.weather_code, d.temperature_2m_max[0]].every(Number.isFinite)) return;
    air = {code: c.weather_code, t: c.temperature_2m, max: d.temperature_2m_max[0], day: c.is_day}; document.querySelectorAll('[data-t=wx]').forEach(x => x.innerHTML = wxLine());
  } catch {}
};
setInterval(live, 2000); weather(); setInterval(weather, 9e5);
const btn = (a, t, c = '') => `<button class="f btn ${c}" data-a="${a}">${t}</button>`;

let st = 'off', sheet = null, playing = true, vol = 18, vpos = 0, track = 0, musicOn = true, color = 0, plan = 0, last = '시청', busy = false, timers = [], ctrlT, slideT, photos = null, micOK = false, rec = null, user = false;
const pic = (n, x) => `<img class="poster ${n}" src="thumbs/${n}.${x}" alt="">`, POSTER = pic('eunsu', 'webp'), SEA = '<span class="poster sea"><img class="fg" src="thumbs/sea.webp" alt=""></span>', COOK = pic('cook', 'webp');
const later = (f, ms) => timers.push(setTimeout(f, ms));
const clearT = () => { timers.forEach(clearTimeout); timers = []; busy = false; tv.classList.remove('scan', 'okay'); };

const COLORS = [['레드', '#a83a3c', '#7c2429'], ['네이비', '#46557f', '#2e3a5e'], ['카멜', '#b8977a', '#8d6f56']];
const TRACKS = [['느린 아침', '오르막 산책', '#8fb4da'], ['창가의 빛', '윤슬', '#b3aede'], ['첫차', '도시의 새벽', '#d4b0d6'], ['커피 두 잔', '모닝 재즈 트리오', '#e8adb3'], ['눈 오는 골목', '겨울 소품집', '#93bccb']];
const APPS = [['넷플릭스', 'netflix'], ['티빙', 'tving'], ['유튜브', 'youtube'], ['디즈니+', 'disney'], ['쿠팡플레이', 'coupangplay'], ['웨이브', 'wavve'], ['왓챠', 'watcha'], ['LG채널'], ['Apple TV', 'appletv']];
const LGCH = `<svg class="ico" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#a50034"/><text x="50" y="52" text-anchor="middle" font-size="42" font-weight="800" fill="#fff">LG</text><text x="50" y="77" text-anchor="middle" font-size="19" font-weight="600" fill="#fff">채널</text></svg>`; // LG채널은 TV 전용이라 스토어 아이콘이 없다
const PLANS = [ // 이름, 가격, 공통 기능, [항목, 내용]
  {n: 'Free', p: '무료', d: 'AI검색, 추천, TV제어', l: [['AI 개인화', '이용정보 기반'], ['생성형 AI', '기본 기능 체험'], ['이용 계정 및 권한', '기본']]},
  {n: 'AI Plus', p: '$4.99', d: 'AI검색, 추천, TV제어', l: [['AI 개인화', '선호 콘텐츠와 이용 맥락을 기억하는 심화 개인화'], ['생성형 AI', '이미지, 음악 및 복합형 콘텐츠 생성'], ['이용 계정 및 권한', '1개 계정 구독, 구독 계정에 권한 부여']]}];

// 홈 카드: 게스트와 각자의 프로필이 다르다
const GUEST = [['watch', '시청'], ['music', '음악'], ['family', '패밀리'], ['rec', '추천']];
// 리모컨을 쥔 사람. 시연 메뉴의 ‘사람 변경’으로 바꾸고, 지문을 대면 이 사람으로 인증된다
const WHO = [{n: '현우', f: 'hyunwoo', t: [['watch', '시청'], ['youtube', '유튜브', 1], ['netflix', '넷플릭스', 1], ['sports', '스포츠']]}, {n: '수인', f: 'suin', s: () => `좋아하는 ${part()} 음악을 모아 뒀어요.`, t: [['watch', '시청'], ['disney', '디즈니+', 1], ['music', '음악'], ['family', '패밀리']]}];
let who = WHO[0], crowd = 1, away = false, classic = false, full = false, held = true, guest = false, picked = false; const bare = () => full && !held; // 전체 화면에서 가상 리모컨을 숨겼으면 지문 대신 확인 버튼을 쓴다
// TV 앞 사람 수, 아무도 없어서 멈췄는지, 기존 리모컨(지문 센서 없음)인지
const GROUP = {2: {s: '두 분이 함께 보기 좋은 콘텐츠를 모았어요.', t: [['watch', '시청'], ['netflix', '넷플릭스', 1], ['music', '음악'], ['rec', '추천']]}, 4: {s: '아이와 함께 보기 좋은 콘텐츠를 모았어요.', t: [['watch', '시청'], ['family', '패밀리'], ['disney', '디즈니+', 1], ['youtube', '유튜브', 1]]}};
const known = () => user && crowd > 0; // TV 앞에 아무도 없으면 홈은 게스트로 돌아간다
const mate = () => WHO[1 - WHO.indexOf(who)], tiles = () => GROUP[crowd] ? GROUP[crowd].t : known() ? who.t : GUEST;
const names = () => crowd === 4 ? '가족 여러분' : crowd === 2 ? `${who.n}님, ${mate().n}님` : who.n + '님';
const me = () => { const g = crowd === 4 ? [who.f, mate().f, 'son', 'kid'] : crowd === 2 ? [who.f, mate().f] : [who.f]; return g.map(f => `<i class="av">${face(f)}</i>`).join('') + `<b>${crowd === 4 ? '우리 가족' : crowd === 2 ? `${who.n} 외 1명` : who.n}</b>`; };
const GAMES = [['농구', '인천 코멧 대 대전 파일럿', '오후 5:00'], ['배구', '수원 스파크 대 광주 메이플', '오후 7:00'], ['축구', '제주 마린 대 강릉 파인', '오후 7:30'], ['아이스하키', '춘천 글레이셔 대 안양 볼트', '오후 9:00']];

const VIEW = {
  app: () => { const i = (APPS.find(p => p[0] === app) || [])[1]; return `<section class="scr launch">${i ? `<img class="ico" src="icons/${i}.jpg" alt="">` : app === 'LG채널' ? LGCH : ''}<h1>${app}</h1><p>시연에서는 앱 실행 화면까지만 보여드려요</p>${btn('back', '돌아가기')}</section>`; },
  sports: () => `<section class="scr"><div class="top"><h1>스포츠</h1></div><div class="famg"><button class="f card" data-a="x:서울 노바 대 부산 스톰">${THUMB.court()}<span class="cap"><b>서울 노바 78 : 74 부산 스톰</b>농구, 4쿼터 3분 12초 남음</span></button>
    <div class="day games"><h2>오늘 경기</h2><ul>${GAMES.map(([k, t, h]) => `<li><div><b>${t}</b><span>${k}</span></div><b>${h}</b></li>`).join('')}</ul>${btn('alarm', '경기 시작 알림 받기', 'pri')}</div></div></section>`,
  off: () => `<section class="scr off"><div class="glare abs"></div><p>${full ? `${held ? '리모컨의 전원을' : '확인 버튼을'} 누르거나 화면을 클릭해 TV를 켜세요` : '리모컨의 전원을 눌러 TV를 켜세요'}</p><div class="led abs"></div></section>`,
  boot: () => `<section class="scr boot"></section>`,
  home: () => `<section class="scr home"><div class="top"><div class="when"><b data-t="clock">${clock()}</b><div><span data-t="today">${today()}</span><br><span data-t="wx">${wxLine()}</span></div></div><div class="row"><div class="me" role="status">${known() ? me() : `<i class="av">${print()}</i><b id="as">게스트</b>`}</div><button class="f btn sub" data-a="go:subs"><i class="orb"></i>AI 구독</button></div></div>
    <div class="say"><h1>${known() ? names() + ', ' : ''}${hail()}</h1><p>${GROUP[crowd] ? GROUP[crowd].s : known() ? who.s ? who.s() : vpos ? '보던 ‘빛나라 은수’ 예고편을 이어서 볼 수 있어요.' : '‘빛나라 은수’ 예고편이 새로 올라왔어요.' : '오늘은 무엇을 함께 볼까요?'}</p></div>
    <div class="tiles">${tiles().map(([k, t, app]) => `<button class="f tile" data-a="${app ? 'app' : 'go'}:${app ? t : k}" data-n="${t}">${app ? `<img class="ico" src="icons/${k}.jpg" alt="">` : TILE[k]()}<b>${t}</b></button>`).join('')}</div></section>`,
  watch: () => `<section class="scr watch"><h2>${user ? '보던 콘텐츠' : '지금 인기 있는 콘텐츠'}</h2><div class="cont">
    ${[['play', '빛나라 은수', '예고편', POSTER, vpos / 52 * 100], ['x:심해의 이웃들', '심해의 이웃들', '다큐멘터리 2부', SEA, 34], ['x:오늘의 한 그릇', '오늘의 한 그릇', '떡볶이 편', COOK, 81]].map(([a, t, s, g, p], i) => `<button class="f card paused ${i ? '' : 'wide'}" data-a="${a}">${g}<span class="cap"><b>${t}</b>${s}${user && p ? `<div class="bar"><i style="width:${p}%"></i></div>` : ''}</span></button>`).join('')}</div>
    <h2>Apps</h2><div class="apps">${APPS.map(([n, i]) => `<button class="f app" data-a="app:${n}">${i ? `<img class="ico" src="icons/${i}.jpg" alt="">` : LGCH}${n}</button>`).join('')}</div></section>`,
  play: () => `<section class="scr play"><div id="vid"><video id="v" src="${vsrc}" playsinline loop preload="auto"></video></div>
    <div class="ctrl"><h2>빛나라 은수 예고편</h2><div class="bar"><i id="pb"></i></div><span class="time" id="tm"></span></div>
    <div id="sheet" aria-live="polite"></div></section>`,
  music: () => { const t = TRACKS[track]; return `<section class="scr music"><div class="now"><svg class="disc" viewBox="0 0 320 320" aria-hidden="true"><g class="${musicOn ? 'spin' : ''}"><circle cx="160" cy="160" r="156" fill="url(#gG)" stroke="#fff" stroke-width="2"/><circle cx="160" cy="160" r="128" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><circle cx="160" cy="160" r="98" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><path d="M160 160L60 40A158 158 0 0 1 110 10Z" fill="#fff" opacity=".5"/><circle cx="160" cy="160" r="62" fill="${t[2]}"/><path d="M160 98A62 62 0 0 1 160 222Z" fill="#fff" opacity=".45"/></g><circle cx="160" cy="160" r="8" fill="#fff"/></svg>
    <div><p>${part()}에 듣기 좋은 음악</p><h1>${t[0]}</h1><p>${t[1]}</p><div class="bar"><i style="width:${22 + track * 11}%"></i></div><div class="row">${btn('mt', musicOn ? ic('pause') + '일시정지' : ic('play') + '재생', 'pri')}${btn('mn', '다음 곡')}</div></div></div>
    <div class="list">${TRACKS.map((t, i) => `<button class="f alb" data-a="tr:${i}" aria-pressed="${i === track}"><i style="background:radial-gradient(circle at 70% 34%,#ffffffd9,#ffffff40 34%,transparent 62%),${t[2]}"></i><b>${t[0]}</b><span>${t[1]}</span></button>`).join('')}</div></section>`; },
  family: () => `<section class="scr fam"><div class="top"><h1>우리 가족</h1>${btn('photos', '내 사진으로 바꾸기', 'sub')}</div><div class="famg"><div class="phs">${pics().slice(0, 4).map((p, i) => `<button class="f ph" data-a="amb:${i}" aria-label="${esc(p.t)} 크게 보기">${p.h()}<span>${esc(p.t)}</span></button>`).join('')}</div>
    <div class="day"><h2>오늘 가족 일정</h2><ul>${[['wife', '지은', '치과 예약', '오후 2:00'], ['son', '도윤', '축구 교실', '오후 4:30'], ['kid', '하린', '피아노 학원', '오후 5:00'], ['gran', '할머니', '영상 통화', '오후 8:00']].map(([w, n, t, h]) => `<li>${face(w)}<div><b>${n}</b><span>${t}</span></div><b>${h}</b></li>`).join('')}</ul>${btn('x:영상 통화', '할머니께 영상 통화', 'pri')}</div></div></section>`,
  rec: () => `<section class="scr rec"><h1>${user ? who.n + '님을 위한 추천' : '오늘의 추천'}</h1><p class="lead">${user ? '최근 일주일 동안 본 콘텐츠를 바탕으로 골랐어요' : '많은 분들이 함께 보고 있는 콘텐츠예요'}</p><div class="recs">${[['play', '빛나라 은수', user ? '가족 드라마를 좋아하셔서' : '드라마', POSTER], ['x:화성에서 온 편지', '화성에서 온 편지', user ? '다큐멘터리를 끝까지 보셔서' : '다큐멘터리', pic('mars', 'webp')], ['x:비 오는 날의 우산', '비 오는 날의 우산', user ? '잔잔한 드라마를 좋아하셔서' : '드라마', pic('rain', 'webp')], ['x:심해의 이웃들', '심해의 이웃들', user ? '아이들과 함께 보기 좋아서' : '다큐멘터리', SEA]].map(([a, t, s, g]) => `<button class="f card paused" data-a="${a}">${g}<span class="cap"><b>${t}</b><p>${s}</p></span></button>`).join('')}</div></section>`,
  subs: () => `<section class="scr subs"><h1>AI 구독</h1><p class="lead">요금제를 고르고 ${classic || bare() ? '확인 버튼으로' : '지문으로'} 바로 시작하세요.</p><div class="plans">${PLANS.map((p, i) => `<button class="f plan" data-a="plan:${i}"><span class="planh"><b>${p.n}</b><em>${i === plan ? '이용 중' : '선택하기'}</em></span><span class="price">${p.p}</span><span class="pd">${p.d}</span>${p.l.map(([k, v]) => `<span class="pl"><i>${k}</i><span>${v}</span></span>`).join('')}</button>`).join('')}</div></section>`,
  subpay: () => `<section class="scr auth"><h1 id="at">${PLANS[want].n} 구독을 시작할까요?</h1>${classic || bare() ? '' : print()}<p id="as">${PLANS[want].p}. ${classic || bare() ? '리모컨의 확인 버튼을 누르면' : '지문 센서에 손가락을 올리면'} 구독이 시작됩니다</p>${classic || bare() ? btn('yes', '구독 시작하기', 'pri') : ''}</section>`,
  amb: () => `<section class="scr amb ${ambSet === PH ? '' : 'low'}">${ambSet.map((p, i) => `<div class="im ${i === slide ? 'on' : ''}">${p.h()}</div>`).join('')}<div class="leg"><b data-t="clock">${clock()}</b><span id="cap">${esc(ambSet[slide].t)}</span></div><div id="gr"></div></section>`
};
let want = 1, slide = 0, app = '', appFrom = 'home', wantFamily = false;
const AMB = ['photos/family1.webp', 'photos/family2.webp'].map(u => ({t: '12월 29일 화요일', h: () => `<img src="${u}" alt="가족 사진">`})); // TV를 끄면 나오는 사진
let ambSet = AMB;
const PH = PHOTOS.map(p => ({t: p.t, h: p.s})); // 패밀리 화면의 그림
const pics = () => photos || PH;

let litT;
function go(n) {
  if (classic && !['off', 'boot', 'amb'].includes(n)) user = !guest; // 지문 센서가 없으면 고른 사용자로 바로 들어간다
  away = false;
  if (n === 'family' && !user) { closeAsk(); wantFamily = true; return toast('지문 센서를 누르면 우리 가족 화면이 열려요'); }
  wantFamily = false;
  if ($('#v')) { vpos = $('#v').currentTime; $('#v').pause(); }
  clearT(); clearInterval(slideT); closeAsk(true); stopMic();
  if (n === 'boot') { tv.getAnimations().forEach(x => { if (x.animationName === 'sky') x.currentTime = 0; }); const r = $('#remote'); r.classList.add('lit'); clearTimeout(litT); litT = setTimeout(() => r.classList.remove('lit'), 2800); }
  const was = st, old = n === 'home' && !['off', 'boot', 'amb', 'home'].includes(st) && scr.firstElementChild;
  st = n; sheet = null; tv.classList.remove('asking');
  tv.querySelectorAll('.under,.over,.skin').forEach(x => x.remove()); old && old.remove(); scr.innerHTML = VIEW[n]();
  if (n === 'play') {
    playing = true; const v = $('#v'); v.currentTime = vpos; sound(); run();
    v.ontimeupdate = v.onloadedmetadata = paint; paint(); showCtrl();
  }
  if (n === 'amb') slideT = setInterval(() => { const im = scr.querySelectorAll('.im'); im[slide].classList.remove('on'); slide = (slide + 1) % im.length; im[slide].classList.add('on'); $('#cap').textContent = ambSet[slide].t; }, 7000);
  const f = n === 'home' ? scr.querySelector(`[data-n="${last}"]`) || scr.querySelector('.tile') : scr.querySelector('.tiles .f,.famg .card,.cont .f,.recs .f,.phs .f,.plans .f,.f');
  f ? f.focus({preventScroll: true}) : document.activeElement?.blur();
  hint(); if (old) fold(old, ['subs', 'subpay'].includes(was) && scr.querySelector('.sub') || f);
}
const re = sel => { scr.innerHTML = VIEW[st](); scr.firstElementChild.style.animation = 'none'; scr.querySelector(sel)?.focus(); hint(); };

/* 재생 */
const mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
// 서버가 구간 요청을 지원하지 않으면 앞뒤 이동이 안 되므로 영상을 미리 받아 둔다. 실패하면 원래 주소로 재생한다
let vsrc = 'video/watch.mp4';
fetch(vsrc).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const u = URL.createObjectURL(b), t = document.createElement('video'); t.onloadedmetadata = () => { vsrc = u; }; t.preload = 'metadata'; t.src = u; }).catch(() => {});
function paint() { const v = $('#v'); if (!v) return; const d = v.duration || 0; $('#pb').style.width = (d ? v.currentTime / d * 100 : 0) + '%'; $('#tm').textContent = `${playing ? '' : '일시정지  '}${mm(Math.floor(v.currentTime))} / ${mm(Math.floor(d))}`; }
// 소리 재생이 막힌 브라우저에서는 소리 없이라도 재생한다
function run() { const v = $('#v'); if (!v) return; if (!playing) return v.pause(); v.play().catch(e => { if (e.name === 'NotAllowedError' && !v.muted) { v.muted = true; v.play().catch(() => {}); } }); }
function sound() { const v = $('#v'); if (v) v.volume = vol / 50 * (rec ? .2 : 1); } // 음성을 듣는 동안은 작게
function showCtrl() { const c = $('.ctrl'); if (!c) return; c.classList.remove('gone'); clearTimeout(ctrlT); ctrlT = setTimeout(() => playing && st === 'play' && c.classList.add('gone'), 3000); }
const hideCtrl = () => { clearTimeout(ctrlT); $('.ctrl')?.classList.add('gone'); };
const toggle = () => { away = false; playing = !playing; $('#v').muted = false; run(); paint(); showCtrl(); }, seek = d => { const v = $('#v'); v.currentTime = Math.max(0, Math.min((v.duration || 0) - .1, v.currentTime + d)); paint(); showCtrl(); };
const q = t => `<div class="q"><i class="orb"></i>${t}</div>`;
// 영상에서 눈으로 확인한 장면들: [끝나는 초, 장소, 설명, 단서]
const SCENES = [
  [3, '손님을 맞는 응접 공간', '두 사람이 회색 의자에 마주 앉아 있어요. 벽 장식과 큰 화분이 놓인 실내예요.', '의자, 화분, 벽 장식'],
  [7, '학교 상담실', '교복을 입은 학생들과 어른들이 긴 탁자에 모여 있어요. 뒤쪽 벽에는 게시판이 있어요.', '교복, 게시판, 긴 탁자'],
  [11, '재판이 열린 법정', '판사가 자리에 앉아 있고, 양쪽에 사람들이 서 있어요.', '판사석 명패, 법복'],
  [16, '한식당', '나무 창살로 꾸민 식당이에요. 벽에 찌개 사진이 크게 붙어 있어요.', '음식 사진, 나무 창살, 계산대'],
  [18, '주택가 골목', '벽돌담과 축대가 있는 골목이에요. 뒤에 흰색 차가 서 있어요.', '벽돌담, 주차된 차'],
  [22, '밤거리의 가게 앞', '불 켜진 가게가 보이는 길가에서 세 사람이 마주쳤어요.', '가게 간판, 가로등'],
  [23.2, '사무실', '벽에 액자가 걸려 있고, 뒤에 옷걸이와 검은 가방이 보여요.', '액자, 옷걸이'],
  [31, '밤의 동네 길', '가로등이 켜진 어두운 길에서 다투고 있어요.', '가로등, 담장'],
  [34, '결혼사진이 걸린 실내', '벽에 결혼사진이 걸려 있고, 그 아래에 꽃이 놓여 있어요.', '결혼사진, 꽃병'],
  [38, '밝은 거실', '흰 벽과 나무 문이 있는 실내예요. 장식장에 큰 도자기가 놓여 있어요.', '도자기, 나무 문'],
  [44, '불빛이 비치는 밤길', '나무가 늘어선 길에서 두 사람이 손을 잡고 이야기해요.', '나무, 자동차 불빛'],
  [99, '건물 앞 주차장', '두 사람이 주차된 차들을 사이에 두고 마주 서 있어요.', '주차된 차, 큰 건물']];
let askAt = 0, shot = null;
// AI를 부른 순간의 화면을 잡아 둔다. 묻는 동안 영상이 흘러가도 그 장면에 답하기 위해서
function snap() { const v = $('#v'); if (!v || !v.videoWidth) return; askAt = v.currentTime; shot = document.createElement('canvas'); shot.width = v.videoWidth; shot.height = v.videoHeight; shot.getContext('2d').drawImage(v, 0, 0); }
const SHEET = {
  place: () => { const [, h, p, clue] = SCENES.find(x => askAt < x[0]) || SCENES.at(-1); return `<div class="pic" id="shot"></div><div class="txt">${q('여기 장소 어디야?')}<h1>${h}</h1><p>${p}</p><div class="row">${btn('say:저 가방 뭐야?', '저 가방 뭐야?', 'pri')}${btn('close', '닫기')}</div></div>
    <dl><div><dt>물어본 장면</dt><dd>예고편 ${mm(Math.floor(askAt))}</dd></div><div><dt>알아본 단서</dt><dd>${clue}</dd></div><div><dt>실제 촬영지</dt><dd>확인된 정보가 없어요</dd></div></dl>`; },
  bag: () => { const c = COLORS[color]; return `<div class="pic">${S('-190 -140 380 280', `<rect x="-190" y="-140" width="380" height="280" fill="#f4dccb"/><ellipse cy="104" rx="130" ry="14" fill="#17202e" opacity=".16"/><g transform="translate(0 20) scale(1.12)">${bag(c[1], c[2])}</g>`)}</div><div class="txt">${q('저 가방 뭐야?')}<div class="ttl"><h1>모노아 플랩 숄더백</h1><span class="price">${won(248000)}</span></div><p>드라마 속 빨간 가방과 닮은 상품이에요. 각진 덮개에 금색 잠금 장식이 달린 소가죽 가방으로, 어깨에 메거나 크로스로 멜 수 있어요.</p><div class="row">${btn('buy', '구매하기', 'pri')}${btn('wish', '찜하기')}${btn('close', '닫기')}</div></div>
    <dl><div><dt>색상, ${c[0]}</dt><dd class="row" style="margin-top:.5rem">${COLORS.map((k, i) => `<button class="f sw" data-a="col:${i}" aria-label="${k[0]}" aria-pressed="${i === color}" style="background:${k[1]}"></button>`).join('')}</dd></div><div><dt>크기</dt><dd>가로 26cm, 세로 17cm</dd></div><div><dt>배송</dt><dd>12월 31일 목요일 도착, 무료</dd></div></dl>`; },
  pay: () => `<dl style="width:23rem;padding-left:1.6rem"><div><dt>상품</dt><dd>플랩 숄더백, ${COLORS[color][0]} 1개</dd></div><div><dt>받는 곳</dt><dd>${who.n}님 집</dd></div><div><dt>결제 수단</dt><dd>등록된 카드</dd></div><div><dt>도착</dt><dd>12월 31일 목요일</dd></div></dl><div class="txt"><h1>${won(248000)}을 결제할까요?</h1><p id="as">${classic || bare() ? '리모컨의 확인 버튼을 누르면' : '리모컨의 지문 센서에 손가락을 올리면'} 바로 결제됩니다.</p><div class="row">${classic || bare() ? btn('yes', '결제하기', 'pri') : ''}${btn('bag', '돌아가기')}</div><p class="note">시연용 예시 상품이며 실제로 결제되지 않습니다.</p></div>${classic || bare() ? '' : `<div class="touch" style="width:21rem">${print()}</div>`}`,
  done: () => `<div class="pic">${S('-190 -140 380 280', `<rect x="-190" y="-140" width="380" height="280" fill="#a9b4dc"/><path d="M-110-10H110V110H-110Z" fill="#c98a4b"/><path d="M40-10H110V110H40Z" fill="#a86f35"/><path d="M-110-10L-150-50H-30L0-10ZM110-10L150-50H30L0-10Z" fill="#e0a868"/><g transform="translate(0 -40) scale(.72)">${bag(COLORS[color][1], COLORS[color][2])}</g><path d="M-110 8H110V110H-110Z" fill="#c98a4b"/><path d="M40 8H110V110H40Z" fill="#a86f35"/><rect x="-22" y="8" width="44" height="34" fill="#fff1da"/>`)}</div><div class="txt"><h1>구매를 마쳤어요</h1><p>플랩 숄더백 ${COLORS[color][0]} 1개를 주문했어요. 12월 31일 목요일에 도착하고, 배송이 시작되면 TV와 휴대폰으로 알려드릴게요.</p><div class="row">${btn('close', '드라마 계속 보기', 'pri')}</div></div><dl><div><dt>결제 금액</dt><dd>${won(248000)}</dd></div><div><dt>인증</dt><dd>${who.n}님 ${classic || bare() ? '리모컨 확인' : '지문'}</dd></div></dl>`
};
function openSheet(n, sel) {
  clearT(); closeAsk(true); sheet = n; const p = $('.play'); p.classList.add('half'); p.classList.toggle('zoom', n === 'bag');
  $('#sheet').innerHTML = SHEET[n](); if (n === 'place' && shot) $('#shot').append(shot); $('#sheet').scrollTop = 0; ($('#sheet').querySelector(sel || '.pri') || $('#sheet .f')).focus({preventScroll: true}); hint();
}
function closeSheet() { clearT(); sheet = null; $('.play').classList.remove('half', 'zoom'); document.activeElement?.blur(); hideCtrl(); hint(); }

/* AI 질문 */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let micGone = !SR;
const input = ph => `<input id="askin" aria-label="AI에게 물어보기" placeholder="${ph}">`;
const form = ph => `<form class="askbox" autocomplete="off"><i class="orb"></i>${input(ph)}</form>`;
const chips = a => `<div class="chips">${a.map(t => btn('say:' + t, t)).join('')}</div>`;
let from = null; // AI를 열기 전에 고르던 항목
function openAsk() {
  if (['off', 'boot', 'subpay'].includes(st)) return st === 'boot' ? undefined : toast(st === 'off' ? '먼저 전원을 켜 주세요' : '구독을 먼저 마쳐 주세요');
  if (st === 'amb') return near() ? mic() : approach();
  if (!askEl.hidden) return mic();
  if (sheet) { sheet = null; $('.play').classList.remove('half', 'zoom'); }
  from = document.activeElement; if (st === 'play') snap(); tv.classList.add('asking'); askEl.hidden = false;
  const list = st === 'play' ? ['여기 장소 어디야?', '저 가방 뭐야?', '오늘 날씨 어때?'] : ['볼만한 영화 추천해줘', '오늘 날씨 어때?', '지금 몇 시야?'];
  askEl.innerHTML = `<div class="ans" id="ans" aria-live="polite" hidden></div><div class="sug">${list.map(t => btn('say:' + t, `“${t}”`)).join('')}</div>
    <form class="askbox" autocomplete="off">${micGone ? '<span class="aii">' : '<button type="button" class="aii" data-a="mic" id="mic" aria-label="음성으로 말하기">'}<img src="ai/icon.png" alt="">${micGone ? '</span>' : '</button>'}${input('무엇이든 물어보세요')}</form>`;
  new MutationObserver(() => $('#ans') && ($('#ans').hidden = false)).observe($('#ans'), {childList: true});
  $('#askin').focus(); if (micOK) mic(); hint();
}
function closeAsk(quiet) { if (askEl.hidden) return; stopMic(); askEl.hidden = true; askEl.innerHTML = ''; tv.classList.remove('asking'); if (!quiet) { if (st === 'play') hideCtrl(); else (scr.contains(from) ? from : scr.querySelector('.f'))?.focus(); hint(); } }
function say(t) { // 추천 질문을 입력창에 써 넣은 뒤 묻기
  if (busy) return; if (!$('#askin')) openAsk(); const i = $('#askin'); if (!i) return; busy = true; let n = 0; i.value = '';
  const type = () => { if (!i.isConnected) return; i.value = t.slice(0, ++n); n < t.length ? later(type, 45) : later(() => { busy = false; ask(t); }, 250); }; type();
}
function ask(t) {
  t = t.trim(); if (!t || busy) return; busy = true; stopMic(); $('.askbox')?.classList.add('busy'); const a = $('#ans'); if (a) a.textContent = '확인하고 있어요';
  later(() => { busy = false; $('.askbox')?.classList.remove('busy'); answer(t); }, 900);
}
function reply(t, icon = '') { wake(); const a = $('#ans'); if (a) a.innerHTML = icon + `<span>${esc(t)}</span>`; const i = $('#askin'); if (i) { i.value = ''; i.focus(); } }
function answer(t) {
  const has = r => r.test(t);
  if (st === 'play') {
    if (has(/가방|백|bag/i)) return openSheet(has(/구매|사줘|살래|주문|결제/) ? 'pay' : 'bag');
    if (has(/어디|장소|위치|동네|촬영/)) return openSheet('place');
    if (has(/구매|주문|결제|살래|사줘/)) return openSheet('pay');
    if (has(/누구|여자|배우/)) return reply('‘빛나라 은수’는 은수와 빛나, 두 사람의 이야기예요. 화면 속 인물을 한 명씩 알려드리는 기능은 아직 없어요.');
    if (has(/멈춰|정지/)) { closeAsk(); playing = false; run(); paint(); return showCtrl(); }
  }
  if (has(/꺼|끄기|종료/)) return power();
  const named = [['유튜브', /유튜브|유투브/], ['넷플릭스', /넷플/]].find(p => has(p[1])); if (named) { closeAsk(true); return openApp(named[0]); }
  if (has(/스포츠|경기|농구|축구|배구/)) return go('sports');
  if (has(/음악|노래/)) return go('music');
  if (has(/가족|일정|사진/)) return go('family');
  if (has(/추천|볼만/)) return go('rec');
  if (has(/드라마|이어|보던|은수|빛나/)) return go('play');
  if (has(/시청|티비|TV|앱/i)) return go('watch');
  if (has(/^홈|홈으로|처음/)) return go('home');
  if (has(/몇 ?시|시간/)) return reply(`지금은 ${new Date().toLocaleTimeString('ko-KR', {hour: 'numeric', minute: 'numeric'}).replace(/(\d+):0?(\d+)/, (_, h, m) => +m ? `${h}시 ${m}분` : `${h}시`)}이에요.`.replace('시이에요', '시예요'));
  if (has(/날씨|추워|기온/)) return reply(`지금 서울은 ${sky(air.code)[2]}. 기온은 ${deg(air.t)}, 오늘 최고 기온은 ${deg(air.max)}예요.`, wxIcon());
  if (has(/가방/)) return reply('드라마를 보면서 물어보시면 화면 속 가방을 찾아드릴게요.');
  reply(st === 'play' ? '이 프로토타입은 장소와 가방에 대해 답할 수 있어요. 위의 질문을 골라 보세요.' : '이 프로토타입은 드라마, 음악, 가족 일정, 추천, 날씨를 도와드려요.');
}
function stopMic() { if (rec) { const r = rec; rec = null; try { r.abort(); } catch {} } $('#mic')?.classList.remove('live'); sound(); }
function mic() {
  if (micGone || rec) return rec ? stopMic() : undefined;
  try {
    const r = rec = new SR(); r.lang = 'ko-KR'; r.interimResults = true; let txt = '';
    try { sessionStorage.tvResume = st; sessionStorage.tvUser = user ? 1 : ''; } catch {}
    r.onstart = () => { micOK = true; try { delete sessionStorage.tvResume; } catch {} $('#mic')?.classList.add('live'); sound(); if ($('#ans')) $('#ans').textContent = '듣고 있어요'; };
    r.onresult = e => { txt = [...e.results].map(x => x[0].transcript).join(''); if ($('#askin')) $('#askin').value = txt; };
    r.onerror = e => { if (/not-allowed|audio-capture|service/.test(e.error) && rec === r) { micOK = false; micGone = true; $('#mic')?.setAttribute('disabled', ''); reply('여기서는 음성 입력을 쓸 수 없어요. 글로 입력해 주세요.'); } };
    r.onend = () => { if (rec !== r) return; rec = null; $('#mic')?.classList.remove('live'); sound(); if (txt) ask(txt); };
    r.start();
  } catch { rec = null; }
}

/* AI 화면 닫기: 5초 동안 조작이 없거나 AI 키를 다시 누르면 사라진다. 결제 확인 중에는 저절로 닫지 않는다 */
const IDLE = 5000; let idleT;
function wake() { clearTimeout(idleT); if (!askEl.hidden || sheet && sheet !== 'pay') idleT = setTimeout(expire, IDLE); }
function expire() {
  if (busy || rec || !askEl.hidden && $('#askin').value) return wake();
  askEl.hidden ? closeSheet() : closeAsk();
}
function aiKey() {
  if (st === 'off') { user = false; last = '시청'; go('boot'); return later(() => { go('home'); later(openAsk, 600); }, 1000); } // 꺼져 있으면 켜고 바로 AI를 연다
  if (askEl.hidden && !sheet) return openAsk();
  if (sheet && busy) return; // 지문 결제 중
  clearT(); askEl.hidden ? closeSheet() : closeAsk();
}
['keydown', 'input', 'pointerdown', 'pointermove'].forEach(t => addEventListener(t, wake, true));

/* 지문, 전원, 사람 인식 */
// 카드가 왼쪽부터 차례로 돌아 나가고, 옆면이 보이는 순간 내용이 바뀌어 돌아 들어온다
const warm = ['youtube', 'netflix', 'disney'].map(k => { const i = new Image(); i.src = `icons/${k}.jpg`; i.decode?.().catch(() => {}); return i; }); // 전환 순간에 아이콘이 늦게 뜨지 않게
function flip(old) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  scr.querySelectorAll('.tile').forEach((t, i) => {
    const now = t.innerHTML, at = (deg, s) => ({transform: `perspective(110rem) rotateY(${deg}deg) scale(${s * (document.activeElement === t ? 1.035 : 1)})`});
    t.innerHTML = old[i]; t.style.willChange = 'transform';
    t.animate([at(0, 1), at(90, .9)], {duration: 300, delay: i * 120, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'both'}).onfinish = e => {
      t.innerHTML = now; e.target.cancel();
      t.animate([{...at(-90, .9), easing: 'cubic-bezier(.15,.6,.3,1)'}, {...at(9, 1.01), offset: .68, easing: 'ease-in-out'}, at(0, 1)], {duration: 720}).onfinish = () => { t.style.willChange = ''; };
    };
  });
}
function swap() { // 지금 화면을 이 사람의 것으로 바꾼다
  if (st !== 'home') { st === 'play' ? hint() : re('.f'); return toast(guest ? '게스트로 바꿨어요' : who.n + '님 프로필로 바꿨어요'); }
  turn();
}
function turn() {
  const t = [...scr.querySelectorAll('.tile')], n = Math.max(0, t.indexOf(document.activeElement)), old = t.map(x => x.innerHTML);
  last = tiles()[n][1]; re(`[data-n="${last}"]`); scr.firstElementChild.classList.add('hello'); flip(old);
}
const seated = () => asleep() && !near() ? picked && !guest ? WHO.indexOf(who) : 2 : known() ? WHO.indexOf(who) : 2; // 메뉴에 표시할 사용자. 2는 게스트
function change(n) { // 0 현우, 1 수인, 2 게스트
  picker(); if (busy || st === 'boot') return;
  if (st === 'subpay' || st === 'play' && sheet === 'pay') return toast('결제를 마친 뒤 바꿀 수 있어요');
  if (n === seated() && (picked || !asleep())) return;
  guest = n === 2; if (!guest) who = WHO[n]; picked = asleep();
  if (near()) { $('#gr').innerHTML = ''; user = false; return approach(); }
  if (asleep()) { hint(); return toast(`TV를 켜면 ${guest ? '게스트로' : who.n + '님으로'} 시작해요`); }
  closeAsk(true);
  if (guest) { user = false; return st === 'family' ? go('home') : swap(); }
  if (classic) { user = true; crowd ||= 1; } user && crowd ? swap() : finger();
}
function finger() {
  if (busy || st === 'boot') return;
  if (st === 'off') return toast('먼저 전원을 켜 주세요');
  if (st === 'amb') { user = !guest; return go('home'); }
  const pay = st === 'play' && sheet === 'pay', sub = st === 'subpay', login = !pay && !sub, as = t => { const e = $('#as'); e ? e.textContent = t : toast(t); };
  if (login && known()) return toast(who.n + '님으로 이미 인증했어요');
  busy = true; tv.classList.add('scan'); as(login && st === 'home' ? '확인 중' : '확인하고 있어요');
  later(() => { tv.classList.add('okay'); if (!login) as(pay ? '결제가 승인됐어요' : who.n + '님, 확인됐어요');
    later(() => {
      user = true; guest = false; crowd ||= 1; // 지문을 댔다면 앞에 사람이 있다
      if (pay) return openSheet('done');
      if (sub) { plan = want; go('subs'); return toast(`${PLANS[plan].n} 구독을 시작했어요`); }
      clearT(); if (wantFamily) return go('family'); swap();
    }, login ? 350 : 800); }, 1200);
}
function power() {
  if (st === 'boot') return;
  user = false;
  if (st === 'amb') return go('off'); // 켜짐 → 가족 사진 → 완전히 꺼짐
  if (st === 'off') { last = '시청'; go('boot'); return later(() => { go('home'); if (!classic && !guest) later(finger, 450); }, 1000); } // 누른 손가락의 지문을 켜지면서 함께 읽는다
  guest = picked = false; slide = 0; ambSet = photos || AMB; go('amb');
}
const near = () => st === 'amb' && !!$('.greet:not(.bye)'); // 지금 TV 앞에 사람이 있는지
function leave() {
  clearT(); stopMic(); user = false; const g = $('.greet'); g.classList.add('bye'); document.activeElement?.blur();
  setTimeout(() => g.remove(), 600); hint();
}
function approach() {
  if (st === 'off') { slide = 0; ambSet = photos || AMB; go('amb'); } // 완전히 꺼져 있어도 사람을 알아보고 맞이한다
  if (st !== 'amb' || near()) return; user = !guest; crowd ||= 1;
  $('#gr').innerHTML = `<div class="greet"><h1>${known() ? names() + ', ' : ''}무엇을 도와드릴까요?</h1><div class="ans" id="ans" hidden></div>${form('말하거나 입력하세요')}${chips(crowd === 4 ? ['아이와 볼만한 영화 추천해줘', '신나는 음악 틀어줘', '오늘 가족 일정 알려줘'] : ['보던 드라마 이어서 보여줘', '잔잔한 음악 틀어줘', '오늘 가족 일정 알려줘'])}</div>`;
  new MutationObserver(() => $('#ans') && ($('#ans').hidden = false)).observe($('#ans'), {childList: true}); $('#askin').focus(); hint();
}
/* 시연 메뉴: TV 앞 사람 수, 리모컨 종류 */
const asleep = () => st === 'off' || st === 'amb', pops = {change: $('#whos'), person: $('#crowd'), range: $('#far')};
let range = 2; // TV 시청 거리(m). 지금은 고르기만 한다. 거리에 따라 달라질 화면은 distance()에 넣으면 된다
function distance(n) { picker(); range = n; document.body.dataset.range = n; hint(); }
let tier = 'Mid'; // 제품군(Low, Mid, End). 지금은 고르기만 한다. 제품군에 따라 달라질 화면은 grade()에 넣으면 된다
function grade(t) { tier = t; document.body.dataset.tier = t; hint(); }
function join(n) { // 시연용으로 결제 없이 바로 바꾼다. AI 구독 화면의 '이용 중'도 함께 바뀐다
  if (n === plan) return; plan = n;
  if (st === 'subpay') go('subs'); else if (st === 'subs') re(`[data-a="plan:${n}"]`); else hint();
  if (!asleep() && st !== 'boot') toast(`${PLANS[n].n} 요금제로 바꿨어요`);
}
function picker(k) { // 하나만 열고 나머지는 닫는다
  for (const [key, el] of Object.entries(pops)) {
    const b = $(`#menu [data-k=${key}]`), on = key === k && el.hidden; el.hidden = !on; b.setAttribute('aria-expanded', on); if (!on) continue;
    const m = $('#menu').getBoundingClientRect(); el.classList.toggle('under', m.top < el.offsetHeight + 12);
    el.style.left = Math.max(8 - m.left, Math.min(b.getBoundingClientRect().left - m.left, innerWidth - 8 - m.left - el.offsetWidth)) + 'px';
  }
}
function gather(n) {
  picker(); if (n === crowd || busy || st === 'boot') return;
  const old = tiles(), lead = crowd; crowd = n; hint();
  if (st === 'play') { // 아무도 없으면 멈추고, 돌아오면 이어서 재생한다
    if (!n && playing) { away = true; playing = false; run(); paint(); showCtrl(); return toast('TV 앞에 사람이 없어 잠시 멈췄어요'); }
    if (n && away) { away = false; playing = true; run(); paint(); showCtrl(); return toast('다시 이어서 재생할게요'); }
  }
  if (st === 'home' && (old !== tiles() || GROUP[lead])) { closeAsk(true); turn(); }
  toast(n ? `TV 앞에 ${n}명이 있어요` : 'TV 앞에 사람이 없어요');
}
for (const [k, f] of [['change', change], ['person', gather], ['range', distance]]) pops[k].addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(+b.dataset.n); });
addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) picker(); }, true);
$('#menu').addEventListener('click', e => { const b = e.target.closest('button[data-plan],button[data-tier]'); if (!b) return; picker(); b.dataset.tier ? grade(b.dataset.tier) : join(+b.dataset.plan); });
function remote() {
  if (busy || st === 'boot') return;
  classic = !classic; const r = $('#remote'); r.classList.toggle('old', classic); settle();
  if (!still()) r.animate([{opacity: 0, scale: .96}, {opacity: 1, scale: 1}], {duration: 320, easing: 'ease-out'});
  if (sheet === 'pay') openSheet('pay'); else if (st === 'subpay' || st === 'subs') re('.f');
  else if (classic && !user && !guest && !asleep()) { user = true; if (st === 'home') { closeAsk(true); turn(); } else if (st !== 'play') re('.f'); }
  hint();
}
const awake = f => () => st === 'off' ? toast('먼저 전원을 켜 주세요') : st !== 'boot' && f(), idle = n => awake(() => toast(`${n} 이 시연에서 쓰지 않아요`));

// 전원과 지문은 버튼 하나다. 결제나 로그인처럼 지문이 필요하면 인증, 아니면 전원
function press() {
  if (tv.classList.contains('scan')) return;
  const need = !classic && !bare() && (st === 'play' && sheet === 'pay' || st === 'subpay' || !known() && !['off', 'boot', 'amb'].includes(st));
  need ? finger() : power();
}
function back() {
  if (!askEl.hidden) { clearT(); return closeAsk(); }
  if (st === 'play' && sheet) return sheet === 'pay' ? openSheet('bag') : closeSheet();
  if (near()) return leave();
  if (st === 'play') return go('watch');
  if (st === 'subpay') return go('subs');
  if (st === 'app') return go(appFrom);
  if (['sports', 'watch', 'music', 'family', 'rec', 'subs'].includes(st)) go('home');
}
let toT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => e.classList.remove('on'), 2600); }
let voT; function volume(d) { if (['off', 'amb', 'boot'].includes(st)) return; vol = Math.max(0, Math.min(50, vol + d)); sound(); $('#vol b').style.width = vol * 2 + '%'; $('#vol span').textContent = vol; $('#vol').classList.add('on'); clearTimeout(voT); voT = setTimeout(() => $('#vol').classList.remove('on'), 1500); }

/* 리모컨 안내 */
function hint() {
  wake();
  let k = {off: 'power', home: known() || classic ? 'ok' : 'power', watch: 'ok', play: 'ai', subpay: classic ? 'ok' : 'power', amb: 'come'}[st] || '';
  if (sheet) k = {place: 'ok', bag: 'ok', pay: classic ? 'ok' : 'power', done: 'power'}[sheet];
  if (!askEl.hidden || near()) k = '';
  if (asleep()) { pops.person.hidden = true; $('#menu [data-k=person]').setAttribute('aria-expanded', false); }
  const seat = $('#menu [data-k=person]'), come = $('#menu [data-k=come]'); // 다가오기는 꺼짐과 앰비언트에서만, 사람 수는 TV가 켜져 있을 때만 누를 수 있다
  seat.textContent = `TV 앞에 사람 (${crowd ? crowd + '명' : '없음'})`; seat.disabled = asleep() || st === 'boot'; come.textContent = near() ? '사람 멀어지기' : '사람 다가오기'; come.disabled = !asleep();
  $('#menu [data-k=change]').textContent = `사용자 변경 (${seated() < 2 ? who.n : '게스트'})`; $('#menu [data-k=remote]').textContent = `리모컨 변경 (${classic ? '기존' : '신형'})`;
  $('#menu [data-k=range]').textContent = `TV 시청 거리 (${range}m)`;
  document.querySelectorAll('#menu [data-plan]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.plan === plan)); document.querySelectorAll('#menu [data-tier]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tier === tier));
  for (const [k, v] of [['change', seated()], ['person', crowd], ['range', range]]) pops[k].querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === v));
  document.querySelectorAll('[data-k]').forEach(b => { b.classList.toggle('tip', b.dataset.k === k && !!b.closest('#remote')); b.classList.toggle('tipb', b.dataset.k === k); });
}

/* 이동 */
function scope() { return !askEl.hidden ? askEl : st === 'play' ? (sheet ? $('#sheet') : $('.ctrl')) : st === 'amb' ? $('#gr') : scr; }
function move(d) {
  if (st === 'play' && !sheet && askEl.hidden) { if (!$('.ctrl').classList.contains('gone') && (d === 'left' || d === 'right')) seek(d === 'left' ? -10 : 10); return; } // 정보가 떠 있을 때 좌우로 10초 이동
  const all = [...scope().querySelectorAll('.f,#askin')], cur = document.activeElement;
  if (!all.includes(cur)) return all[0]?.focus();
  const a = cur.getBoundingClientRect(), H = d === 'left' || d === 'right', s = d === 'right' || d === 'down' ? 1 : -1; let best, bs = 1e9;
  for (const e of all) { if (e === cur) continue; const b = e.getBoundingClientRect();
    const main = H ? (s > 0 ? b.left - a.right : a.left - b.right) : (s > 0 ? b.top - a.bottom : a.top - b.bottom); if (main < -8) continue;
    const gap = H ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
    if (H && gap > 0) continue;
    const off = H ? Math.abs(b.top + b.height / 2 - a.top - a.height / 2) : Math.abs(b.left - a.left);
    const sc = Math.max(0, main) + gap * 3 + off * .3; if (sc < bs) { bs = sc; best = e; } }
  if (best) { best.focus({preventScroll: true}); best.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
}
function ok() {
  if (full && dark()) return;
  if (st === 'play' && !sheet && askEl.hidden) return $('.ctrl').classList.contains('gone') ? showCtrl() : toggle();
  const e = document.activeElement; if (e?.id === 'askin') return e.value ? ask(e.value) : openAsk();
  if (e?.matches('.f')) e.click(); else move('down');
}
const openApp = v => { app = v; appFrom = st === 'watch' ? 'watch' : 'home'; if (st === 'home') last = v; go('app'); };
const KEY = {power: press, ai: aiKey, ok, back, person: () => !asleep() && st !== 'boot' && picker('person'), come: () => near() ? leave() : asleep() && approach(), range: () => picker('range'), change: () => full ? change((seated() + 1) % 3) : st !== 'boot' && picker('change'), remote, full: () => fill(!full), tab: () => stowKey(),
  help: idle('도움말은'), hub: idle('홈 허브는'), cfg: idle('설정은'), chup: idle('채널 버튼은'), chdn: idle('채널 버튼은'), alexa: idle('알렉사는'), movies: awake(() => go('rec')), ...Object.fromEntries([['netflix', '넷플릭스'], ['prime', '프라임 비디오'], ['disney', '디즈니+'], ['lgch', 'LG채널']].map(([k, n]) => [k, awake(() => openApp(n))])), up: () => move('up'), down: () => move('down'), left: () => move('left'), right: () => move('right'), vup: () => volume(1), vdown: () => volume(-1),
  home: () => st === 'off' ? toast('먼저 전원을 켜 주세요') : st !== 'boot' && go('home'),
  guide: () => st === 'off' ? toast('먼저 전원을 켜 주세요') : st !== 'boot' && go('watch'), num: () => toast(st === 'off' ? '먼저 전원을 켜 주세요' : '숫자 키는 이 시연에서 쓰지 않아요'),
  reset: () => { vpos = 0; if ($('#v')) $('#v').currentTime = 0; color = 0; plan = 0; last = '시청'; user = guest = picked = false; crowd = 1; go('off'); }, hide: () => { if (full) return stowKey(); document.body.classList.toggle('norm'); dodge(); }};
const ACT = {
  go: v => { last = {watch: '시청', music: '음악', family: '패밀리', rec: '추천', sports: '스포츠'}[v] || last; go(v); }, play: () => go('play'), say, mic,
  app: v => openApp(v), back: () => back(), alarm: () => toast('경기가 시작되면 TV로 알려드릴게요 (시연)'),
  x: v => toast(`‘${v}’은(는) 이 프로토타입에서 열리지 않아요`),
  yes: finger, close: closeSheet, bag: () => openSheet('bag'), buy: () => openSheet('pay'), col: v => { color = +v; openSheet('bag', `[data-a="col:${v}"]`); }, wish: () => toast('찜한 상품에 담았어요'), sent: () => toast('휴대폰으로 길찾기를 보냈어요 (시연)'),
  mt: () => { musicOn = !musicOn; re('[data-a=mt]'); }, mn: () => { track = (track + 1) % 5; musicOn = true; re('[data-a=mn]'); }, tr: v => { track = +v; musicOn = true; re(`[data-a="tr:${v}"]`); },
  photos: () => $('#photos').click(), amb: v => { slide = +v; ambSet = pics(); go('amb'); }, plan: v => { if (+v === plan) return toast('지금 이용 중인 요금제예요'); want = +v; if (!want) { plan = 0; re('[data-a="plan:0"]'); return toast('Free 요금제로 바꿨어요'); } go('subpay'); }
};
tv.addEventListener('click', e => { if (full && (dark() || e.target.closest('.me .print'))) return e.target.closest('.me') && finger(); const b = e.target.closest('[data-a]'); if (b) { const [a, ...v] = b.dataset.a.split(':'), run = () => ACT[a](v.join(':')); return st === 'home' && b.closest('.home') ? bloom(b, run) : run(); } });
/* 홈에서 고른 버튼이 그 자리에서 화면만큼 커지고, 그 안에 내용이 차례로 채워진다 */
const parts = el => [...el.children].flatMap(c => c.matches('.cont,.apps,.recs,.famg,.phs,.list,.plans,.now,.top') ? parts(c) : c.matches('.abs,.bg') ? [] : [c]);
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function glass(b) { // 버튼과 똑같이 생긴 유리 면과, 화면 안에서의 자리
  const T = tv.getBoundingClientRect(), r = b.getBoundingClientRect(), skin = document.createElement('div');
  skin.className = 'skin'; skin.innerHTML = `<div style="width:${r.width}px;height:${r.height}px">${b.innerHTML}</div>`; if (b.matches('.sub')) skin.firstChild.className = 'pill';
  return {skin, rad: getComputedStyle(b).borderRadius, at: [r.top - T.top, T.right - r.right, T.bottom - r.bottom, r.left - T.left].map(x => x + 'px').join(' ')};
}
const ghost = el => { el.inert = true; el.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); };
function fold(old, b) { // 홈으로 돌아갈 때는 거꾸로: 화면이 눌렀던 버튼 자리로 줄어든다
  if (!b || still()) return;
  const {skin, rad, at} = glass(b), o = {duration: 680, easing: 'cubic-bezier(.45,.05,.15,1)'}, v = old.querySelector('video');
  if (v) v.ontimeupdate = v.onloadedmetadata = null;
  old.getAnimations({subtree: true}).forEach(x => x.cancel()); old.inert = true; old.classList.add('over'); scr.firstElementChild.style.animation = 'none'; scr.after(old, skin);
  old.animate([{clipPath: 'inset(0px 0px 0px 0px round 0px)'}, {clipPath: `inset(${at} round ${rad})`}], {...o, fill: 'forwards'});
  old.animate([{opacity: 1}, {opacity: 1, offset: .4}, {opacity: 0, offset: .75}, {opacity: 0}], {duration: 680, fill: 'forwards'});
  skin.animate([{inset: '0px 0px 0px 0px', borderRadius: '0px'}, {inset: at, borderRadius: rad}], {...o, fill: 'forwards'}).onfinish = () => { skin.remove(); old.remove(); };
  skin.animate([{opacity: 0}, {opacity: 1, offset: .45}, {opacity: 1, offset: .75}, {opacity: 0}], {duration: 680, fill: 'forwards'});
  skin.firstChild.animate([{opacity: 0}, {opacity: 0, offset: .4}, {opacity: 1, offset: .75}, {opacity: 1}], {duration: 680, fill: 'forwards'});
  b.animate([{opacity: 0}, {opacity: 0, offset: .7}, {opacity: 1}], {duration: 680});
}
function bloom(b, run) {
  const home = scr.firstElementChild, {skin, rad, at} = glass(b);
  run(); if (st === 'home' || still()) return;
  const now = scr.firstElementChild; b.style.visibility = 'hidden'; home.classList.add('under'); ghost(home);
  now.style.animation = 'none'; tv.insertBefore(home, scr); scr.after(skin);
  const o = {duration: 760, easing: 'cubic-bezier(.45,.05,.15,1)'};
  now.animate([{clipPath: `inset(${at} round ${rad})`}, {clipPath: 'inset(0px 0px 0px 0px round 0px)'}], o);
  skin.animate([{inset: at, borderRadius: rad}, {inset: '0px 0px 0px 0px', borderRadius: '0px'}], o).onfinish = () => { skin.remove(); home.remove(); };
  skin.animate([{opacity: 1}, {opacity: 1, offset: .35}, {opacity: 0}], {...o, easing: 'linear'});
  skin.firstChild.animate([{opacity: 1, scale: 1}, {opacity: 0, scale: 1.25}], {duration: 330, easing: 'ease-out', fill: 'forwards'});
  parts(now).forEach((x, i) => x.animate([{opacity: 0, translate: '0 2.6rem'}, {opacity: 1, translate: '0 0'}], {duration: 620, delay: 300 + Math.min(i, 14) * 45, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards'}));
}
scr.addEventListener('focusin', e => { const c = e.target.closest('.cont .card'); if (c) c.parentNode.querySelectorAll('.card').forEach(x => x.classList.toggle('wide', x === c)); });
tv.addEventListener('submit', e => { e.preventDefault(); ask($('#askin').value); });
document.querySelectorAll('[data-k]').forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => KEY[b.dataset.k]()); });

/* TV 전체 화면: 목업과 메뉴를 치우고 TV 화면만 창에 채운다. 확인 버튼과 클릭으로도 켜지고, 가상 리모컨은 오른쪽 벽의 화살표로 숨기고 꺼낸다. 나가기 버튼은 리모컨 아래에 붙어 있다 */
const dark = () => { if (st === 'off') { power(); return true; } if (st === 'amb' && !near()) { finger(); return true; } return st === 'boot'; };
const redo = () => { if (busy) return; if (['off', 'subpay', 'subs'].includes(st)) go(st); else if (sheet === 'pay') openSheet('pay'); }; // 안내 문구를 지금 조작 방식에 맞춘다
function hold(on) {
  held = on; document.body.classList.toggle('stow', !on); $('#rtab').setAttribute('aria-expanded', on); $('#rtab').setAttribute('aria-label', on ? '리모컨 숨기기' : '리모컨 꺼내기'); redo(); dodge();
}
const stowKey = () => { document.body.classList.add('glide'); hold(!held); }; // 누를 때만 미끄러진다
function fill(on, quiet) {
  if (on === full) return; full = on; document.documentElement.classList.toggle('full', on); picker(); $('#notes').hidden = true; $('#bubble button').setAttribute('aria-expanded', false);
  if (!quiet) try { on ? document.documentElement.requestFullscreen?.()?.catch(() => {}) : document.fullscreenElement && document.exitFullscreen().catch(() => {}); } catch {}
  document.body.classList.remove('norm'); if (on) hold(!quiet); redo(); settle();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) fill(false, true); });

/* 떠 있는 패널: 어디를 잡아도 끌 수 있고, 조금만 움직이면 클릭으로 본다 */
const panels = [...document.querySelectorAll('.float:not(#menu)')]; // 시연 메뉴는 화면 아래에 고정이라 끌지 않는다
$('#menu').addEventListener('mousedown', e => { e.preventDefault(); window.focus(); });
const tall = matchMedia('(max-aspect-ratio:1/1)'); // 세로 창에서는 자리가 정해져 있어 끌지 않는다
const place = (p, x, y) => { const w = innerWidth - p.offsetWidth, h = innerHeight - p.offsetHeight; p.style.cssText = `left:${Math.max(0, Math.min(w, x))}px;top:${Math.max(0, Math.min(h, y))}px;right:auto;bottom:auto;transform:none`; };
const spot = p => 'tv3-' + p.id + (p.classList.contains('old') ? '-old' : ''); // 기존 리모컨은 크기가 달라 자리를 따로 기억한다
const restore = p => { if (tall.matches) return p.style.cssText = ''; try { const v = JSON.parse(localStorage[spot(p)]); place(p, v[0] * innerWidth - p.offsetWidth / 2, v[1] * innerHeight - p.offsetHeight / 2); } catch { p.style.cssText = ''; } };
function dodge() { // 리모컨을 끌어서 TV 아래쪽 가장자리에 겹치면 하프 뷰와 입력창이 비켜난다
  const R = $('#remote'), r = full ? new DOMRect(R.offsetLeft, R.offsetTop, R.offsetWidth, R.offsetHeight) : R.getBoundingClientRect(), t = tv.getBoundingClientRect(), W = t.width, on = (full ? held : !tall.matches) && !document.body.classList.contains('norm') && r.bottom > t.top + t.height * .5 && r.top < t.bottom && r.right > t.left && r.left < t.right;
  tv.style.setProperty('--dr', on && r.left > t.left + W * .7 ? t.right - r.left + 'px' : '0px'); tv.style.setProperty('--dl', on && r.right < t.left + W * .3 ? r.right - t.left + 'px' : '0px');
}
const settle = () => { if (full) { panels.forEach(p => p.style.cssText = ''); return dodge(); } const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); const mh = $('#menu').offsetHeight; document.body.style.setProperty('--mh', mh + 'px'); document.body.style.setProperty('--z', Math.max(1, Math.min(3.6, (innerHeight - tv.getBoundingClientRect().bottom - 9 * rem - 36 - mh) / ((classic ? 66 : 49) * rem)))); panels.forEach(restore); dodge(); };
for (const p of panels) {
  let d = null, moved = false;
  p.addEventListener('pointerdown', e => { if (e.button || full || tall.matches) return; const r = p.getBoundingClientRect(); d = {x: e.clientX, y: e.clientY, dx: e.clientX - r.x, dy: e.clientY - r.y}; moved = false; });
  p.addEventListener('mousedown', e => { e.preventDefault(); window.focus(); }); // 리모컨만 클릭해도 화면의 선택 표시가 보이게
  addEventListener('pointermove', e => { if (!d) return; if (!moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; moved = true; p.setPointerCapture(e.pointerId); p.classList.add('drag'); } place(p, e.clientX - d.dx, e.clientY - d.dy); });
  const end = () => { if (d && moved) { p.classList.remove('drag'); const r = p.getBoundingClientRect(); try { localStorage[spot(p)] = JSON.stringify([(r.x + r.width / 2) / innerWidth, (r.y + r.height / 2) / innerHeight]); } catch {} dodge(); } d = null; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  p.addEventListener('click', e => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
  p.addEventListener('dblclick', e => { if (e.target.closest('button')) return; try { delete localStorage[spot(p)]; } catch {} p.style.cssText = ''; dodge(); });
}
addEventListener('resize', settle); new ResizeObserver(() => tall.matches && settle()).observe($('#menu')); // 휴대폰에서는 메뉴 줄 수에 맞춰 리모컨 크기를 정한다
{ // PRD 리스트: 바깥을 누르거나 Esc로 닫힌다. TV에서 고르던 자리는 그대로 둔다
  const box = $('#prd'), b = box.querySelector('button'), l = $('#prdlist'), show = on => { l.hidden = !on; b.setAttribute('aria-expanded', on); };
  b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => show(l.hidden));
  addEventListener('pointerdown', e => { if (!l.hidden && !box.contains(e.target)) show(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !l.hidden) { show(false); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
addEventListener('keydown', e => {
  if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  const inp = e.target.id === 'askin', side = e.target.closest?.('.float,#prd,#wide,#rtab');
  const m = e.keyCode === 461 ? 'back' : {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Escape: 'back', Enter: 'ok'}[e.key]; // 461은 LG TV 리모컨의 뒤로 키
  if (m === 'ok' && side) return;
  if (inp && ((m === 'left' || m === 'right') && e.target.value || !m)) return;
  const k = m || {KeyO: 'power', KeyF: 'power', KeyA: 'ai', KeyH: 'home', KeyP: asleep() ? 'come' : 'person', KeyC: 'change', KeyR: 'hide', KeyT: 'full', Digit0: 'reset', Equal: 'vup', Minus: 'vdown', Backspace: 'back'}[e.code];
  if (!k || e.repeat && !['up', 'down', 'left', 'right', 'vup', 'vdown'].includes(k)) return; e.preventDefault(); KEY[k]();
});
$('#photos').addEventListener('change', e => { const f = [...e.target.files].filter(x => x.type.startsWith('image/')).slice(0, 12); if (!f.length) return; photos = f.map((x, i) => { const u = URL.createObjectURL(x); return {t: `가족 사진 ${i + 1}`, h: () => `<img src="${u}" alt="">`}; }); slide = 0; if (st === 'family') go('family'); toast('대기 화면에도 이 사진이 나와요'); });
$('.fp').innerHTML = print();
/* 누르면 포인터 안쪽이 진해진다. 짧게 눌러도 보이도록 0.2초는 남긴다 */
let pt = 0, pd = 0; const lift = () => { clearTimeout(pt); pt = setTimeout(() => document.body.classList.remove('press'), Math.max(0, 200 - (performance.now() - pd))); };
tv.addEventListener('pointerdown', () => { clearTimeout(pt); pd = performance.now(); document.body.classList.add('press'); }, true);
for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, x => (e !== 'blur' || x.target === window) && document.body.classList.contains('press') && lift(), true);
settle(); document.fonts?.ready.then(settle);
let start = 'off'; try { user = !!sessionStorage.tvUser && !!sessionStorage.tvResume; if (VIEW[sessionStorage.tvResume]) start = sessionStorage.tvResume; delete sessionStorage.tvResume; } catch {}
if (new URLSearchParams(location.search).has('tv')) fill(true, true); // 주소 끝에 ?tv를 붙이면 처음부터 전체 화면
go(start); if (start === 'play') openAsk(); if (start === 'amb') approach();
})();

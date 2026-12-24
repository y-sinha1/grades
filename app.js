{
const KEY = 'grades.v1', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const PUSH = 'cubic-bezier(.32,.72,0,1)', SPRING = css('--spring') || PUSH;
const ico = {
  back:'<path d="M15 5l-7 7 7 7"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>', check:'<path d="M5 12.5l5 5L19.5 7"/>', find:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
  undo:'<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11h-3"/>', plus:'<path d="M12 5v14M5 12h14"/>', more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
  ghost:'<path d="M6 20V11a6 6 0 0112 0v9l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5z"/><path d="M10 11h.01M14 11h.01" stroke-width="2.6"/>'};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ico[n]}</svg>`;
const SCHOOLS = {NNHS:'Naperville North', NCHS:'Naperville Central'}, YEARS = {9:'Freshman', 10:'Sophomore', 11:'Junior', 12:'Senior'};

// ---------- State (kept in this browser) ----------
// sched:  [{c: course id, p: period, s: semester 1 | 2}]   each semester is its own schedule
// grades: {'courseId:semester': [{n: name, e: earned, m: possible, d: date, c: category id, s: sample}]}
// plans:  {'courseId:semester': [category]}   category = {id, n: name, w: percent of its group, kids?: [category]}
const month = new Date().getMonth();
// mode:   'grade' (type the class grade in) | 'work' (track assignments)
// marks:  {'courseId:semester': [{v: percent, d: date, auto?: carried over from assignments}]}   used in 'grade' mode
// ok:     {'courseId:semester': 1} once a class is confirmed as plain total points    tint: {department: color name}
const FRESH = () => ({view:'name', name:'', school:'', mode:'grade', year:0, tint:{}, sched:[], grades:{}, plans:{}, marks:{}, ok:{}, queue:[], qi:0, review:[], todo:{}});
let S = {...FRESH(), sem: month > 6 ? 1 : 2};
// ---------- Accounts: on when config.js names a Supabase project, otherwise everything stays in this browser ----------
const CFG = window.GRADES_CONFIG || {}, ONLINE = !!(CFG.url && CFG.key), TOK = 'grades.token';
let token = ONLINE ? localStorage.getItem(TOK) : null, pushT = null;
const JOIN = 'grades.join'; // an invite code from a friend's link, waiting until you're signed in
try { const j = new URLSearchParams(location.search).get('join'); if (j) { sessionStorage.setItem(JOIN, j.slice(0, 40)); history.replaceState(null, '', location.pathname + location.hash); } } catch {}
async function rpc(fn, args, keep) {
  const h = {apikey:CFG.key, 'Content-Type':'application/json'}; if (CFG.key.startsWith('eyJ')) h.Authorization = 'Bearer ' + CFG.key;
  let r; try { r = await fetch(CFG.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, {method:'POST', headers:h, body:JSON.stringify(args), keepalive:!!keep}); } catch { throw new Error('offline'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message || 'offline');
  return j;
}
function push(keep) { // send this browser's copy to the account
  clearTimeout(pushT); pushT = null; if (!token) return Promise.resolve();
  return rpc('g_save', {p_token:token, p_data:S}, keep).then(() => { push.failed = 0; }, e => {
    if (e.message === 'signed_out') return signedOut();
    if (!push.failed++) toast('Couldn’t save online. Trying again…'); pushT = setTimeout(push, 15000);
  });
}
function signedOut() { token = null; localStorage.removeItem(TOK); localStorage.removeItem('grades.snap'); toast('You were signed out. Sign in again.'); go('account', -1); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} if (token) { clearTimeout(pushT); pushT = setTimeout(push, 1200); shareSoon(); } };
addEventListener('visibilitychange', () => { if (document.hidden && pushT) push(true); });
const app = $('#app'), sheet = $('#sheet'), pal = document.body.appendChild(Object.assign(document.createElement('dialog'), {id:'pal'})); // pal: a friend's card in Cluster let page = $('#page'); // where the grading editor draws: the sheet, or the setup screen
let past = [], view;

const bar = $('#toast');
function toast(msg, act, fn) {
  const t = bar; clearTimeout(toast.t); (sheet.open ? sheet : pal.open ? pal : document.body).append(t);
  t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${act}</button>` : ''}`;
  if (act) $('button', t).onclick = () => { fn(); t.classList.remove('on'); };
  t.classList.add('on'); toast.t = setTimeout(() => t.classList.remove('on'), 4500);
}

// ---------- Navigation: iOS push / pop ----------
function go(name, dir = 1) {
  S.view = name === 'cluster' ? 'dash' : name; save(); // a reload goes back to the dashboard, not Cluster
  const old = view; view = document.createElement('section'); view.className = 'view';
  app.append(view); VIEWS[name]();
  if (!old) return;
  old.inert = true;
  if (calm) return old.remove();
  const o = {duration:520, easing:PUSH}; if (dir < 0) app.insertBefore(view, old);
  const [a, b] = dir > 0 ? [['100%','0'],['0','-28%']] : [['-28%','0'],['0','100%']];
  const m = view.animate({transform:a.map(x => `translateX(${x})`)}, o), n = old.animate({transform:b.map(x => `translateX(${x})`)}, {...o, fill:'forwards'});
  const end = () => { m.cancel(); old.remove(); };
  n.onfinish = end; setTimeout(end, 650); // the timer covers embedded previews that pause animation
}

// ---------- Onboarding ----------
function ask(i, title, sub, body, ok, back, next) {
  view.classList.add('ask');
  view.innerHTML = `<header>${back ? `<button class="btn plain" id="back">${icon('back')}Back</button>` : ''}</header>
    <div class="mid"><div><h1>${title}</h1><p>${sub}</p></div>${body}</div>
    <div class="foot"><button class="btn main" id="next">Continue</button><div class="dots" aria-hidden="true">${[0,1,2,3,4].map(n => `<i class="${n === i ? 'on' : ''}"></i>`).join('')}</div></div>`;
  const n = $('#next', view), v = view, chk = () => n.disabled = !ok(); chk();
  n.onclick = () => { if (ok()) go(next); }; if (back) $('#back', view).onclick = () => go(back, -1);
  $$('.opt', v).forEach(b => b.onclick = () => { $$('.opt', v).forEach(o => o.setAttribute('aria-checked', o === b)); S[b.dataset.k] = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; save(); chk(); });
  return chk;
}
const opt = (k, v, t, s) => `<button class="opt" role="radio" aria-checked="${S[k] == v}" data-k="${k}" data-v="${v}"><span><b>${t}</b><span>${s}</span></span>${icon('check')}</button>`;
const ERR = {name_taken:'That name is taken. Try adding your last initial.', bad_login:'That name and password don’t match.', locked:'Too many tries. Wait 15 minutes and try again.',
  bad_name:'Names can use letters, numbers, spaces, dots and dashes.', short_pass:'Use at least 6 characters for your password.'};
const VIEWS = {
  account() {
    const v = view; v.classList.add('ask', 'acct'); let up = 1; // 1 = create an account, 0 = sign in
    v.innerHTML = `<header></header><form class="mid" id="acct" novalidate><div><h1>Grades</h1><p>Your classes and grades, saved to your account.</p><p class="joinnote" id="jn" hidden></p></div>
      <div class="seg" data-on="0" role="tablist" aria-label="Account"><i></i><button type="button" role="tab" aria-selected="true">Create account</button><button type="button" role="tab" aria-selected="false">Sign in</button></div>
      <div class="fields"><input id="an1" autocomplete="username" placeholder="Name" aria-label="Name" maxlength="30" autocapitalize="words" spellcheck="false"><input id="ap1" type="password" autocomplete="new-password" placeholder="Password (6 or more characters)" aria-label="Password" maxlength="72"></div>
      <p class="err" id="aerr" role="alert"></p><button class="btn main" id="next">Create account</button><p class="fine">Your grades are private and never shared unless you choose to.</p></form><div></div>`;
    const jc = sessionStorage.getItem(JOIN); if (jc) rpc('g_invite_name', {p_code:jc}).then(r => { const n = $('#jn', v); n.textContent = `Create an account or sign in to join ${r.name}’s cluster.`; n.hidden = false; }, () => {});
    const f = $('#acct', v), nm = $('#an1', v), pw = $('#ap1', v), btn = $('#next', v), seg = $('.seg', v), err = t => $('#aerr', v).textContent = t;
    const label = () => btn.textContent = up ? 'Create account' : 'Sign in';
    $$('.seg button', v).forEach((b, i) => b.onclick = () => {
      up = i ? 0 : 1; seg.dataset.on = i; $$('.seg button', v).forEach((o, j) => o.setAttribute('aria-selected', i === j));
      pw.autocomplete = up ? 'new-password' : 'current-password'; pw.placeholder = up ? 'Password (6 or more characters)' : 'Password'; label(); err(''); nm.focus();
    });
    f.onsubmit = async e => {
      e.preventDefault(); err(''); const n = nm.value.trim(), p = pw.value;
      if (n.length < 2) return err('Type your name.'); if (up && p.length < 6) return err(ERR.short_pass); if (!p) return err('Type your password.');
      btn.disabled = true; btn.textContent = up ? 'Creating…' : 'Signing in…';
      try {
        const r = await rpc(up ? 'g_signup' : 'g_login', {p_name:n, p_pass:p});
        token = r.token; localStorage.setItem(TOK, token);
        if (r.data && Object.keys(r.data).length) { load(r.data); past = []; return go(VIEWS[S.view] && S.view !== 'account' ? S.view : 'name'); }
        if (!up) { const t = S.tint; S = {...S, ...FRESH(), tint:t}; }
        S.name = r.name; save(); go(S.mode && S.sched.length ? 'dash' : 'school');
      } catch (x) { err(ERR[x.message] || 'Can’t reach the server. Check your connection and try again.'); btn.disabled = false; label(); }
    };
    setTimeout(() => nm.focus({preventScroll:true}), 60);
  },
  name() {
    const chk = ask(0, 'What’s your name?', 'This is how your dashboard will greet you.', `<input id="name" autocomplete="given-name" placeholder="First name" aria-label="First name" maxlength="30">`, () => S.name.trim(), null, 'school');
    const f = $('#name', view); f.value = S.name;
    f.oninput = () => { S.name = f.value; save(); chk(); };
    f.onkeydown = e => { if (e.key === 'Enter') $('#next', f.closest('.view')).click(); }; // braces matter: returning false would cancel every other key
    setTimeout(() => f.focus({preventScroll:true}), 60);
  },
  school() { ask(1, 'Where do you go?', 'Pick your high school.', `<div class="opts" role="radiogroup" aria-label="School">${Object.entries(SCHOOLS).map(([k, v]) => opt('school', k, v, k)).join('')}</div>`, () => S.school, 'name', 'colors'); },
  colors() {
    const row = d => `<div class="hue"><span>${esc(d)}</span><div role="radiogroup" aria-label="Color for ${esc(d)}">${Object.keys(COLORS).filter(k => k !== 'gray').map(k => `<button role="radio" data-d="${esc(d)}" data-h="${k}" aria-checked="${hue(d) === k}" aria-label="${k}" style="--c:light-dark(${COLORS[k]})"></button>`).join('')}</div></div>`;
    ask(2, 'What color is each subject?', 'Match your folders or notebooks. You’ll see these while you pick your courses.', `<div class="hues">${Object.keys(TINT).map(row).join('')}</div>`, () => true, 'school', 'year');
    const v = view;
    $('.hues', v).onclick = e => {
      const b = e.target.closest('[data-h]'); if (!b) return; const {d, h} = b.dataset, taken = Object.keys(TINT).find(x => x !== d && hue(x) === h);
      if (taken) S.tint[taken] = hue(d); // each color is used once, so the two subjects trade
      S.tint[d] = h; save(); $$('[data-h]', v).forEach(x => x.setAttribute('aria-checked', hue(x.dataset.d) === x.dataset.h));
    };
  },
  year() { ask(3, 'What grade are you in?', 'Freshman through senior.', `<div class="opts two" role="radiogroup" aria-label="Grade">${[9,10,11,12].map(y => opt('year', y, y + 'th', YEARS[y])).join('')}</div>`, () => +S.year, 'colors', 'semester'); },
  semester() { ask(4, 'Which semester?', 'Each semester has its own schedule. You can add the other one later.', `<div class="opts" role="radiogroup" aria-label="Semester">${opt('sem', 1, 'Semester 1', 'August to December')}${opt('sem', 2, 'Semester 2', 'January to May')}</div>`, () => S.sem, 'year', 'schedule'); },
  schedule, setup, dash, cluster
};

// ---------- Schedule builder ----------
const ALIAS = {apush:'ap us history', csa:'ap computer science', gov:'gov', bc:'bc', ab:'ab', gym:'pe', asl:'american sign', psych:'psychology', econ:'economics', cs:'computer', stats:'statistics', lang:'lang', apes:'ap environmental', euro:'european'};
const sub = c => c.open ? 'No grade' : [S.sem === 1 ? c.a : c.b, c.year ? 'Yearlong' : 'Semester', ...c.tags].join(' · ');
const hue = d => TINT[d] ? S.tint[d] || TINT[d] : 'gray';
const pip = c => `<i class="pip" style="--c:light-dark(${COLORS[hue(c.dept)]})"></i>`;
const face = c => `${pip(c)}<span class="txt"><b>${esc(c.name)}</b><small>${esc(sub(c))}</small></span>`;
const offered = c => c.open || (S.sem === 1 ? c.a : c.b);
const span = o => BY_ID[o.c].span;
const hits = (a, b) => a.p < b.p + span(b) && b.p < a.p + span(a) && a.s === b.s;
const now = () => S.sched.filter(o => o.s === S.sem), graded = () => now().filter(o => !BY_ID[o.c].open).sort((a, b) => a.p - b.p);

const semSeg = () => `<div class="seg" id="sem" data-on="${S.sem - 1}" role="group" aria-label="Semester"><i></i><button aria-pressed="${S.sem === 1}">Semester 1</button><button aria-pressed="${S.sem === 2}">Semester 2</button></div>`;
function onSem(v, fn) { $$('#sem button', v).forEach((b, i) => b.onclick = () => { if (S.sem === i + 1) return; S.sem = i + 1; save(); $('#sem', v).dataset.on = i; $$('#sem button', v).forEach((x, j) => x.setAttribute('aria-pressed', i === j)); fn(); }); }
function schedule() {
  view.classList.add('build'); past = [];
  const depts = [...new Set(COURSES.filter(offered).map(c => c.dept))];
  view.innerHTML = `<div class="lib"><div class="top"><div><h2>Courses</h2>${S.school === 'NCHS' ? '<p class="src">Showing Naperville North’s 2025–26 list</p>' : ''}</div>
      <div class="search">${icon('find')}<input id="q" type="search" placeholder="Search by name or code" aria-label="Search courses" autocomplete="off"></div>
      <div class="chips" role="group" aria-label="Filter"><button aria-pressed="true" data-f="">All</button><button aria-pressed="false" data-f="ap">AP</button><button aria-pressed="false" data-f="hon">Honors</button>${depts.slice(1).map(d => `<button aria-pressed="false" data-f="${esc(d)}">${esc(d)}</button>`).join('')}</div></div>
      <div id="list">${depts.map(d => `<div class="group"><h3>${esc(d)}</h3>${COURSES.filter(c => c.dept === d && offered(c)).map(c => `<button class="course" data-id="${c.id}">${face(c)}${icon('plus')}</button>`).join('')}</div>`).join('')}
      <div class="none" hidden><b>No results</b>Check the spelling or try a course code.</div></div></div>
    <div class="plan"><header><div><h1>Your schedule</h1><p id="count"></p></div><button class="btn round" id="undo" aria-label="Undo">${icon('undo')}</button><button class="btn main" id="done">Done</button></header>
      <div class="semrow">${semSeg()}<button class="btn" id="copy" hidden></button></div>
      <div id="scroll"><div id="grid"></div></div></div>`;
  const v = view, q = $('#q', v); let f = '';
  const filter = () => {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean).flatMap(w => (ALIAS[w] || w).split(' '));
    let any = false;
    for (const g of $$('.group', v)) {
      let n = 0;
      for (const b of $$('.course', g)) {
        const c = BY_ID[b.dataset.id], bag = c.bag ||= [c.name, c.a, c.b, c.dept, ...c.tags].join(' ').toLowerCase().split(/[\s/&(),:]+/);
        const on = (!f || (f === 'ap' ? /\bAP\b/.test(c.name) : f === 'hon' ? /\bHonors\b/.test(c.name) : c.dept === f)) && words.every(w => bag.some(x => x.startsWith(w)));
        b.hidden = !on; b.style.display = on ? '' : 'none'; n += on;
      }
      g.hidden = !n; any ||= n;
    }
    $('.none', v).hidden = !!any; $('#list', v).scrollTop = 0;
  };
  q.oninput = filter;
  $('.chips', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.f; $$('.chips button', v).forEach(x => x.setAttribute('aria-pressed', x === b)); b.scrollIntoView({block:'nearest', inline:'center', behavior:calm ? 'auto' : 'smooth'}); filter(); };
  onSem(v, () => setTimeout(() => { const n = v.cloneNode(false); v.replaceWith(n); view = n; schedule(); }, calm ? 0 : 260)); // let the switch finish sliding
  $('#copy', v).onclick = () => commit([...S.sched, ...carry().map(o => ({...o, s:S.sem}))]);
  $('#undo', v).onclick = undo;
  $('#done', v).onclick = begin;
  v.addEventListener('pointerdown', grab);
  v.addEventListener('contextmenu', e => drag && e.preventDefault());
  v.addEventListener('click', e => {
    if (drag?.on || Date.now() - dropped < 250) return;
    const x = e.target.closest('.x'), c = e.target.closest('.course');
    if (x) remove(S.sched[x.closest('.item').dataset.i]); else if (c) quickAdd(BY_ID[c.dataset.id], c);
  });
  v.addEventListener('keydown', e => {
    if (e.target.classList.contains('item')) {
      const o = S.sched[e.target.dataset.i], d = {ArrowUp:-1, ArrowDown:1}[e.key];
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(o); }
      if (d && o.p + d > 0 && o.p + d + span(o) <= 9) { e.preventDefault(); const c = o.c; place(BY_ID[c], o.p + d, o); $(`.item[data-c="${c}"]`)?.focus(); }
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'z' && e.target !== q) { e.preventDefault(); undo(); }
  });
  drawGrid();
}

// Yearlong courses in the other semester, offered as a head start when this one is empty
const carry = () => now().length ? [] : S.sched.filter(o => o.s !== S.sem && BY_ID[o.c].year);
function drawGrid(landing) {
  const g = $('#grid', view), was = {};
  $$('.item', g).forEach(e => was[e.dataset.c + e.dataset.k] = e.getBoundingClientRect());
  let h = '';
  for (let p = 1; p <= 8; p++) {
    h += `<span class="p" style="grid-area:${p}/1" aria-label="Period ${p}">${p}</span>`;
    h += `<div class="slot" data-p="${p}" style="grid-area:${p}/2"></div>`;
  }
  const seen = {};
  S.sched.forEach((o, i) => {
    if (o.s !== S.sem) return;
    const c = BY_ID[o.c], k = seen[o.c] = (seen[o.c] || 0) + 1;
    h += `<div class="item" tabindex="0" role="group" aria-label="${esc(c.name)}, period ${o.p}. Arrow keys move, Delete removes." data-i="${i}" data-c="${o.c}" data-k="${k}" style="grid-row:${o.p}/span ${c.span};grid-column:2">${face(c)}<button class="x" aria-label="Remove ${esc(c.name)}">${icon('x')}</button></div>`;
  });
  g.innerHTML = h + '<div id="aim"></div>';
  if (!calm) $$('.item', g).forEach(e => { // glide anything that moved
    const a = was[e.dataset.c + e.dataset.k], b = e.getBoundingClientRect();
    if (S.sched[e.dataset.i] === landing) return;
    if (a && (a.x !== b.x || a.y !== b.y)) e.animate({transform:[`translate(${a.x - b.x}px,${a.y - b.y}px)`, 'none']}, {duration:600, easing:SPRING});
  });
  const free = 8 - now().reduce((n, o) => n + span(o), 0), n = graded().length, cp = carry();
  $('#count', view).textContent = !n ? 'Drag courses here to begin' : `${n} course${n > 1 ? 's' : ''}, ${free ? `${free} period${free === 1 ? '' : 's'} open` : 'all periods filled'}`;
  $('#copy', view).hidden = !cp.length; $('#copy', view).textContent = `Copy ${cp.length} from semester ${3 - S.sem}`;
  $('#undo', view).disabled = !past.length; $('#done', view).disabled = !n;
  const used = new Set(now().map(o => o.c));
  $$('.course', view).forEach(b => { const u = used.has(b.dataset.id) && !BY_ID[b.dataset.id].open; b.classList.toggle('used', u); $('.i', b).innerHTML = ico[u ? 'check' : 'plus']; });
}
const commit = (next, landing) => { past.push(JSON.stringify(S.sched)); S.sched = next; save(); drawGrid(landing); };
function undo() { if (past.length) { S.sched = JSON.parse(past.pop()); save(); drawGrid(); } }
function remove(o) { commit(S.sched.filter(x => x !== o)); toast(`Removed ${BY_ID[o.c].name}`, 'Undo', undo); }
function place(c, p, from) {
  const o = {c:c.id, p, s:S.sem}, rest = S.sched.filter(x => x !== from), hit = rest.filter(x => hits(x, o));
  let next = rest.filter(x => !hit.includes(x)), gone = hit;
  if (from && hit.length === 1 && span(hit[0]) === c.span) { // same size: trade places
    const t = {...hit[0], p:from.p};
    if (!next.some(x => hits(x, t)) && !hits(t, o)) { next.push(t); gone = []; }
  }
  next.push(o); commit(next, o);
  if (gone.length) toast(`Replaced ${gone.map(h => BY_ID[h.c].name).join(' and ')}`, 'Undo', undo);
  return o;
}
function quickAdd(c, el) {
  if (!c.open && now().some(o => o.c === c.id)) return toast(`${c.name} is already in your schedule`);
  for (let p = 1; p + c.span <= 9; p++) {
    if (now().some(x => hits(x, {c:c.id, p, s:S.sem}))) continue;
    const g = ghost(c, el.getBoundingClientRect());
    return land(g, place(c, p));
  }
  toast(`No open period fits ${c.name}`);
}

// Drag: mouse lifts after 4px; touch lifts after a short hold so lists still scroll.
let drag, dropped = 0;
function ghost(c, r) {
  const g = document.createElement('div'); g.className = 'ghost'; g.innerHTML = face(c);
  Object.assign(g.style, {width:r.width + 'px', height:r.height + 'px', transform:`translate(${r.x}px,${r.y}px)`});
  document.body.append(g); return g;
}
function grab(e) {
  if (drag) drop({}, true); // a drag whose release we never saw: put it back first
  const el = e.target.closest('.course,.item'); if (!el || e.button || e.target.closest('.x')) return;
  const from = el.classList.contains('item') ? S.sched[el.dataset.i] : null, c = BY_ID[from ? from.c : el.dataset.id];
  if (!from && el.classList.contains('used')) return;
  drag = {el, from, c, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, id:e.pointerId, touch:e.pointerType === 'touch'};
  if (drag.touch) drag.hold = setTimeout(lift, 230);
}
function lift() {
  const d = drag; if (!d || d.on) return; const r = d.el.getBoundingClientRect();
  d.on = true; d.w = r.width; d.h = r.height; d.ox = d.sx - r.x; d.oy = d.sy - r.y; d.gx = r.x; d.gy = r.y; d.tilt = 0;
  d.g = ghost(d.c, r); d.el.classList.add('lifted'); document.body.classList.add('dragging'); navigator.vibrate?.(8);
  frame();
}
function frame() {
  const d = drag; if (!d?.on) return;
  const nx = d.gx + (d.x - d.ox - d.gx) * .5, ny = d.gy + (d.y - d.oy - d.gy) * .5;
  d.tilt += (Math.max(-7, Math.min(7, (nx - d.gx) * .35)) - d.tilt) * .2; d.s = (d.s || 1) + (1.05 - (d.s || 1)) * .25;
  d.gx = nx; d.gy = ny;
  d.g.style.transform = `translate(${nx}px,${ny}px) rotate(${calm ? 0 : d.tilt}deg) scale(${d.s})`;
  const sc = $('#scroll', view), r = sc.getBoundingClientRect();
  if (d.x > r.left && d.x < r.right && d.y > r.top - 20 && d.y < r.bottom + 20) { if (d.y < r.top + 36) sc.scrollTop -= 7; else if (d.y > r.bottom - 36) sc.scrollTop += 7; }
  aim(); requestAnimationFrame(frame);
}
const slotAt = p => $(`.slot[data-p="${p}"]`, view);
function aim() {
  const d = drag, g = $('#grid', view), box = $('#scroll', view).getBoundingClientRect(), a = $('#aim', view), base = g.getBoundingClientRect();
  let t = null;
  if (d.x > box.left - 12 && d.x < box.right + 12 && d.y > box.top - 12 && d.y < box.bottom + 12) {
    let best = 1e9, p = 1;
    for (let i = 1; i <= 8; i++) { const r = slotAt(i).getBoundingClientRect(), k = Math.abs(d.y - (r.y + r.height / 2)); if (k < best) { best = k; p = i; } }
    t = {c:d.c.id, p:Math.min(p, 9 - d.c.span), s:S.sem};
  }
  if (t?.p === d.t?.p) return;
  const first = !d.t; d.t = t; a.classList.toggle('on', !!t);
  $$('.item', g).forEach(e => { const o = S.sched[e.dataset.i]; e.classList.toggle('bump', !!t && o !== d.from && hits(o, t)); });
  if (!t) return;
  const A = slotAt(t.p).getBoundingClientRect(), B = slotAt(t.p + d.c.span - 1).getBoundingClientRect();
  if (first) { a.style.transition = 'opacity .15s'; requestAnimationFrame(() => a.style.transition = ''); }
  Object.assign(a.style, {left:A.x - base.x + 'px', top:A.y - base.y + 'px', width:B.right - A.x + 'px', height:B.bottom - A.y + 'px'});
}
function fly(g, r, done) {
  const from = {width:g.style.width, height:g.style.height, transform:g.style.transform}, to = {width:r.width + 'px', height:r.height + 'px', transform:`translate(${r.x}px,${r.y}px)`};
  g.classList.add('down');
  const end = () => { if (g.isConnected) { g.remove(); done?.(); } };
  if (calm) return end();
  g.animate([from, to], {duration:480, easing:SPRING, fill:'forwards'}); setTimeout(end, 460);
}
function land(g, o) {
  const e = $(`.item[data-i="${S.sched.indexOf(o)}"]`, view); if (!e) return g.remove(); e.scrollIntoView({block:'nearest'}); e.classList.add('land');
  fly(g, e.getBoundingClientRect(), () => { $$('.item.land', view).forEach(x => x.classList.remove('land')); navigator.vibrate?.(12); });
}
addEventListener('pointermove', e => {
  const d = drag; if (!d || e.pointerId !== d.id) return;
  d.x = e.clientX; d.y = e.clientY;
  if (!d.touch && !e.buttons) return drop(e); // the button came up somewhere we couldn't see
  if (!d.on && Math.hypot(d.x - d.sx, d.y - d.sy) > (d.touch ? 9 : 4)) { if (d.touch) { clearTimeout(d.hold); drag = null; } else lift(); }
});
document.addEventListener('touchmove', e => { if (drag?.on) e.preventDefault(); }, {passive:false});
function drop(e, cancel) {
  const d = drag; if (!d || (e.pointerId !== undefined && e.pointerId !== d.id)) return;
  clearTimeout(d.hold);
  if (!d.on) { drag = null; return; }
  if (!cancel) { d.x = e.clientX; d.y = e.clientY; aim(); }
  drag = null; dropped = Date.now(); document.body.classList.remove('dragging');
  $('#aim', view).classList.remove('on'); $$('.bump', view).forEach(x => x.classList.remove('bump'));
  const same = d.from && d.t && d.from.p === d.t.p;
  if (d.t && !cancel && !same) { d.el.classList.remove('lifted'); land(d.g, place(d.c, d.t.p, d.from)); }
  else if (d.from && !d.t && !cancel) { // pulled out of the schedule
    d.g.animate({opacity:[1, 0], scale:[1, .8]}, {duration:220, easing:'ease-out', fill:'forwards'}); setTimeout(() => d.g.remove(), 220); remove(d.from);
  } else fly(d.g, d.el.getBoundingClientRect(), () => d.el.classList.remove('lifted'));
}
addEventListener('pointerup', e => drop(e)); addEventListener('pointercancel', e => drop(e, true));
addEventListener('keydown', e => e.key === 'Escape' && drag?.on && drop({}, true));
addEventListener('blur', () => drag && drop({}, true)); document.addEventListener('visibilitychange', () => document.hidden && drag && drop({}, true));

// ---------- Grades ----------
const key = o => o.c + ':' + S.sem, list = k => S.grades[k] || [];
const r1 = n => Math.round(n * 10) / 10;
// ---------- How a class is graded ----------
const uid = () => Math.random().toString(36).slice(2, 9);
const cat = (n, w, kids) => ({id:uid(), n, w, ...(kids && {kids})});
const other = k => k.slice(0, -1) + (k.endsWith('1') ? 2 : 1);
const planOf = k => S.plans[k] || S.plans[other(k)] || null; // a yearlong class keeps its setup in semester 2
const leaves = (t, share = 1, path = [], sum = total(t) || 1) => t.flatMap(c => { const x = share * c.w / sum, q = [...path, c.n]; return c.kids ? leaves(c.kids, x, q) : [{id:c.id, n:c.n, share:x, path:q}]; });
// Guess the category from the assignment's name: "Unit 3 test" goes to Tests, "HW 4" to Homework.
function guess(name, ls) {
  const words = name.toLowerCase().split(/[^a-z0-9]+/), has = re => words.some(w => re.test(w)), isFinal = l => /\bfinal/i.test(l.n);
  if (has(/^final/)) { const f = ls.find(isFinal); if (f) return f; }
  const rest = ls.filter(l => !isFinal(l)); let best = null, top = 0;
  for (const l of rest) { const n = l.n.toLowerCase().split(/[^a-z0-9]+/).map(w => w.replace(/(zes|es|s)$/, '')).filter(w => w.length > 2 && words.some(x => x.startsWith(w))).length; if (n > top) { top = n; best = l; } }
  if (best) return best;
  if (has(/^(hw|homework|worksheet|practice|reading|classwork)/)) return rest.find(l => /homework|\bhw|practice|daily|formative|classwork/i.test(l.n));
  if (has(/^(test|exam|midterm|quiz|lab|project|essay|frq|mcq)/)) return rest.find(l => /test|evidence|exam|assess|summative/i.test(l.n));
}
const catOf = (g, ls) => ls.find(l => l.id === g.c) || guess(g.n, ls) || ls[0];
// Percent for a list of categories. Anything not graded yet is left out and the rest scales up.
function mix(cats, sums) {
  let t = 0, w = 0;
  for (const c of cats) { const v = score(c, sums); if (v !== null && c.w > 0) { t += v * c.w; w += c.w; } }
  return w ? t / w : null;
}
const score = (c, sums) => c.kids ? mix(c.kids, sums) : sums[c.id]?.m ? 100 * sums[c.id].e / sums[c.id].m : null;
function tally(sums, g, ls) { const id = ls ? catOf(g, ls).id : 'all', q = sums[id] ||= {e:0, m:0}; q.e += g.e; q.m += g.m; q.k = (q.k || 0) + 1; }
// The class grade after each assignment
function run(g, plan) {
  const t = plan || [{id:'all', w:100}], ls = plan && leaves(plan), sums = {};
  return g.map(x => { tally(sums, x, ls); return cut(mix(t, sums) ?? 0); });
}
const marks = k => S.marks[k] || [];
const hist = k => S.mode === 'grade' ? marks(k).map(m => cut(m.v)) : run(list(k), planOf(k));

// District grading key: lowest percent for each letter
const KEYS = [['A+',97],['A',94],['A-',89.5],['B+',87],['B',84],['B-',79.5],['C+',77],['C',74],['C-',69.5],['D+',67],['D',64],['D-',59.5],['F',0]];
const letter = v => KEYS.find(k => v >= k[1])[0];
const cut = n => Math.floor(n * 10 + 1e-7) / 10; // cut, don't round: 89.46 shows 89.4 (B+), never 89.5
const today = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
const day = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d).toLocaleDateString('en-US', {month:'short', day:'numeric'}); };
const trend = v => { const d = r1(v.at(-1) - v[0]); return {d, up:d >= 0, cls:d >= 0 ? 'up' : 'down'}; };
const deltaHTML = (v, label) => { const t = trend(v); return v.length < 2 ? '<p class="delta">First grade</p>' : `<p class="delta ${t.cls}"><svg viewBox="0 0 11 10" aria-hidden="true"><path d="M5.5 .5L10.8 9.5H.2z"/></svg>${t.up ? 'Up' : 'Down'} ${Math.abs(t.d).toFixed(1)}<span>${label}</span></p>`; };
const heroHTML = v => `<div class="hero"><span class="n">${v.toFixed(1)}</span><small>%</small><em>${letter(v).replace('-', '−')}</em></div>`;
const setHero = (el, v) => { $('.n', el).textContent = v.toFixed(1); $('em', el).textContent = letter(Math.max(0, v)).replace('-', '−'); };
function count(el, a, b) {
  if (calm || a === b || document.hidden) return setHero(el, b);
  const t0 = performance.now(); el.busy = true;
  const f = t => { const k = Math.min(1, (t - t0) / 800), e = 1 - (1 - k) ** 4; setHero(el, a + (b - a) * e); if (k < 1 && el.isConnected) requestAnimationFrame(f); else { setHero(el, b); el.busy = false; } }; requestAnimationFrame(f);
}

// Line chart. Scrubbing reports the hovered index, like the Stocks app.
function plot(svg, vals, {axis, onScrub} = {}) {
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = Math.max(1, (hi - lo) * .12); lo -= pad; hi += pad;
    const L = 5, R = axis ? 44 : 6, T = 8, B = H - 8;
    const x = i => vals.length < 2 ? (W - R) / 2 : L + i * (W - L - R) / (vals.length - 1), y = v => B - (v - lo) / (hi - lo) * (B - T);
    const pts = vals.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`), n = vals.length - 1, id = 'g' + (plot.n = (plot.n || 0) + 1);
    let ticks = ''; if (axis) { const step = [1,2,5,10,20,50].find(s => (hi - lo) / s <= 5) || 50; for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks += `<path class="grid" d="M0 ${y(t)}H${W - R + 6}"/><text x="${W}" y="${y(t) + 4.5}" text-anchor="end">${t}%</text>`; }
    svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--g)" stop-opacity=".2"/><stop offset="1" stop-color="var(--g)" stop-opacity="0"/></linearGradient></defs>${ticks}
      ${n && !axis ? `<path class="base" d="M${L} ${y(vals[0])}H${W - R}"/>` : ''}
      ${n ? `<path class="ar" fill="url(#${id})" d="M${pts.join('L')}L${x(n)} ${H}L${x(0)} ${H}Z"/><path class="ln" pathLength="1" d="M${pts.join('L')}"/>` : ''}
      <circle class="dot end" cx="${x(n)}" cy="${y(vals[n])}" r="5"/><g class="cur"><path class="rule" d="M0 0V${H}"/><circle class="dot" r="6"/></g>`;
    const cur = $('.cur', svg);
    svg.onpointermove = e => {
      const i = Math.max(0, Math.min(n, Math.round((e.clientX - svg.getBoundingClientRect().x - L) / ((W - L - R) / (n || 1)))));
      cur.classList.add('on'); $('.rule', cur).setAttribute('d', `M${x(i)} 0V${H}`); $('.dot', cur).setAttribute('cx', x(i)); $('.dot', cur).setAttribute('cy', y(vals[i])); onScrub?.(i);
    };
    svg.onpointerleave = svg.onpointercancel = () => { cur.classList.remove('on'); onScrub?.(null); };
  };
  svg.classList.remove('go'); svg.draw = draw; draw(); void svg.clientWidth; svg.classList.add('go'); setTimeout(() => svg.classList.remove('go'), 1400);
  sizes.observe(svg);
}
const sizes = new ResizeObserver(es => es.forEach(e => { const w = Math.round(e.contentRect.width); if (e.target.w && e.target.w !== w) e.target.draw?.(); e.target.w = w; }));

function dash() {
  const d = new Date(); view.classList.add('dash');
  view.innerHTML = `<div class="wrap"><header><div><p>${d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'})}</p><h1>Hi, ${esc(S.name.trim())}</h1></div>
    ${semSeg()}
    <button class="btn round" popovertarget="menu" id="more" aria-label="More">${icon('more')}</button></header>
    <div id="menu" popover><button data-m="flip">${S.mode === 'grade' ? 'Track assignments too' : 'Track just my grades'}</button><button data-m="schedule">Edit schedule</button><button data-m="name">Edit name, school or grade</button>${token ? '<button data-m="out">Sign out</button>' : ''}<button data-m="reset" style="color:var(--down)">Erase everything</button></div>
    <div id="body"></div>${ONLINE && token ? `<section class="csec" aria-labelledby="ch"><div class="chead"><h2 id="ch">Cluster</h2><button class="btn round gear" id="gear" aria-label="Cluster settings">${icon('gear')}</button></div>
    <div class="hive" id="hive" role="group" aria-label="Your cluster"></div><div class="cbody" id="cbody"></div></section>` : ''}</div>`;
  const v = view;
  onSem(v, cards);
  const m = $('#menu', v);
  m.ontoggle = () => { const r = $('#more', v).getBoundingClientRect(); m.style.top = r.bottom + 8 + 'px'; m.style.right = innerWidth - r.right + 'px'; if (m.matches(':popover-open') && !calm) m.animate({opacity:[0, 1], transform:['scale(.6)', 'none'], transformOrigin:['100% 0', '100% 0']}, {duration:420, easing:SPRING}); };
  m.onclick = e => {
    const b = e.target.closest('button'), a = b?.dataset.m; if (!a) return;
    if (a === 'reset') {
      if (!b.sure) { b.sure = 1; b.textContent = 'Tap again to erase'; return; }
      S = {...S, ...FRESH()}; past = []; return go('name', -1);
    }
    if (a === 'out') { clearTimeout(shareT); localStorage.removeItem(SNAP); CL = null; const t = token; Promise.resolve(pushT && push()).finally(() => rpc('g_logout', {p_token:t}).catch(() => {})); token = null; localStorage.removeItem(TOK); localStorage.removeItem(KEY); S = {...S, ...FRESH()}; past = []; return go('account', -1); }
    if (a === 'flip') { m.hidePopover(); return flip(); }
    if (a === 'cluster') { m.hidePopover(); return go('cluster'); }
    go(a, -1);
  };
  cards(); askJoin(); clusterIn(v);
}
function cards(from) {
  const mine = graded(), v = view, old = $('#qa', v), keep = old && {n:$('#qn', old).value, c:$('#qc', old).value, d:$('#qd', old).value, f:old.contains(document.activeElement) && document.activeElement.id};
  const has = mine.map(o => ({o, v:hist(key(o))})).filter(x => x.v.length);
  const pt = x => 'FDCBA'.indexOf(letter(x)[0]), // A 4, B 3, C 2, D 1, F 0; weighted classes add 1 to A, B and C
    avg = f => has.reduce((n, h) => n + f(h), 0) / has.length;
  const soon = o => S.mode === 'grade' ? (S.todo?.[key(o)] || []).map(x => x.due).sort()[0] : undefined;
  const order = [...mine].sort((a, b) => { const x = soon(a), y = soon(b); return x && y ? x.localeCompare(y) || a.p - b.p : x ? -1 : y ? 1 : a.p - b.p; }); // classes with work due come first, soonest first
  const sample = S.mode === 'work' && mine.some(o => list(key(o)).some(g => g.s));
  $('#body', v).innerHTML = `${has.length ? `<div class="stats"><div><b>${avg(h => pt(h.v.at(-1))).toFixed(2)}</b>GPA</div><div><b>${avg(h => { const p = pt(h.v.at(-1)); return p + (p > 1 && BY_ID[h.o.c].weighted ? 1 : 0); }).toFixed(2)}</b>Weighted GPA</div></div>` : ''}
    ${S.mode === 'grade' && mine.length ? `<form class="todo qa" id="qa" novalidate><input id="qn" placeholder="Assignment" aria-label="Assignment" maxlength="80" autocomplete="off"><label class="pickc"><select id="qc" aria-label="Class">${mine.map(o => `<option value="${o.c}"${o.c === S.lastTodo ? ' selected' : ''}>${esc(BY_ID[o.c].name)}</option>`).join('')}</select>${icon('back')}</label><input id="qd" type="date" aria-label="Due date" value="${iso(new Date(Date.now() + 864e5))}"><button class="btn main">Add</button></form>` : ''}
    <div class="cards">${order.map((o, n) => {
      const c = BY_ID[o.c], a = hist(key(o)).slice(-10);
      const due = S.mode === 'grade' ? (S.todo?.[key(o)] || []).map((x, i) => ({...x, i})).sort((x, y) => x.due.localeCompare(y.due)) : [];
      return `<div class="cardwrap${due.length ? ' has-due' : ''}" style="--n:${n}"><button class="card ${a.length ? trend(a).cls : ''}" data-c="${o.c}" aria-label="${esc(c.name)}, ${a.length ? a.at(-1) + ' percent' : 'no grades yet'}"><span class="name"><span>${esc(c.name)}</span><span>Period ${o.p}${c.span > 1 ? '–' + (o.p + 1) : ''}</span></span>${a.length ? heroHTML(a.at(-1)) + deltaHTML(a, `over last ${a.length} ${S.mode === 'grade' ? 'updates' : 'grades'}`) + '<svg class="plot" aria-hidden="true"></svg>' : `<span class="blank">${S.mode === 'grade' ? 'Tap to enter your grade.' : 'No grades yet. Open to add your first.'}</span>`}</button>${due.length ? `<ul class="due" aria-label="To do for ${esc(c.name)}">${due.slice(0, 3).map(x => { const [d, cl] = dueText(x.due); return `<li><span><b>${esc(x.n)}</b><small class="${cl}">${d}</small></span><button class="done" data-c="${o.c}" data-i="${x.i}" aria-label="Mark ${esc(x.n)} done">Done</button></li>`; }).join('')}${due.length > 3 ? `<li><button class="more" data-open="${o.c}">${due.length - 3} more</button></li>` : ''}</ul>` : ''}</div>`; }).join('')}</div>
    ${mine.length ? '' : `<div class="empty"><h2>No semester ${S.sem} schedule yet</h2><p>Your classes can change periods between semesters, so each one is set up separately.</p><button class="btn main" id="toS">Set up semester ${S.sem}</button></div>`}
    ${sample ? '<p class="note">These are sample grades. <button id="clear">Clear them and start fresh</button></p>' : ''}`;
  if ($('#toS', v)) $('#toS', v).onclick = () => go('schedule', -1);
  if (sample) $('#clear', v).onclick = () => { const was = JSON.stringify(S.grades); for (const k in S.grades) S.grades[k] = S.grades[k].filter(g => !g.s); save(); cards(); toast('Sample grades cleared', 'Undo', () => { S.grades = JSON.parse(was); save(); cards(); }); };
  const qa = $('#qa', v);
  if (qa) {
    const n = $('#qn', qa), c = $('#qc', qa), d = $('#qd', qa), pick = () => { try { d.showPicker(); } catch {} };
    if (keep) { n.value = keep.n; if (mine.some(o => o.c === keep.c)) c.value = keep.c; if (keep.d) d.value = keep.d; if (keep.f) $('#' + keep.f, qa)?.focus({preventScroll:true}); }
    d.onclick = pick;
    qa.onsubmit = e => {
      e.preventDefault(); const text = n.value.trim(); if (!text) return n.focus(); if (!d.value) return pick();
      const from = n.getBoundingClientRect(), t = (S.todo ||= {})[c.value + ':' + S.sem] ||= [];
      t.push({n:text, due:d.value}); S.lastTodo = c.value; save(); n.value = ''; reflow(() => cards(1)); $('#qn', view).focus({preventScroll:true}); flyTodo(text, from, c.value, t.length - 1);
    };
  }
  $('.cards', v).onclick = e => { // to-do items on the cards: Done right from the main screen
    const b = e.target.closest('.due button'); if (!b) return;
    if (b.dataset.open) return open(b.dataset.open);
    const k = b.dataset.c + ':' + S.sem, t = S.todo[k], i = +b.dataset.i, [x] = t.splice(i, 1); save(); reflow(() => cards(1));
    toast(`Done: ${x.n}`, 'Undo', () => { t.splice(i, 0, x); save(); if (S.view === 'dash' && !sheet.open) reflow(() => cards(1)); });
  };
  $$('.card', v).forEach(el => {
    if (from !== undefined) el.parentElement.style.animation = 'none';
    const a = hist(el.dataset.c + ':' + S.sem).slice(-10); el.onclick = () => open(el.dataset.c);
    if (!a.length) return;
    plot($('svg.plot', el), a, {onScrub:i => el.busy || setHero(el, i === null ? a.at(-1) : a[i])});
    if (from === undefined) count(el, a.at(-1) - 12, a.at(-1));
  });
}

// ---------- Course sheet ----------
let cur;
function morph(card, change) { // zoom the card into the sheet and back
  if (calm || !document.startViewTransition) return change();
  const sheetOpen = sheet.open; if (sheetOpen) sheet.style.viewTransitionName = 'zoom'; else if (card()) card().style.viewTransitionName = 'zoom';
  const t = document.startViewTransition(() => { if (!sheetOpen && card()) card().style.viewTransitionName = ''; sheet.style.viewTransitionName = ''; change(); if (sheet.open) sheet.style.viewTransitionName = 'zoom'; else if (card()) card().style.viewTransitionName = 'zoom'; });
  const off = () => { sheet.style.viewTransitionName = ''; if (card()) card().style.viewTransitionName = ''; };
  t.ready.catch(() => {}); t.finished.then(off, off);
  setTimeout(() => t.skipTransition(), 750); // never let the zoom overlay outlive its animation
}
const cardOf = id => () => $(`.card[data-c="${id}"]`, view);
function open(id) {
  cur = {id, k:id + ':' + S.sem, mode:0}; page = $('#page');
  morph(cardOf(id), () => { if (S.mode === 'grade') { quick(); sheet.showModal(); chart(); const f = $('#gv'); f.focus(); f.select(); } else if (undecided(cur.k) || S.review?.includes(cur.k)) { cur.ask = 1; cur.plan = true; editor(); sheet.showModal(); } else { detail(); sheet.showModal(); body(); } sheet.scrollTop = 0; });
}
function shut() { const id = cur.id; morph(cardOf(id), () => { sheet.close(); cards(1); }); }
// Grades-only: the big number is the text box
function quick() {
  const c = BY_ID[cur.id], o = now().find(x => x.c === cur.id), m = marks(cur.k), v = m.at(-1)?.v;
  page.innerHTML = `<div class="in"><div class="bar"><div><h2 id="sheet-title">${esc(c.name)}</h2><p>Period ${o.p}, semester ${S.sem}${c.weighted ? ', weighted' : ''}</p></div><button class="btn round" id="close" aria-label="Close">${icon('x')}</button></div>
    <form class="quick" novalidate><div class="hero"><input id="gv" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="0" aria-label="Current grade, percent" value="${v ?? ''}"><small>%</small><em></em></div><button class="btn main">Save</button></form>
    <div id="hist"></div></div>`;
  const f = $('#gv'), num = () => { const n = parseFloat(f.value); return n >= 0 && n <= 200 ? n : null; };
  const paint = () => { $('.quick em').textContent = num() === null ? '' : letter(num()).replace('-', '−'); f.classList.remove('bad'); f.style.width = Math.max(1, f.value.replace(/\./g, '').length) * .6 + (f.value.includes('.') ? .27 : 0) + .06 + 'em'; };
  f.oninput = paint; paint(); $('#close').onclick = shut;
  $('form', page).onsubmit = e => { e.preventDefault(); const n = num(); if (n === null) { f.classList.add('bad'); return f.focus(); } if (n !== marks(cur.k).at(-1)?.v) (S.marks[cur.k] ||= []).push({v:n, d:today()}); save(); shut(); };
}
function chart() {
  const m = marks(cur.k), v = hist(cur.k), el = $('#hist'); if (!m.length) { el.innerHTML = '<div id="todo"></div>'; return todo(); }
  el.innerHTML = `${v.length > 1 ? `<div class="${trend(v).cls}">${deltaHTML(v, 'this semester')}<svg class="plot" role="img" aria-label="Grade over time, listed below"></svg></div>` : ''}<div id="todo"></div><h3>Past grades</h3><ul class="rows past">${m.map((x, i) => `<li><div>${cut(x.v).toFixed(1)}% ${letter(x.v).replace('-', '−')}<small>${day(x.d)}${x.auto ? ', from your assignments' : ''}</small></div><button data-i="${i}" aria-label="Delete ${x.v}%">${icon('x')}</button></li>`).reverse().join('')}</ul>`;
  if (v.length > 1) { const lab = $('.delta', el).innerHTML; plot($('svg.plot', el), v, {axis:true, onScrub:i => $('.delta', el).innerHTML = i === null ? lab : `${v[i].toFixed(1)}%<span>${day(m[i].d)}</span>`}); }
  todo();
  $('.past', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, k = cur.k, [x] = m.splice(i, 1), again = () => { save(); if (sheet.open && cur.k === k) { quick(); chart(); } else if (S.view === 'dash') cards(1); }; again(); toast(`Deleted ${x.v}%`, 'Undo', () => { m.splice(i, 0, x); again(); }); };
}

// ---------- To do: homework and tests with due dates (grades only) ----------
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dueText(s) {
  const [y, m, d] = s.split('-'), t = new Date(y, m - 1, d), n = new Date(); n.setHours(0, 0, 0, 0);
  const left = Math.round((t - n) / 864e5), when = t.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'});
  return left < 0 ? [`Overdue · ${when}`, 'late'] : left === 0 ? ['Due today', 'soon'] : left === 1 ? ['Due tomorrow', 'soon'] : [`Due ${when}`, ''];
}
function todo() {
  const el = $('#todo'); if (!el) return;
  const k = cur.k, t = (S.todo ||= {})[k] ||= [], list = t.map((x, i) => ({...x, i})).sort((a, b) => a.due.localeCompare(b.due));
  el.innerHTML = `<h3>To do</h3><form class="todo" novalidate><input id="tn" placeholder="Assignment" aria-label="Assignment" maxlength="80" autocomplete="off"><input id="td" type="date" aria-label="Due date" value="${iso(new Date(Date.now() + 864e5))}"><button class="btn main">Add</button></form>
    ${list.length ? `<ul class="rows todos">${list.map(x => { const [d, c] = dueText(x.due); return `<li><div>${esc(x.n)}<small class="${c}">${d}</small></div><button class="done" data-i="${x.i}" aria-label="Mark ${esc(x.n)} done">Done</button></li>`; }).join('')}</ul>` : '<p class="blank2">Nothing due. Add homework, projects or tests above.</p>'}`;
  const d = $('#td', el), pick = () => { try { d.showPicker(); } catch {} };
  d.onclick = pick; // the whole box opens the calendar, not just the little icon
  $('form', el).onsubmit = e => { e.preventDefault(); const n = $('#tn', el); if (!n.value.trim()) return n.focus(); if (!d.value) return pick(); t.push({n:n.value.trim(), due:d.value}); save(); todo(); $('#tn').focus(); };
  const ul = $('.todos', el); if (ul) ul.onclick = e => { const b = e.target.closest('.done'); if (!b) return; const i = +b.dataset.i, [x] = t.splice(i, 1); save(); todo(); toast(`Done: ${x.n}`, 'Undo', () => { t.splice(i, 0, x); save(); if (sheet.open && cur.k === k) todo(); }); };
}

function reflow(fn) { // cards glide to their new places when the order changes
  const at = new Map($$('.cardwrap', view).map(w => [w.firstElementChild.dataset.c, w.getBoundingClientRect()]));
  fn(); if (calm) return;
  $$('.cardwrap', view).forEach(w => { const a = at.get(w.firstElementChild.dataset.c), b = w.getBoundingClientRect(); if (!a) return; const dx = a.left - b.left, dy = a.top - b.top;
    if (dx || dy) w.animate({transform:[`translate(${dx}px,${dy}px)`, 'none']}, {duration:560, easing:SPRING}); });
}
function flyTodo(text, from, c, i) { // the new item flies from the box at the top to its class card
  const card = $(`.card[data-c="${c}"]`, view)?.parentElement, li = $(`.due .done[data-i="${i}"]`, card)?.closest('li') || $('.due .more', card)?.closest('li');
  if (!li || calm) return;
  const box = li.closest('.cardwrap'), r0 = li.getBoundingClientRect(), off = r0.top < 0 || r0.bottom > innerHeight;
  if (off) box.scrollIntoView({block:'center', behavior:'smooth'});
  li.style.visibility = 'hidden';
  const g = document.createElement('div'); g.className = 'fly'; g.textContent = text; document.body.append(g);
  Object.assign(g.style, {left:from.left + 'px', top:from.top + 'px', width:from.width + 'px', height:from.height + 'px'});
  setTimeout(() => {
    const m = new DOMMatrix(getComputedStyle(box).transform), q = li.getBoundingClientRect(), to = {left:q.left - m.e, top:q.top - m.f, width:q.width, height:q.height}; // where it ends up once the card finishes gliding
    const a = g.animate([{left:from.left + 'px', top:from.top + 'px', width:from.width + 'px', height:from.height + 'px'}, {left:to.left + 'px', top:to.top + 'px', width:to.width + 'px', height:to.height + 'px', offset:.85}, {left:to.left + 'px', top:to.top + 'px', width:to.width + 'px', height:to.height + 'px', opacity:0}], {duration:720, easing:PUSH, fill:'forwards'});
    const end = () => { g.remove(); li.style.visibility = ''; li.animate({backgroundColor:[css('--press') || '#8884', 'transparent']}, {duration:900}); };
    a.onfinish = end; setTimeout(() => g.isConnected && end(), 1500);
  }, off ? 420 : 0);
}

// ---------- Switching between grades only and assignments ----------
function flip() {
  if (S.mode === 'work') { // carry each worked-out grade over so the numbers and graphs stay put
    for (const k of Object.keys(S.grades)) {
      const g = S.grades[k]; if (!g.length) continue; const v = hist(k), m = S.marks[k] ||= [];
      if (!m.length) m.push(...v.map((x, i) => ({v:x, d:g[i].d, auto:1})));
      else if (m.findLast(x => x.auto)?.v !== v.at(-1)) m.push({v:v.at(-1), d:today(), auto:1});
    }
    S.mode = 'grade'; save(); dashAgain(); toast('Tracking just your grades. Your assignments are saved.', 'Undo', () => { S.mode = 'work'; save(); dashAgain(); });
  } else { S.mode = 'work'; S.review = graded().map(o => key(o)); save(); dashAgain(); toast('Tracking assignments. Tap a class to set up how it’s graded.', 'Undo', () => { S.mode = 'grade'; save(); dashAgain(); }); }
}
const dashAgain = () => { const n = view.cloneNode(false); view.replaceWith(n); view = n; dash(); };

// ---------- First-time grading setup, one class per screen ----------
const undecided = k => !planOf(k) && !S.ok[k] && !S.ok[other(k)] && !list(k).length;
function begin() { // from the schedule (or after switching to assignments) to the dashboard, through any class not set up yet
  S.queue = []; S.qi = 0; go('dash');
}
function setup() {
  const id = S.queue[S.qi]; if (!id || !now().some(o => o.c === id)) { S.view = 'dash'; save(); return dash(); }
  cur = {id, k:id + ':' + S.sem, setup:true}; view.classList.add('first');
  view.innerHTML = `<header><button class="btn plain" id="back">${icon('back')}Back</button><span>Class ${S.qi + 1} of ${S.queue.length}</span></header><div class="mid"></div><div class="foot"><button class="btn main" id="next">${S.qi + 1 < S.queue.length ? 'Next class' : 'Open dashboard'}</button></div>`;
  page = $('.mid', view); editor();
  $('#back', view).onclick = () => { if (S.qi) { S.qi--; go('setup', -1); } else go('schedule', -1); };
  $('#next', view).onclick = () => { if (undecided(cur.k)) return; if (S.qi + 1 < S.queue.length) { S.qi++; go('setup'); } else go('dash'); };
}

sheet.addEventListener('cancel', e => { e.preventDefault(); cur.plan && !cur.ask ? toCourse() : shut(); });
sheet.addEventListener('click', e => { if (e.target === sheet) { const r = sheet.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut(); } });
function detail() {
  const c = BY_ID[cur.id], o = now().find(x => x.c === cur.id); cur.plan = false;
  page.innerHTML = `<div class="in"><div class="bar"><div><h2 id="sheet-title">${esc(c.name)}</h2><p>Period ${o.p}, semester ${S.sem}${c.weighted ? ', weighted' : ''}</p></div><button class="btn round" id="close" aria-label="Close">${icon('x')}</button></div>
    <div id="top"></div>
    <form class="add" novalidate><input id="an" placeholder="Assignment" aria-label="Assignment name" maxlength="60" autocomplete="off"><input id="ae" inputmode="decimal" placeholder="Score" aria-label="Points earned" autocomplete="off"><input id="am" inputmode="decimal" placeholder="Out of" aria-label="Points possible" autocomplete="off"><button class="btn main">Add</button><div class="chips" id="cats" role="radiogroup" aria-label="Category"></div></form>
    <div id="rows"></div><div id="parts"></div></div>`;
  $('#close').onclick = shut;
  const f = $('form', sheet), ls = planOf(cur.k) && leaves(planOf(cur.k)); let pick = null, mine = false;
  const paint = () => $$('#cats button').forEach(b => b.setAttribute('aria-checked', b.dataset.id === pick));
  if (ls?.length > 1) { $('#cats').innerHTML = ls.map(l => `<button type="button" role="radio" data-id="${l.id}">${esc(l.n)}</button>`).join(''); pick = ls[0].id; paint(); }
  $('#cats').onclick = e => { const b = e.target.closest('button'); if (b) { pick = b.dataset.id; mine = true; paint(); } };
  $('#an').oninput = e => { if (ls && !mine) { const x = guess(e.target.value, ls); if (x) { pick = x.id; paint(); } } };
  f.onsubmit = e => {
    e.preventDefault(); const [n, a, m] = ['#an', '#ae', '#am'].map(s => $(s)), ev = parseFloat(a.value), mv = parseFloat(m.value);
    a.classList.toggle('bad', !(ev >= 0)); m.classList.toggle('bad', !(mv > 0));
    if (!(ev >= 0) || !(mv > 0)) return (ev >= 0 ? m : a).focus();
    const was = hist(cur.k).at(-1);
    (S.grades[cur.k] ||= []).push({n:n.value.trim() || 'Assignment', e:ev, m:mv, d:today(), ...(pick && {c:pick})}); mine = false; save(); e.target.reset(); n.focus(); body(was);
  };
}
function body(was) {
  const g = list(cur.k), plan = planOf(cur.k), ls = plan && leaves(plan), v = run(g, plan), top = $('#top'), pct = g.map(x => r1(100 * x.e / x.m));
  if (!g.length) { top.innerHTML = '<p class="blank">No grades yet. Add your first below.</p>'; $('#rows').innerHTML = ''; parts(); return; }
  const show = cur.mode ? pct : v;
  top.className = trend(v).cls;
  top.innerHTML = `${heroHTML(v.at(-1))}<div class="mid2"><div id="lab">${deltaHTML(v, 'this semester')}</div><div class="seg" data-on="${cur.mode}" role="group" aria-label="Chart"><i></i><button type="button" aria-pressed="${!cur.mode}">Grade</button><button type="button" aria-pressed="${!!cur.mode}">Scores</button></div></div><svg class="plot" role="img" aria-label="${cur.mode ? 'Score on each assignment' : 'Course grade after each assignment'}, listed below"></svg>`;
  const lab = $('#lab').innerHTML;
  $$('.seg button', top).forEach((b, i) => b.onclick = () => { cur.mode = i; $('.seg', top).dataset.on = i; setTimeout(body, calm ? 0 : 180); });
  plot($('svg.plot', top), show, {axis:true, onScrub:i => { if (top.busy) return; setHero(top, i === null ? v.at(-1) : show[i]); $('#lab').innerHTML = i === null ? lab : `<p class="delta">${esc(g[i].n)}<span>${day(g[i].d)}</span></p>`; }});
  if (was !== undefined) count(top, was, v.at(-1));
  parts();
  const pickCat = (x, i) => ls?.length > 1 ? `, <select data-i="${i}" aria-label="Category for ${esc(x.n)}">${ls.map(l => `<option value="${l.id}"${catOf(x, ls) === l ? ' selected' : ''}>${esc(l.n)}</option>`).join('')}</select>` : '';
  $('#rows').innerHTML = `<h3>Assignments</h3><ul class="rows">${g.map((x, i) => `<li><div>${esc(x.n)}<small>${day(x.d)}${x.s ? ', sample' : ''}${pickCat(x, i)}</small></div><span>${pct[i].toFixed(0)}%<small>${x.e} / ${x.m}</small></span><button data-i="${i}" aria-label="Delete ${esc(x.n)}">${icon('x')}</button></li>`).reverse().join('')}</ul>`;
  $('#rows').onchange = e => { const w = v.at(-1); g[e.target.dataset.i].c = e.target.value; save(); body(w); };
  $('#rows').onclick = e => { const b = e.target.closest('button'); if (b) { const w = v.at(-1); const i = +b.dataset.i, k = cur.k, x = g.splice(i, 1)[0]; save(); body(w); toast(`Deleted ${x.n}`, 'Undo', () => { g.splice(i, 0, x); save(); if (sheet.open && cur.k === k) body(); else if (S.view === 'dash') cards(1); }); } };
}

// Where the grade comes from: every category with its weight and current percent
function parts() {
  const plan = planOf(cur.k), el = $('#parts');
  if (!plan) el.innerHTML = `<div class="hd"><h3>How it’s graded</h3><button class="btn plain" id="edit">Edit</button></div><ul class="rows"><li><div>All points<small>Every point counts the same</small></div></li></ul>`;
  else {
    const ls = leaves(plan), sums = {}; list(cur.k).forEach(g => tally(sums, g, ls));
    el.innerHTML = `<div class="hd"><h3>How it’s graded</h3><button class="btn plain" id="edit">Edit</button></div><ul class="rows">${ls.map(l => { const v = score(l, sums); return `<li><div>${esc(l.n)}<small>${sums[l.id]?.k || 0} ${sums[l.id]?.k === 1 ? 'grade' : 'grades'}</small></div><span>${v === null ? '<small>Not graded yet</small>' : cut(v).toFixed(1) + '%'}</span></li>`; }).join('')}</ul><p class="foot">Categories without grades are left out until they have one.</p>`;
  }
  $('#edit').onclick = toPlan;
}
const slide = d => calm || $('.in', page).animate({transform:[`translateX(${d * 60}px)`, 'none'], opacity:[0, 1]}, {duration:420, easing:PUSH});
function toCourse() { cur.plan = false; detail(); body(); sheet.scrollTop = 0; slide(-1); }
function toPlan() { cur.plan = true; editor(); sheet.scrollTop = 0; slide(1); }

// ---------- Grading setup ----------
// Every plan has the same simple shape here: [everything except the final, final?], and any category may have parts.
const pc = n => String(Math.round(n * 10) / 10), r10 = n => Math.round(n * 10) / 10, total = t => t.reduce((n, c) => n + c.w, 0);
const thirds = () => [cat('Labs', 33), cat('Concept quizzes', 33), cat('Tests', 33)];
const TEMPLATES = [
  ['Just points', 'Every point counts the same.', () => null],
  ['Tests, homework, final', 'Tests count the most.', () => [cat('Coursework', 85, [cat('Tests', 90), cat('Homework', 10)]), cat('Final exam', 15)]],
  ['Tests come in parts', 'Labs, quizzes and tests are separate.', () => [cat('Coursework', 85, [cat('Evidence', 90, thirds()), cat('Homework', 10)]), cat('Final exam', 15)]]
];
const KINDS = ['Tests', 'Quizzes', 'Homework', 'Labs', 'Projects', 'Essays', 'Classwork', 'Participation'];
const clone = t => t.map(c => ({...c, id:uid(), ...(c.kids && {kids:clone(c.kids)})}));
function canon(t) { // fit any older, deeper plan into that shape without changing what counts how much
  const fin = t.length > 1 && t.find(c => /final/i.test(c.n)), rest = t.filter(c => c !== fin), sum = total(rest) || 1;
  const cats = rest.length === 1 && rest[0].kids ? rest[0].kids : rest;
  cats.forEach(c => { if (c.kids) c.kids = c.kids.flatMap(k => k.kids ? leaves(k.kids).map(l => ({id:l.id, n:l.n, w:r10(k.w * l.share)})) : [k]); });
  return [{id:'cw', n:'Coursework', w:r10(100 - (fin ? fin.w : 0)), kids:cats}, ...(fin ? [fin] : [])];
}
const mineNow = () => S.plans[cur.k] = canon(structuredClone(planOf(cur.k))); // edit this semester's own copy
// Pin each grade to its category so moving categories around never loses one
const settle = () => { const p = planOf(cur.k); if (p) { const ls = leaves(p); list(cur.k).forEach(g => g.c = catOf(g, ls).id); } };
function change(fn, msg) {
  const was = JSON.stringify([S.plans, S.grades, S.ok]), k = cur.k; settle(); fn(); settle(); save(); editor();
  if (msg) toast(msg, 'Undo', () => { [S.plans, S.grades, S.ok] = JSON.parse(was); save(); if (cur.setup) { if (S.view === 'setup' && cur.k === k) editor(); } else if (sheet.open && cur.k === k) cur.plan ? editor() : (detail(), body()); else if (S.view === 'dash') cards(1); });
}
const move = (from, to) => { const ls = leaves(to); list(cur.k).forEach(g => { if (from.includes(g.c)) g.c = (guess(g.n, ls) || ls[0]).id; }); };
const groupOf = (p, up) => up ? p[0].kids.find(c => c.id === up).kids : p[0].kids;
const short = n => /^homework$/i.test(n.trim()) ? 'HW' : /^final exam$/i.test(n.trim()) ? 'Final' : n; // the bars are narrow
const same = t => Math.max(...t.map(x => x.w)) - Math.min(...t.map(x => x.w)) < .15;
const shape = t => JSON.stringify(t.map(c => [c.n, c.w, c.kids && shape(c.kids)]));

// The whole grade as one stack of labelled blocks: the bigger the block, the more it counts
const SHADE = [100, 78, 62, 28, 18, 10];
const stack = (t, mini) => `<div class="stack${mini ? ' mini' : ''}">${t.map((l, i) => { const s = SHADE[Math.min(i, 5)]; return `<div data-id="${l.id}" class="${s > 50 ? 'inv' : ''}" style="--s:${s}%;flex-grow:${Math.max(.5, l.share * 100)}"><span>${esc(l.n)}</span></div>`; }).join('')}</div>`;

// The whole grade is one bar. A piece with parts splits inside itself: its label on top, its parts underneath.
function editor() {
  const raw = planOf(cur.k), plan = raw && canon(structuredClone(raw)), c = BY_ID[cur.id], cats = plan?.[0].kids, fin = plan?.[1];
  const others = [...new Map(Object.keys(S.plans).filter(k => S.plans[k] && k.slice(0, -2) !== cur.id && BY_ID[k.slice(0, -2)]).map(k => [k.slice(0, -2), k])).values()];
  const picked = plan ? (cats.some(x => x.kids) ? 2 : 1) : (cur.setup || cur.ask) && undecided(cur.k) ? -1 : 0;
  const custom = plan && !TEMPLATES.some(([, , f]) => { const t = f(); return t && shape(t) === shape(plan); });
  const top = plan ? (fin ? [plan[0], fin] : cats) : [], topUp = fin ? 'top' : '';
  const walk = (t, up) => t.flatMap(x => [{x, up}, ...(x.kids ? walk(x.kids, x.id === 'cw' ? '' : x.id) : [])]);
  const sel = plan && cur.sel && walk(top, topUp).find(o => o.x.id === cur.sel);
  const SH = [[100, 72], [46, 32], [20, 12]];
  const cell = (x, i, up, d) => { const s = SH[Math.min(d, 2)][i % 2], kup = x.id === 'cw' ? '' : x.id;
    return `<div class="cell${x.kids ? ' parent' : ''}" data-id="${x.id}" style="flex-grow:${x.w || .01}">
      <button class="sg${cur.sel === x.id ? ' on' : ''}${s > 50 ? ' inv' : ''}" data-id="${x.id}" data-up="${up}" data-n="${esc(x.n)}" style="--s:${s}%" aria-label="${esc(x.n)}, ${pc(x.w)}${x.kids ? `, split into ${x.kids.length}` : ''}"><b>${esc(short(x.n))}</b><span>${pc(x.w)}</span></button>
      ${x.kids ? `<div class="kids">${x.kids.map((k, j) => cell(k, j, kup, d + 1)).join('')}</div>` : ''}</div>`; };
  const panel = () => {
    if (cur.adding != null) return `<div class="pick adding">${[...(cur.adding === '' && !fin ? ['Final exam'] : []), ...KINDS.filter(n => !groupOf(plan, cur.adding).some(x => x.n.toLowerCase() === n.toLowerCase())), 'Other'].map(n => `<button class="chip" data-a="add" data-n="${n}">${n}</button>`).join('')}</div>`;
    if (!sel) return `<div class="pick idle"><span>Tap a part to change it</span><button class="chip" data-a="addmenu" data-up="">${icon('plus')}Add</button></div>`;
    const {x, up} = sel, fixed = up === 'top';
    return `<div class="pick row" data-id="${x.id}" data-up="${up}"${x === fin ? ' data-fin="1"' : ''}${x.id === 'cw' ? ' data-cw="1"' : ''}>
      ${fixed ? `<span class="nm">${esc(x.n)}</span>` : `<input class="nm" id="n-${x.id}" value="${esc(x.n)}" maxlength="24" aria-label="Name" autocomplete="off">`}
      <input class="amt" id="w-${x.id}" inputmode="decimal" autocomplete="off" maxlength="5" aria-label="How much ${esc(x.n)} counts">
      ${up === '' ? `<button class="chip" data-a="${x.kids ? 'join' : 'parts'}" data-id="${x.id}">${x.kids ? 'Unsplit' : 'Split'}</button>` : ''}
      ${x.id === 'cw' ? '' : `<button class="x" data-a="del" aria-label="Remove ${esc(x.n)}"${up !== 'top' && groupOf(plan, up).length < 2 ? ' disabled' : ''}>${icon('x')}</button>`}</div>`;
  };
  const NAMES = ['Just points', 'Tests, HW, final', 'Tests in parts'];
  page.innerHTML = `<div class="in">${cur.setup ? `<h1>How is ${esc(c.name)} graded?</h1>` : `<div class="bar nav"><button class="btn plain" id="done2">${icon('back')}${esc(c.name)}</button></div><h2 id="sheet-title" class="big">How is it graded?</h2>`}
    <div class="choose">${NAMES.map((n, i) => `<button data-t="${i}" aria-pressed="${i === picked && !cur.same}">${n}</button>`).join('')}${others.length ? `<label class="samepick${cur.same ? ' on' : ''}"><select id="same" aria-label="Same as another class"><option value="">Same as…</option>${others.map(k => `<option value="${k}"${cur.same === k ? ' selected' : ''}>Same as ${esc(BY_ID[k.slice(0, -2)].name)}</option>`).join('')}</select>${icon('back')}</label>` : ''}</div>
    ${plan ? `<div class="work"><div class="one">${top.map((x, i) => cell(x, i, topUp, 0)).join('')}</div>${panel()}</div>` : picked === 0 ? `<div class="work"><div class="one"><div class="cell"><button class="sg inv" style="--s:100%" tabindex="-1"><b>All points</b><span>Every point counts the same</span></button></div></div></div>` : ''}${cur.ask ? `<button class="btn main okk" id="ok2"${undecided(cur.k) ? ' disabled' : ''}>Done</button>` : ''}</div>`;
  if (cur.setup) $('#next', view).disabled = undecided(cur.k); else $('#done2').onclick = cur.ask ? shut : toCourse; // until a class is set up, backing out goes home
  if (cur.ask) $('#ok2').onclick = () => { if (undecided(cur.k)) return; S.review = (S.review || []).filter(k => k !== cur.k); cur.ask = 0; save(); toCourse(); };
  const pick = (ti, k) => {
      if (ti !== undefined && +ti === picked && !cur.same && !custom) return;
      cur.same = k; cur.sel = cur.adding = null;
      const t = k ? clone(S.plans[k]) : TEMPLATES[ti][2]();
      return change(() => { if (t) { S.plans[cur.k] = t; delete S.ok[cur.k]; } else { S.ok[cur.k] = 1; delete S.plans[cur.k]; if (S.plans[other(cur.k)]) S.plans[cur.k] = [cat('All grades', 100)]; } list(cur.k).forEach(g => delete g.c); }, plan ? 'Changed how this class is graded' : '');
  };
  const sm = $('#same', page); if (sm) sm.onchange = () => sm.value ? pick(undefined, sm.value) : null;
  $('.in', page).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) return pick(b.dataset.t);
    if (b.classList.contains('sg') && b.dataset.id) { // tap a part to change it; tap again to let go
      const id = b.dataset.id; cur.adding = null; cur.sel = cur.sel === id ? null : id;
      editor(); const f = $('#w-' + id, page); if (f && cur.sel) { f.focus(); f.select(); } return;
    }
    const a = b.dataset.a; if (!a) return;
    const row = b.closest('.row'), id = b.dataset.id || row?.dataset.id, up = row?.dataset.up;
    if (a === 'addmenu') { cur.adding = b.dataset.up; cur.sel = null; return editor(); }
    let focus;
    if (a === 'add') {
      const into = cur.adding; cur.adding = null;
      if (b.dataset.n === 'Final exam') { cur.sel = null; return change(() => { const p = mineNow(); p[0].w = 85; p.push(cat('Final exam', 15)); }); }
      change(() => { const t = groupOf(mineNow(), into), n = cat(b.dataset.n, into && same(t) ? t[0].w : 10); t.push(n); cur.sel = n.id; focus = b.dataset.n === 'Other' ? '#n-' + n.id : '#w-' + n.id; });
    }
    if (a === 'del' && row.dataset.fin) { cur.sel = null; return change(() => { const p = mineNow(), ids = p[1].kids ? leaves(p[1].kids).map(l => l.id) : [p[1].id]; p.pop(); p[0].w = 100; move(ids, p); }, 'Removed the final exam'); }
    if (a === 'del') { const n = $('.nm', row).value; cur.sel = null; change(() => { const p = mineNow(), t = groupOf(p, up), [gone] = t.splice(t.findIndex(x => x.id === id), 1); move(gone.kids ? leaves(gone.kids).map(l => l.id) : [id], up ? t : p); }, `Removed ${n}`); }
    if (a === 'parts') change(() => { const x = groupOf(mineNow(), '').find(x => x.id === id); x.kids = /evidence|test|assess/i.test(x.n) ? thirds() : [cat('Part 1', 50), cat('Part 2', 50)]; move([id], x.kids); });
    if (a === 'join') change(() => { const x = groupOf(mineNow(), '').find(x => x.id === id), ids = leaves(x.kids).map(l => l.id); delete x.kids; list(cur.k).forEach(g => { if (ids.includes(g.c)) g.c = id; }); });
    if (focus) { const f = $(focus, page); f?.focus(); f?.select(); }
  };
  if (!plan) return;
  const nm = $('input.nm', page); if (nm) nm.oninput = () => { const row = nm.closest('.row'), x = groupOf(mineNow(), row.dataset.up).find(x => x.id === row.dataset.id); x.n = nm.value.trim() || 'Other'; save(); sync(); };
  $('.work', page).onchange = e => { if (e.target.matches('.amt')) setTo(e.target.closest('.row'), parseFloat(e.target.value)); };
  $('.work', page).onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); };
  const f = $('.amt', page); if (f) f.onfocus = () => f.select();
  sync();
}
// Set one amount. Only the sizes next to each other matter, so nothing has to add up; with two that make 100, the other follows.
function setTo(row, v) {
  if (v >= 0) {
    const p = mineNow(); v = r10(Math.min(1000, v));
    if (row.dataset.fin || row.dataset.cw) { const x = p[row.dataset.fin ? 1 : 0]; x.w = Math.max(1, Math.min(99, v)); p[row.dataset.fin ? 0 : 1].w = r10(100 - x.w); }
    else { const t = groupOf(p, row.dataset.up), x = t.find(x => x.id === row.dataset.id), pair = t.length === 2 && Math.abs(total(t) - 100) < .15 && v <= 100, was = x.w; x.w = v; if (pair) t.find(y => y !== x).w = r10(100 - v); if (!total(t)) x.w = was; }
    save();
  }
  sync();
}
function sync() { // update the bar and numbers in place, so typing never loses its spot
  const p = canon(structuredClone(planOf(cur.k))), all = [p[0], p[1], ...p[0].kids, ...p[0].kids.flatMap(c => c.kids || [])].filter(Boolean), get = id => all.find(c => c.id === id);
  $$('.cell[data-id]', page).forEach(el => { const x = get(el.dataset.id); if (!x) return; el.style.flexGrow = x.w || .01; const b = el.firstElementChild; b.firstChild.textContent = short(x.n); b.lastChild.textContent = pc(x.w); });
  const f = $('.pick .amt', page), r = f?.closest('.row'); if (f && (document.activeElement !== f || !f.value)) f.value = pc(get(r.dataset.id).w);
}

// ---------- Cluster: friends who see each other's schedules and grades ----------
// The server keeps a small copy of what you could share (your schedule and the current grade in each class),
// your choices, and who is linked to whom. It only hands your copy to people in your cluster, minus whatever
// you've turned off or hidden with ghost mode (see supabase/cluster.sql).
const SNAP = 'grades.snap', OPTS0 = {sched:true, grades:false, ghost:false};
let shareT = null, CL = null; // CL: the last answer from the server
function snapshot() {
  const g = {};
  for (const o of S.sched) {
    if (!BY_ID[o.c] || BY_ID[o.c].open) continue;
    try { const v = hist(o.c + ':' + o.s).at(-1); if (Number.isFinite(v)) g[o.c + ':' + o.s] = cut(v); } catch {}
  }
  return {v:1, dn:S.name.trim().slice(0, 30), school:S.school, year:S.year, sched:S.sched.map(({c, p, s}) => ({c, p, s})), g, pic:cleanPic(S.pic)};
}
function shareSoon() { clearTimeout(shareT); shareT = setTimeout(sharePush, 2500); }
function sharePush() {
  if (!token) return; let s; try { s = JSON.stringify(snapshot()); } catch { return; }
  if (s === localStorage.getItem(SNAP)) return;
  rpc('g_share_put', {p_token:token, p_snap:JSON.parse(s)}).then(() => { try { localStorage.setItem(SNAP, s); } catch {} }, () => {}); // quiet: sharing never gets in the way of saving
}

const BUBC = Object.keys(COLORS).filter(k => k !== 'gray' && k !== 'black');
const tone = n => { let h = 7; for (const ch of String(n).toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) | 0; return BUBC[Math.abs(h) % BUBC.length]; };
const initials = n => String(n).trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
const joinLink = () => location.origin + location.pathname.replace(/index\.html$/, '') + '?join=' + encodeURIComponent(CL.invite);
const optsNow = () => ({...OPTS0, ...CL?.opts});
const ago = s => new Date(s).toLocaleDateString('en-US', {month:'short', day:'numeric', year:new Date(s).getFullYear() === new Date().getFullYear() ? undefined : 'numeric'});

// Profile pictures: a photo, or an emoji or your initials on a color you pick. S.pic = {d: photo, e: emoji, c: color}
const PIC_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, EMO = ['😎','🦊','🐼','🐸','🐙','🦄','🐯','🐶','🐱','🐵','🦖','🐳','⚡️','🔥','🌙','⭐️','🍀','🌸','🎧','🎮','🏀','⚽️','🎨','📚'];
function cleanPic(x) { // only ever keep a real image, a short emoji and a known color (pictures from friends go through here too)
  if (!x || typeof x !== 'object') return undefined;
  const o = {}; if (typeof x.d === 'string' && x.d.length < 60000 && PIC_OK.test(x.d)) o.d = x.d; if (typeof x.e === 'string' && x.e && [...x.e].length <= 4) o.e = x.e; if (BUBC.includes(x.c)) o.c = x.c;
  return Object.keys(o).length ? o : undefined;
}
function bubIn(name, pic) { // what a bubble shows, and its color
  const x = cleanPic(pic) || {}, c = x.c || tone(name);
  if (x.d) return {c, cls:' photo', style:`background-image:url(${x.d})`, html:''};
  if (x.e) return {c, cls:' emo', style:'', html:`<b class="emo">${esc(x.e)}</b>`};
  return {c, cls:'', style:'', html:esc(initials(name))};
}
const bigBub = (name, pic, extra = '') => { const f = bubIn(name, pic); return `<span class="bub bbig${f.cls}${extra}" style="--c:light-dark(${COLORS[f.c]});${f.style}">${f.html}</span>`; };

function cluster() {
  const v = view; v.classList.add('clus');
  v.innerHTML = `<header><button class="btn plain" id="back">${icon('back')}Back</button><h1>Cluster</h1><button class="btn round gear" id="gear" aria-label="Settings" ${ONLINE && token ? '' : 'hidden'}>${icon('gear')}</button></header>
    <div class="hive" id="hive" role="group" aria-label="Your cluster"></div><div class="cbody" id="cbody"></div>`;
  $('#back', v).onclick = () => go('dash', -1);
  $('#gear', v).onclick = openSettings;
  $('#hive', v).onclick = e => {
    const b = e.target.closest('.bub'), h = $('#hive', v); if (!b || Date.now() - (h.noTap || 0) < 350) return;
    if (b.classList.contains('spot')) return invite(b);
    openPal(b.dataset.id === 'me' ? 'me' : CL?.people.find(p => p.id === b.dataset.id), b);
  };
  if (!ONLINE || !token) {
    hive(v, []);
    $('#cbody', v).innerHTML = `<p class="clead">Cluster lets friends see each other’s schedules and grades. It needs accounts, which aren’t turned on for this copy of the site.</p>`;
    return;
  }
  if (CL) drawCluster(); else hive(v, []);
  sharePush(); loadCluster();
}
const onCl = () => !!$('#hive', view);
function clusterIn(v) { // the Cluster section at the bottom of the dashboard
  if (!$('#hive', v)) return;
  $('#gear', v).onclick = openSettings;
  $('#hive', v).onclick = e => {
    const b = e.target.closest('.bub'), h = $('#hive', v); if (!b || Date.now() - (h.noTap || 0) < 350) return;
    if (b.classList.contains('spot')) return invite(b);
    openPal(b.dataset.id === 'me' ? 'me' : CL?.people.find(p => p.id === b.dataset.id), b);
  };
  if (CL) drawCluster(); else hive(v, []);
  sharePush(); loadCluster();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && token && view && onCl() && !pal.open) loadCluster(); }); // back to the tab: see who joined
async function loadCluster() {
  const v = view;
  try { CL = await rpc('g_cluster', {p_token:token}); }
  catch (e) {
    if (e.message === 'signed_out') return signedOut();
    if (view !== v || CL) return;
    $('#cbody', v).innerHTML = `<p class="clead">${/function|schema/i.test(e.message) ? 'Cluster isn’t turned on yet. Whoever runs this site needs to add cluster.sql in Supabase.' : 'Can’t reach the server. Check your connection and try again.'}</p>`;
    return;
  }
  if (view === v && $('#hive', v)) drawCluster();
}
// A sentence that shows the first time only (on any device), then fades away.
const TIPS = {};
function tip(id, text) {
  let t = TIPS[id];
  if (!t) { if (S.tips?.[id]) return ''; (S.tips ||= {})[id] = 1; save(); t = TIPS[id] = {at:Date.now(), v:view}; }
  else if (t.v !== view) return '';
  const left = 6500 - (Date.now() - t.at); if (left < 400) return '';
  setTimeout(() => $$(`.tip[data-t="${id}"]`).forEach(e => e.classList.add('out')), left);
  return `<p class="clead tip${left < 6300 ? ' seen' : ''}" data-t="${id}">${text}</p>`;
}
const sw = (k, t, sub, o) => `<li><div>${t}<small>${sub}</small></div><label class="sw"><input type="checkbox" role="switch" data-o="${k}" ${o[k] ? 'checked' : ''} aria-label="${t}"><i></i></label></li>`;
function drawCluster() {
  const v = view, ppl = CL.people || [];
  hive(v, ppl);
  const t = ppl.length ? tip('c-friends', `${ppl.length} ${ppl.length === 1 ? 'friend' : 'friends'} in your cluster. Tap a bubble to see what they share.`) : tip('c-empty', 'Send this link to your friends so they can join your cluster and share schedules and/or grades.');
  $('#cbody', v).innerHTML = `${t}<div class="invite"><input id="link" readonly value="${esc(joinLink())}" aria-label="Your invite link"><button class="btn main" id="copyl">Copy link</button>${navigator.share ? '<button class="btn" id="sharel">Share</button>' : ''}</div>`;
  const c = $('#cbody', v), link = $('#link', c);
  link.onclick = () => link.select();
  $('#copyl', c).onclick = e => {
    const b = e.currentTarget, ok = () => { b.textContent = 'Copied'; b.classList.add('done'); setTimeout(() => { b.textContent = 'Copy link'; b.classList.remove('done'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(link.value).then(ok, () => { link.select(); document.execCommand('copy'); ok(); }); else { link.select(); document.execCommand('copy'); ok(); }
  };
  if ($('#sharel', c)) $('#sharel', c).onclick = () => navigator.share({title:'Join my cluster', text:'Join my cluster so we can see each other’s schedules.', url:link.value}).catch(() => {});
}
// Settings: your picture, what you share, and a fresh invite link.
function openSettings() {
  const o = optsNow(), me = S.name.trim() || 'You', cur = cleanPic(S.pic) || {}, col = cur.c || tone(me);
  pal.innerHTML = `<div class="palx"><header><h2 id="paln" class="sht">Settings</h2><button class="btn round" id="palc" aria-label="Close">${icon('x')}</button></header>
    <div class="picnow">${bigBub(me, S.pic)}<div class="picbtn"><button class="btn" id="pphoto">${cur.d ? 'Change photo' : 'Choose photo'}</button>${cur.d ? '<button class="btn plain red" id="pnone">Remove photo</button>' : ''}</div></div>
    <div class="emos${cur.d ? ' off' : ''}" role="radiogroup" aria-label="Picture"><button role="radio" class="ini" data-e="" aria-checked="${!cur.e}" aria-label="Initials">${esc(initials(me))}</button>${EMO.map(e => `<button role="radio" data-e="${e}" aria-checked="${cur.e === e}">${e}</button>`).join('')}</div>
    <div class="swatch${cur.d ? ' off' : ''}" role="radiogroup" aria-label="Color">${BUBC.map(k => `<button role="radio" data-c="${k}" aria-checked="${col === k}" aria-label="${k}" style="--c:light-dark(${COLORS[k]})"></button>`).join('')}</div>
    <input type="file" id="pfile" accept="image/*" hidden>
    ${CL ? `<h3>What you share</h3><ul class="rows tog${o.ghost ? ' ghosted' : ''}">${sw('sched', 'Schedule', 'Your classes and periods', o)}${sw('grades', 'Grades', 'Your current grade in each class', o)}${sw('ghost', 'Ghost mode', 'Hide everything for now, without changing the switches above', o)}</ul>
    <p class="fine">Only people in your cluster can see what you share. Tap your own bubble to see exactly what they see.</p>
    <button class="btn plain small" id="newl">Get a new link</button>` : ''}</div>`;
  pal.setAttribute('aria-labelledby', 'paln'); pal.classList.remove('small'); pal.from = null;
  if (!pal.open) { pal.showModal(); if (!calm) pal.animate({opacity:[0, 1], transform:['translateY(24px) scale(.97)', 'none']}, {duration:460, easing:SPRING}); }
  $('#palc', pal).onclick = () => pal.close();
  const setPic = x => { S.pic = cleanPic(x); save(); const sc = pal.querySelector('.palx').scrollTop; openSettings(); pal.querySelector('.palx').scrollTop = sc; if (onCl()) hive(view, CL?.people || [], true); const b = $('.picnow .bub', pal); if (!calm) b.animate({transform:['scale(.7)', 'scale(1.06)', 'none']}, {duration:520, easing:SPRING}); };
  $('.emos', pal).onclick = e => { const b = e.target.closest('[data-e]'); if (b) setPic({e:b.dataset.e || undefined, c:cur.c}); };
  $('.swatch', pal).onclick = e => { const b = e.target.closest('[data-c]'); if (b) setPic({...cur, d:undefined, c:b.dataset.c}); };
  $('#pphoto', pal).onclick = () => $('#pfile', pal).click();
  if ($('#pnone', pal)) $('#pnone', pal).onclick = () => setPic({...cur, d:undefined});
  $('#pfile', pal).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { setPic({...cur, d:await squarePhoto(f)}); } catch { toast('That picture didn’t work. Try another one.'); }
  };
  if (!CL) return;
  $('.tog', pal).onchange = e => {
    const k = e.target.dataset.o; if (!k) return;
    const was = {...optsNow()}; CL.opts = {...was, [k]:e.target.checked};
    $('.tog', pal).classList.toggle('ghosted', !!CL.opts.ghost); if (onCl()) hive(view, CL.people || [], true);
    rpc('g_share_opts', {p_token:token, p_opts:CL.opts}).then(r => { CL.opts = r; }, () => { CL.opts = was; if (pal.open) openSettings(); toast('Couldn’t save that. Try again.'); });
    if (k === 'ghost') toast(e.target.checked ? 'Ghost mode on. Your cluster can’t see your grades or schedule.' : 'Ghost mode off');
  };
  $('#newl', pal).onclick = async e => {
    const b = e.currentTarget;
    if (!b.sure) { b.sure = 1; b.textContent = 'Tap again. Your old link will stop working.'; return; }
    try { CL.invite = (await rpc('g_new_invite', {p_token:token})).invite; b.sure = 0; b.textContent = 'Get a new link'; if (onCl()) drawCluster(); toast('New link ready. The old one no longer works.'); } catch { toast('Couldn’t make a new link. Try again.'); }
  };
}
async function squarePhoto(f) { // crop to a square from the middle and shrink, so it's small enough to share
  const img = await createImageBitmap(f), n = Math.min(img.width, img.height), c = Object.assign(document.createElement('canvas'), {width:192, height:192});
  c.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 192, 192);
  for (const q of [.82, .7, .55]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 45000) return d; }
  throw new Error('big');
}
function invite(from) {
  if (!CL) return;
  const l = joinLink();
  if (!calm) from?.animate({transform:['scale(var(--s))', 'scale(calc(var(--s)*1.15))', 'scale(var(--s))']}, {duration:420, easing:SPRING});
  if (navigator.share) return navigator.share({title:'Join my cluster', url:l}).catch(() => {});
  navigator.clipboard?.writeText(l).then(() => toast('Invite link copied. Send it to a friend.'), () => {});
}

// The cluster: you in the middle, friends packed around you in rings like watch app icons. Drag it around:
// bubbles swell near the middle and shrink toward the edge, then it springs back.
const fish = (x, y, R) => { const t = Math.min(1.35, Math.hypot(x, y) / R); return Math.max(.38, 1 - .46 * t * t).toFixed(3); };
const fade = (x, y, R) => { const t = Math.hypot(x, y) / R; return Math.max(.25, Math.min(1, 1 - (t - .95) * 1.6)).toFixed(2); };
function hive(v, ppl, still) {
  const el = $('#hive', v); if (!el) return;
  const ghost = !!CL?.opts?.ghost, all = [{id:'me', name:S.name.trim() || 'You', me:1, pic:S.pic}, ...ppl];
  while (all.length < 7) all.push({empty:1}); // empty spots around you: tap one to invite someone
  const pos = [[0, 0]], dir = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  for (let ring = 1; pos.length < all.length; ring++) { let q = -ring, r = ring; for (let i = 0; i < 6; i++) for (let j = 0; j < ring; j++) { pos.push([q, r]); q += dir[i][0]; r += dir[i][1]; } }
  const rings = Math.max(...pos.slice(0, all.length).map(([q, r]) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r))));
  const W = el.clientWidth || 360, H = el.clientHeight || 380, step = Math.min(104, (Math.min(W, H * 1.1) - 24) / (2 * rings + 1)), R = el.R = step * (rings + .75);
  el.innerHTML = all.map((p, i) => {
    const [q, r] = pos[i], x = step * (q + r / 2), y = step * .866 * r, d = Math.round(step * .9), ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
    const base = `data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" style="--x:${x.toFixed(1)};--y:${y.toFixed(1)};--s:${fish(x, y, R)};--o:${fade(x, y, R)};--d:${d};--n:${ring};--i:${i}`;
    if (p.empty) return `<button class="bub spot${still ? ' nopop' : ''}" ${base}" aria-label="Invite a friend">${icon('plus')}</button>`;
    const gh = p.me ? ghost : p.ghost, f = bubIn(p.name, p.pic);
    return `<button class="bub${p.me ? ' me' : ''}${gh ? ' gm' : ''}${f.cls}${still ? ' nopop' : ''}" data-id="${esc(p.id)}" ${base};--c:light-dark(${COLORS[f.c]});${f.style}" aria-label="${p.me ? 'You' : esc(p.name)}${gh ? ', ghost mode' : ''}">${f.html}${gh ? `<em>${icon('ghost')}</em>` : ''}<span class="bnm">${p.me ? 'You' : esc(p.name.split(' ')[0])}</span></button>`;
  }).join('');
  pan(el);
  if (!hive.ro) hive.ro = new ResizeObserver(([e]) => { // redraw only when the width really changes (turning a phone, resizing a window)
    const w = Math.round(e.contentRect.width), t = e.target; if (t.w && t.w !== w && view.contains(t)) { t.w = w; hive(view, CL?.people || [], true); } t.w = w; });
  if (hive.ro.el !== el) { hive.ro.disconnect(); hive.ro.observe(el); hive.ro.el = el; }
}
function pan(el) {
  if (el.panned) return; el.panned = 1;
  let st = null, ox = 0, oy = 0, vx = 0, vy = 0, raf = 0;
  const place = () => { for (const b of el.children) { const x = +b.dataset.x + ox, y = +b.dataset.y + oy, st = b.style; st.setProperty('--x', x.toFixed(1)); st.setProperty('--y', y.toFixed(1)); st.setProperty('--s', fish(x, y, el.R)); st.setProperty('--o', fade(x, y, el.R)); } };
  let trail = [];
  el.addEventListener('pointerdown', e => { if (e.button) return; cancelAnimationFrame(raf); el.classList.remove('panning'); st = {x:e.clientX - ox, y:e.clientY - oy, sx:e.clientX, sy:e.clientY, id:e.pointerId, moved:false}; trail = [[e.timeStamp, ox, oy]]; });
  el.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.moved) { if (Math.hypot(e.clientX - st.sx, e.clientY - st.sy) < 6) return; st.moved = true; el.classList.add('panning'); try { el.setPointerCapture(e.pointerId); } catch {} }
    const lim = el.R * .6, rub = d => Math.sign(d) * lim * (1 - Math.exp(-Math.abs(d) / lim)); // gets harder the farther you pull
    ox = rub(e.clientX - st.x); oy = rub(e.clientY - st.y); place();
    trail.push([e.timeStamp, ox, oy]); if (trail.length > 6) trail.shift();
  });
  const end = () => {
    if (!st) return; const moved = st.moved; st = null; if (!moved) return;
    el.noTap = Date.now();
    if (calm) { ox = oy = 0; place(); return el.classList.remove('panning'); }
    const [t0, x0, y0] = trail[0] || [0, ox, oy], [t1] = trail.at(-1) || [16], dt = Math.max(16, t1 - t0), cap = v => Math.max(-40, Math.min(40, v));
    vx = cap((ox - x0) / dt * 16); vy = cap((oy - y0) / dt * 16); // keep the speed of your throw for the first frames
    const spring = () => { vx = (vx - ox * .085) * .84; vy = (vy - oy * .085) * .84; ox += vx; oy += vy; place();
      if (Math.abs(ox) + Math.abs(oy) + Math.abs(vx) + Math.abs(vy) > .25) raf = requestAnimationFrame(spring); else { ox = oy = 0; place(); el.classList.remove('panning'); } };
    raf = requestAnimationFrame(spring);
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}

// A friend's card: what they share, and the classes you have together.
function openPal(p, from) {
  if (!p) return;
  const me = p === 'me', o = optsNow(), snap = me ? snapshot() : null;
  const d = me ? {name:S.name.trim() || 'You', school:S.school, year:S.year, ghost:o.ghost, sched:o.ghost || !o.sched ? null : snap.sched, grades:o.ghost || !o.grades ? null : snap.g} : p;
  let sem = S.sem;
  const draw = () => {
    const mine = S.sched.filter(x => x.s === sem), g = d.grades || {};
    const gr = id => g[id + ':' + sem], gl = v => `${cut(v).toFixed(1)}% <b>${letter(v).replace('-', '−')}</b>`;
    let rows = [];
    if (d.sched) rows = d.sched.filter(x => x.s === sem && BY_ID[x.c]).sort((a, b) => a.p - b.p).map(x => ({c:BY_ID[x.c], p:x.p, v:gr(x.c)}));
    else if (d.grades) rows = Object.keys(g).filter(k => k.endsWith(':' + sem) && BY_ID[k.split(':')[0]]).map(k => ({c:BY_ID[k.split(':')[0]], v:g[k]}));
    const vals = rows.filter(x => x.v !== undefined && !x.c.open), pt = x => 'FDCBA'.indexOf(letter(x)[0]);
    const gpa = vals.length ? (vals.reduce((n, x) => n + pt(x.v), 0) / vals.length).toFixed(2) : null, wgpa = vals.length ? (vals.reduce((n, x) => { const q = pt(x.v); return n + q + (q > 1 && x.c.weighted ? 1 : 0); }, 0) / vals.length).toFixed(2) : null;
    const tag = x => { if (me || x.c.open) return ''; const m = mine.find(y => y.c === x.c.id); return m ? (m.p === x.p ? '<small class="tg">Together, same period</small>' : `<small>You take this too, period ${m.p}</small>`) : ''; };
    const both = rows.filter(x => !x.c.open && mine.some(y => y.c === x.c.id && y.p === x.p)).length;
    const who = me ? 'You' : esc(d.name.split(' ')[0]);
    const body = d.ghost ? `<p class="pnote">${icon('ghost')}${me ? 'Ghost mode is on. Your cluster can’t see your grades or schedule.' : `${who} is in ghost mode right now.`}</p>`
      : !d.sched && !d.grades ? `<p class="pnote">${me ? 'You aren’t sharing anything yet. Turn on Schedule or Grades in Settings.' : `${who} isn’t sharing anything yet.`}</p>`
      : `<div class="seg psem" data-on="${sem - 1}" role="group" aria-label="Semester"><i></i><button aria-pressed="${sem === 1}">Semester 1</button><button aria-pressed="${sem === 2}">Semester 2</button></div>
        ${gpa ? `<div class="stats pstats"><div><b>${gpa}</b>GPA</div><div><b>${wgpa}</b>Weighted GPA</div>${!me && d.sched ? `<div><b>${both}</b>Classes together</div>` : ''}</div>` : !me && d.sched && both ? `<p class="pboth">${both} ${both === 1 ? 'class' : 'classes'} together this semester</p>` : ''}
        ${rows.length ? `<ul class="rows prow">${rows.map((x, i) => `<li style="--k:${i}">${x.p ? `<span class="pn">${x.p}</span>` : ''}<i class="cdot" style="--c:light-dark(${COLORS[hue(x.c.dept)]})"></i><div>${esc(x.c.name)}${tag(x)}</div>${x.v !== undefined ? `<span class="pg">${gl(x.v)}</span>` : ''}</li>`).join('')}</ul>` : `<p class="pnote">Nothing for semester ${sem} yet.</p>`}
        ${!d.sched ? `<p class="fine">${me ? 'You’re' : who + ' is'} sharing grades but not the schedule.</p>` : !d.grades ? `<p class="fine">${me ? 'You’re' : who + ' is'} sharing the schedule but not grades.</p>` : ''}`;
    pal.innerHTML = `<div class="palx"><header><span></span><button class="btn round" id="palc" aria-label="Close">${icon('x')}</button></header>
      <div class="phead">${bigBub(d.name, me ? S.pic : p.pic, d.ghost ? ' gm' : '')}<h2 id="paln">${me ? 'What your cluster sees' : esc(d.name)}</h2>
      <p>${[SCHOOLS[d.school], YEARS[d.year] && d.year + 'th grade', me ? '' : p.since && 'In your cluster since ' + ago(p.since)].filter(Boolean).map(esc).join(' · ')}</p></div>
      ${body}${me ? '' : `<button class="btn plain red pout" id="palx">Remove from cluster</button>`}</div>`;
    pal.setAttribute('aria-labelledby', 'paln');
    $('#palc', pal).onclick = closePal;
    $$('.psem button', pal).forEach((b, i) => b.onclick = () => { if (sem !== i + 1) { sem = i + 1; draw(); } });
    const out = $('#palx', pal);
    if (out) out.onclick = async () => {
      if (!out.sure) { out.sure = 1; out.textContent = `Tap again to remove ${who}. They’ll need a new invite to rejoin.`; return; }
      try { await rpc('g_unlink', {p_token:token, p_id:p.id}); } catch { return toast('Couldn’t remove them. Try again.'); }
      CL.people = CL.people.filter(x => x.id !== p.id); pal.close(); if (onCl()) drawCluster(); toast(`Removed ${d.name} from your cluster`);
    };
  };
  draw(); pal.classList.remove('small'); pal.from = from || null;
  if (!pal.open) { pal.showModal(); if (from && !calm) { // grow out of the bubble that was tapped
    const a = from.getBoundingClientRect(), b = pal.getBoundingClientRect();
    pal.animate([{transform:`translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${Math.max(.08, a.width / b.width)})`, borderRadius:'999px', opacity:.3}, {transform:'none', borderRadius:getComputedStyle(pal).borderRadius, opacity:1}], {duration:560, easing:SPRING});
  } }
}
pal.addEventListener('click', e => { if (e.target === pal) closePal(); }); // tap outside to close
pal.addEventListener('cancel', e => { if (pal.from) { e.preventDefault(); closePal(); } }); // Escape
function closePal() {
  const b = pal.from && document.contains(pal.from) ? pal.from : null; pal.from = null;
  if (!pal.open) return; if (!b || calm) return pal.close();
  const a = b.getBoundingClientRect(), r = pal.getBoundingClientRect();
  const an = pal.animate([{transform:'none', opacity:1}, {transform:`translate(${a.x + a.width / 2 - r.x - r.width / 2}px,${a.y + a.height / 2 - r.y - r.height / 2}px) scale(${Math.max(.08, a.width / r.width)})`, borderRadius:'999px', opacity:0}], {duration:420, easing:PUSH, fill:'forwards'});
  const done = () => { if (pal.open) pal.close(); an.cancel(); }; an.onfinish = done; setTimeout(done, 600);
  b.animate({scale:['1', '1.14', '1']}, {duration:560, delay:280, easing:SPRING}); // the bubble takes it back
}

// Someone opened a friend's invite link: once they're signed in and on the dashboard, ask before joining.
async function askJoin() {
  const code = sessionStorage.getItem(JOIN); if (!code || !token || askJoin.busy || pal.open) return;
  askJoin.busy = 1;
  let who;
  let wp; try { const r = await rpc('g_invite_name', {p_code:code}); who = r.name; wp = r.pic; }
  catch (e) { askJoin.busy = 0; if (e.message === 'offline') return; sessionStorage.removeItem(JOIN); toast(/bad_invite/.test(e.message) ? 'That invite link doesn’t work anymore. Ask your friend for a new one.' : 'Cluster isn’t turned on yet.'); return; }
  pal.innerHTML = `<div class="palx"><div class="phead">${bigBub(who, wp)}<h2 id="paln">Join ${esc(who)}’s cluster?</h2>
    <p>You’ll each see what the other shares. You choose what you share, and you can leave any time.</p></div>
    <div class="pask"><button class="btn main" id="jy">Join</button><button class="btn plain" id="jn2">Not now</button></div></div>`;
  pal.setAttribute('aria-labelledby', 'paln'); pal.classList.add('small'); pal.from = null; pal.showModal();
  const done = () => { sessionStorage.removeItem(JOIN); askJoin.busy = 0; pal.close(); };
  $('#jn2', pal).onclick = done;
  pal.addEventListener('close', () => { sessionStorage.removeItem(JOIN); askJoin.busy = 0; }, {once:true});
  $('#jy', pal).onclick = async () => {
    const b = $('#jy', pal); b.disabled = true; b.textContent = 'Joining…';
    try {
      const r = await rpc('g_join', {p_token:token, p_code:code}); done(); CL = null;
      toast(r.already ? `You’re already in ${who}’s cluster` : `You joined ${who}’s cluster`);
      if (onCl()) { loadCluster(); $('.csec', view)?.scrollIntoView({behavior:calm ? 'auto' : 'smooth', block:'center'}); } else go('dash');
    } catch (e) {
      const m = {own_invite:'That’s your own invite link. Send it to a friend instead.', bad_invite:'That invite link doesn’t work anymore. Ask for a new one.', cluster_full:'That cluster is full.'}[e.message];
      if (m) { done(); toast(m); } else { b.disabled = false; b.textContent = 'Join'; toast('Can’t reach the server. Try again.'); }
    }
  };
}

// ---------- Start ----------
function load(s) {
  S = {...FRESH(), sem:S.sem, ...s}; if (!s.mode && s.sched?.length) S.mode = 'work'; S.mode ||= 'grade'; if (S.view === 'mode') S.view = 'year'; S.sem = +S.sem || 1; S.sched = (S.sched || []).filter(o => BY_ID[o.c]).flatMap(o => o.s ? [o] : [{...o, s:1}, {...o, s:2}]); // older saves had yearlong rows
  if (new Set(Object.keys(TINT).map(hue)).size < 5) S.tint = {}; // older saves could repeat a color
}
async function start(hot) {
  let s = hot?.S; try { s ||= JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (s) load(s);
  if (ONLINE && token) try { const r = await rpc('g_load', {p_token:token}); if (r.data && Object.keys(r.data).length) load(r.data); else if (!S.name) S.name = r.name; }
    catch (e) { if (e.message === 'signed_out') { token = null; localStorage.removeItem(TOK); } else setTimeout(() => toast('Offline. Your changes will save online when you’re back.'), 900); }
  if (ONLINE && !token) return go('account');
  if (token) shareSoon();
  go(VIEWS[S.view] && S.view !== 'account' ? S.view : 'name');
}
const H = window.claude?.hot;
H?.snapshot?.(() => ({S}));
if (H?.ready) H.ready(start); else start(H?.data);
}

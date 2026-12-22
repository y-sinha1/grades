{
// Admin panel: every request sends the admin password, and the database checks it (see supabase/setup.sql).
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CFG = window.GRADES_CONFIG || {}, root = $('#admin'), who = $('#who'), tip = $('#tip');
const SCHOOLS = {NNHS:'Naperville North', NCHS:'Naperville Central'}, YEARS = {9:'Freshman', 10:'Sophomore', 11:'Junior', 12:'Senior'};
const MODES = {grade:'Grades only', work:'Assignments'};
const ERR = {bad_admin:'That password isn’t right.', locked:'Too many wrong tries. Wait 15 minutes.', admin_not_set:'Set the admin password in supabase/setup.sql first, then run it again.', short_pass:'Use at least 6 characters.'};
let pass = sessionStorage.getItem('grades.admin') || '', users = [], q = '';

async function rpc(fn, args) {
  const h = {apikey:CFG.key, 'Content-Type':'application/json'}; if (CFG.key.startsWith('eyJ')) h.Authorization = 'Bearer ' + CFG.key;
  let r; try { r = await fetch(CFG.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, {method:'POST', headers:h, body:JSON.stringify({p_pass:pass, ...args})}); } catch { throw new Error('offline'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message || 'offline');
  return j;
}
const msg = e => ERR[e.message] || 'Can’t reach the database. Check config.js and your connection.';
const day = 864e5, now = () => Date.now();
const ago = t => { const d = (now() - new Date(t)) / 1000; if (d < 60) return 'just now'; const f = new Intl.RelativeTimeFormat('en', {numeric:'auto'});
  for (const [u, s] of [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) if (d >= s) return f.format(-Math.floor(d / s), u); };
const date = t => new Date(t).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
const course = id => BY_ID[id]?.name || id;
const classes = u => [...new Set((u.sched || []).map(o => o.c).filter(c => BY_ID[c] && !BY_ID[c].open))];

function lock(e = '') {
  root.innerHTML = `<div class="lock"><form id="in"><h1>Admin</h1><p>Enter the admin password.</p>
    <input id="pw" type="password" autocomplete="current-password" aria-label="Admin password" placeholder="Admin password">
    <p class="err" role="alert">${esc(e)}</p><button class="btn main">Open</button></form></div>`;
  const f = $('#in'), pw = $('#pw'); pw.focus();
  if (!CFG.url || !CFG.key) { $('.err').textContent = 'No database yet: add your Supabase URL and key to config.js.'; f.querySelector('button').disabled = true; return; }
  f.onsubmit = async e => { e.preventDefault(); pass = pw.value; const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Opening…';
    try { users = await rpc('g_admin_users'); sessionStorage.setItem('grades.admin', pass); panel(); } catch (x) { pass = ''; lock(msg(x)); } };
}

async function refresh() { try { users = await rpc('g_admin_users'); panel(); } catch (x) { if (/bad_admin|locked/.test(x.message)) { sessionStorage.removeItem('grades.admin'); lock(msg(x)); } else alert(msg(x)); } }

function bars(rows, total) { // a short ranked list as horizontal bars
  if (!rows.length) return '<p class="none2">Nothing yet</p>';
  const max = Math.max(...rows.map(r => r[1]));
  return rows.map(([k, n]) => `<div class="hb"><span title="${esc(k)}">${esc(k)}</span><div style="width:${n / max * 100}%" aria-hidden="true"></div><em aria-label="${n} of ${total}">${n}</em></div>`).join('');
}
const tally = list => Object.entries(list.reduce((a, k) => (a[k] = (a[k] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1]);

function panel() {
  const N = users.length, wk = now() - 7 * day;
  const fresh = users.filter(u => new Date(u.created) > wk).length, active = users.filter(u => new Date(u.seen) > wk).length;
  const work = users.filter(u => u.mode === 'work').length, picked = users.filter(u => u.mode).length;
  const days = [...Array(30)].map((_, i) => { const d = new Date(now() - (29 - i) * day); d.setHours(0, 0, 0, 0); return d; });
  const per = days.map(d => users.filter(u => { const c = new Date(u.created); return c >= d && c < new Date(+d + day); }).length), top = Math.max(1, ...per);
  root.innerHTML = `<div class="top"><div><h1>Admin</h1><p>${N} ${N === 1 ? 'account' : 'accounts'}</p></div><div class="acts"><button class="btn" id="re">Refresh</button><button class="btn" id="out">Lock</button></div></div>
    <div class="tiles">
      <div class="tile"><span>Accounts</span><b>${N}</b></div>
      <div class="tile"><span>New this week</span><b>${fresh}</b></div>
      <div class="tile"><span>Active this week</span><b>${active}</b></div>
      <div class="tile"><span>Track assignments</span><b>${picked ? Math.round(work / picked * 100) + '%' : '–'}</b></div></div>
    <div class="box"><h2>Sign-ups, last 30 days</h2>
      <div class="spark" role="img" aria-label="Sign-ups per day for the last 30 days, ${per.reduce((a, b) => a + b, 0)} in all">${per.map((n, i) => `<i class="${n ? '' : 'z'}" style="height:${n / top * 100}%" data-t="${days[i].toLocaleDateString('en-US', {month:'short', day:'numeric'})}: ${n} sign-up${n === 1 ? '' : 's'}"></i>`).join('')}</div>
      <div class="axis"><span>${days[0].toLocaleDateString('en-US', {month:'short', day:'numeric'})}</span><span>Most in a day: ${Math.max(...per)}</span><span>Today</span></div></div>
    <div class="grid2">
      <div class="box"><h2>School</h2>${bars(tally(users.map(u => SCHOOLS[u.school] || 'Not picked yet')), N)}</div>
      <div class="box"><h2>Grade</h2>${bars(tally(users.map(u => YEARS[u.year] || 'Not picked yet')), N)}</div>
      <div class="box"><h2>Most picked classes</h2>${bars(tally(users.flatMap(classes).map(course)).slice(0, 8), N)}</div></div>
    <div class="box users"><h2>Users</h2><div class="bar2 adm"><input id="q" type="search" placeholder="Search names" aria-label="Search names" value="${esc(q)}"></div>
      <table><thead><tr><th>Name</th><th class="hide-s">School</th><th class="hide-s">Grade</th><th class="n">Classes</th><th class="n hide-s">Assignments</th><th class="hide-s">Joined</th><th>Last active</th></tr></thead><tbody id="rows"></tbody></table></div>`;
  $('#re').onclick = refresh;
  $('#out').onclick = () => { pass = ''; sessionStorage.removeItem('grades.admin'); lock(); };
  const qi = $('#q'); qi.oninput = () => { q = qi.value; rows(); };
  $('#rows').onclick = e => { const b = e.target.closest('[data-id]'); if (b) detail(users.find(u => u.id === b.dataset.id)); };
  const sp = $('.spark');
  sp.onmousemove = e => { const t = e.target.dataset.t; tip.classList.toggle('on', !!t); if (t) { tip.textContent = t; tip.style.left = Math.min(e.clientX + 12, innerWidth - 160) + 'px'; tip.style.top = e.clientY - 36 + 'px'; } };
  sp.onmouseleave = () => tip.classList.remove('on');
  rows();
}

function rows() {
  const list = users.filter(u => u.name.toLowerCase().includes(q.trim().toLowerCase()));
  $('#rows').innerHTML = list.length ? list.map(u => { const c = (s, cl = '') => `<td class="${cl}"><button data-id="${u.id}" tabindex="${cl.includes('nm1') ? 0 : -1}">${s}</button></td>`;
    return `<tr>${c(esc(u.name), 'nm1')}${c(u.school || '–', 'hide-s')}${c(YEARS[u.year] || '–', 'hide-s')}${c(classes(u).length, 'n')}${c(u.assignments, 'n hide-s')}${c(date(u.created), 'hide-s')}${c(ago(u.seen))}</tr>`; }).join('')
    : `<tr><td colspan="7" class="empty2">${users.length ? 'No names match.' : 'No accounts yet. They’ll show up here as people sign up.'}</td></tr>`;
}

function detail(u) {
  const color = id => { const d = BY_ID[id]?.dept, h = (u.tint || {})[d] || TINT[d] || 'gray'; return (COLORS[h] || COLORS.gray)[matchMedia('(prefers-color-scheme:dark)').matches ? 1 : 0]; };
  const sem = s => { const l = (u.sched || []).filter(o => o.s === s && BY_ID[o.c]).sort((a, b) => a.p - b.p);
    return `<div class="sem"><h3>Semester ${s}</h3>${l.length ? `<ol>${l.map(o => `<li><b>${o.p}</b><i class="dot" style="background:${color(o.c)}"></i>${esc(course(o.c))}</li>`).join('')}</ol>` : '<p class="none2">No classes</p>'}</div>`; };
  $('#whobody').innerHTML = `<div class="wh"><div><h2 id="who-title" class="big">${esc(u.name)}</h2><p>Joined ${date(u.created)} · active ${ago(u.seen)}</p></div><button class="btn round" id="x" aria-label="Close">✕</button></div>
    <div class="facts"><div><span>School</span>${esc(SCHOOLS[u.school] || '–')}</div><div><span>Grade</span>${YEARS[u.year] || '–'}</div>
      <div><span>Tracking</span>${MODES[u.mode] || 'Not picked yet'}</div><div><span>Assignments entered</span>${u.assignments}</div>
      <div><span>Classes</span>${classes(u).length}</div><div><span>Classes with grading set up</span>${u.setup}</div></div>
    ${sem(1)}${sem(2)}
    <div class="act adm"><b>Reset password</b><div class="row2"><input id="np" type="text" autocomplete="off" placeholder="New password (6 or more characters)" aria-label="New password"><button class="btn main" id="setpw">Set</button></div><p class="ok" id="okm" role="status"></p>
      <button class="btn red" id="del">Delete account</button></div>`;
  who.showModal();
  $('#x').onclick = () => who.close();
  $('#setpw').onclick = async () => { const v = $('#np').value, m = $('#okm'); m.className = 'ok'; try { await rpc('g_admin_reset', {p_id:u.id, p_new:v}); m.textContent = `Done. Give ${u.name} the new password; they’re signed out everywhere.`; $('#np').value = ''; } catch (x) { m.className = 'err'; m.textContent = msg(x); } };
  $('#del').onclick = async e => { const b = e.currentTarget; if (!b.sure) { b.sure = 1; b.textContent = `Tap again to delete ${u.name} and all their data`; return; }
    try { await rpc('g_admin_delete', {p_id:u.id}); who.close(); users = users.filter(x => x.id !== u.id); panel(); } catch (x) { b.textContent = msg(x); } };
}
who.onclick = e => { if (e.target === who) who.close(); };

if (pass && CFG.url) refresh(); else lock();
}

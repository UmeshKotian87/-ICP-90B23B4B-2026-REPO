const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];
let token = localStorage.getItem('token'), user = JSON.parse(localStorage.getItem('user') || 'null');

async function api(path, o = {}) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  if (o.json) { headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(o.json); }
  const r = await fetch('/api' + path, { ...o, headers });
  if (o.blob && r.ok) return r.blob();
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}
const view = h => $('#app').innerHTML = h;
const setAuth = d => { token = d.token; user = d.user; localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); };
const logout = () => { token = user = null; localStorage.clear(); location.hash = '#/'; route(); };
const msg = (id, t, ok) => { const e = $(id); if (e) { e.textContent = t; e.className = ok ? 'ok' : 'err'; } };

function nav() {
  $('#nav').innerHTML = user
    ? `<a href="#/">Jobs</a><a href="#/dashboard">Dashboard (${esc(user.role)})</a><button id="out">Logout</button>`
    : `<a href="#/">Jobs</a><a href="#/login">Login</a><a href="#/register">Register</a>`;
  if (user) $('#out').onclick = logout;
}

const jobCard = j => `<div class="card"><h3><a href="#/job/${j.id}">${esc(j.title)}</a></h3>
  <div class="meta">${esc(j.company)} · ${esc(j.location)} · ${esc(j.salary)}</div>
  <p><span class="tag">${esc(j.type)}</span>${esc(j.description.slice(0, 110))}…</p></div>`;

async function home(qs) {
  const p = new URLSearchParams(qs), jobs = await api('/jobs?' + p);
  view(`<form id="search" class="row"><input name="q" placeholder="Title, company, keyword" value="${esc(p.get('q'))}">
    <input name="location" placeholder="Location" value="${esc(p.get('location'))}">
    <select name="type"><option value="">All types</option>${TYPES.map(t => `<option ${p.get('type') === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <button>Search</button></form><p class="meta">${jobs.length} job(s) found</p>${jobs.map(jobCard).join('') || '<p>No jobs match your search.</p>'}`);
}

async function jobPage(id) {
  const j = await api('/jobs/' + id);
  let action = '<p><a href="#/login">Log in as a candidate</a> to apply.</p>';
  if (user?.role === 'candidate') action = `<form id="apply" class="box"><h3>Apply now</h3>
    <textarea name="cover" rows="4" placeholder="Cover letter (optional)"></textarea>
    <label>Resume (PDF/DOC/DOCX, max 2MB)<input type="file" name="resume" accept=".pdf,.doc,.docx" required></label>
    <button class="btn">Submit application</button><p id="m"></p></form>`;
  else if (user) action = '<p class="meta">Employers cannot apply to jobs.</p>';
  view(`<div class="card"><h2>${esc(j.title)}</h2><div class="meta">${esc(j.company)} · ${esc(j.location)} · ${esc(j.salary)}</div>
    <p><span class="tag">${esc(j.type)}</span></p><p style="white-space:pre-wrap">${esc(j.description)}</p></div>${action}`);
  const f = $('#apply');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    try { await api(`/jobs/${id}/apply`, { method: 'POST', body: new FormData(f) }); msg('#m', 'Application submitted! Track it in your dashboard.', true); f.reset(); }
    catch (er) { msg('#m', er.message); }
  };
}

function authPage(reg) {
  view(`<form id="auth" class="box"><h2>${reg ? 'Create account' : 'Login'}</h2>
    ${reg ? `<input name="name" placeholder="Full name" required>
    <select name="role" id="role"><option value="candidate">I'm a job seeker</option><option value="employer">I'm an employer</option></select>
    <input name="company" id="company" placeholder="Company name" style="display:none">` : ''}
    <input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password (6+ chars)" required>
    <button class="btn">${reg ? 'Register' : 'Login'}</button><p id="m"></p>
    ${reg ? '' : '<p class="meta">Demo: employer@demo.com or candidate@demo.com / demo1234</p>'}</form>`);
  if (reg) $('#role').onchange = e => $('#company').style.display = e.target.value === 'employer' ? '' : 'none';
  $('#auth').onsubmit = async e => {
    e.preventDefault();
    try { setAuth(await api(reg ? '/register' : '/login', { method: 'POST', json: Object.fromEntries(new FormData(e.target)) })); location.hash = '#/dashboard'; route(); }
    catch (er) { msg('#m', er.message); }
  };
}

async function dashboard() {
  if (!user) return location.hash = '#/login';
  if (user.role === 'employer') {
    const jobs = await api('/my/jobs');
    view(`<form id="post" class="box"><h2>Post a job (${esc(user.company)})</h2>
      <input name="title" placeholder="Job title" required><input name="location" placeholder="Location" required>
      <select name="type">${TYPES.map(t => `<option>${t}</option>`).join('')}</select><input name="salary" placeholder="Salary (optional)">
      <textarea name="description" rows="4" placeholder="Job description" required></textarea>
      <button class="btn">Post job</button><p id="m"></p></form><h2>Your jobs & applicants</h2>
      ${jobs.map(j => `<div class="card"><h3>${esc(j.title)} <button class="btn danger sm" data-del="${j.id}">Delete</button></h3>
        <div class="meta">${j.applications.length} applicant(s)</div>
        ${j.applications.map(a => `<div class="app-row"><div><b>${esc(a.name)}</b> · ${esc(a.email)}<br><span class="meta">${esc(a.cover.slice(0, 120))}</span></div>
          <button class="btn sm" data-resume="${a.id}" data-name="${esc(a.originalName)}">Resume</button>
          <select data-status="${a.id}">${['Submitted', 'Reviewing', 'Shortlisted', 'Rejected'].map(s => `<option ${s === a.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('')}</div>`).join('') || '<p>No jobs posted yet.</p>'}`);
  } else {
    const apps = await api('/my/applications');
    view(`<h2>My applications</h2>${apps.map(a => `<div class="card"><h3>${esc(a.job.title)}</h3>
      <div class="meta">${esc(a.job.company)} · applied ${new Date(a.createdAt).toLocaleDateString()}</div>
      <p>Status: <span class="status">${esc(a.status)}</span></p></div>`).join('') || '<p>You have not applied yet. <a href="#/">Browse jobs</a></p>'}`);
  }
}

// ---- delegated events ----
document.addEventListener('submit', async e => {
  if (e.target.id === 'search') { e.preventDefault(); location.hash = '#/?' + new URLSearchParams(new FormData(e.target)); }
  if (e.target.id === 'post') {
    e.preventDefault();
    try { await api('/jobs', { method: 'POST', json: Object.fromEntries(new FormData(e.target)) }); dashboard(); } catch (er) { msg('#m', er.message); }
  }
});
document.addEventListener('click', async e => {
  const d = e.target.dataset;
  try {
    if (d.del && confirm('Delete this job and its applications?')) { await api('/jobs/' + d.del, { method: 'DELETE' }); dashboard(); }
    if (d.resume) { // authenticated download
      const url = URL.createObjectURL(await api(`/applications/${d.resume}/resume`, { blob: true }));
      Object.assign(document.createElement('a'), { href: url, download: d.name }).click();
    }
  } catch (er) { alert(er.message); }
});
document.addEventListener('change', async e => {
  if (e.target.dataset.status) try { await api('/applications/' + e.target.dataset.status, { method: 'PATCH', json: { status: e.target.value } }); } catch (er) { alert(er.message); }
});

async function route() {
  nav();
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  try {
    if (path.startsWith('/job/')) await jobPage(path.split('/')[2]);
    else if (path === '/login') authPage(false);
    else if (path === '/register') authPage(true);
    else if (path === '/dashboard') await dashboard();
    else await home(qs);
  } catch (er) { view(`<p class="err">${esc(er.message)}</p>`); }
}
addEventListener('hashchange', route); route();

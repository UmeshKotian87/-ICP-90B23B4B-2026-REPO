const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let token = localStorage.getItem('token'), me = JSON.parse(localStorage.getItem('me') || 'null'), mode = 'ranked';

async function api(p, o = {}) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  if (o.json) { headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(o.json); }
  let r;
  try { r = await fetch('/api' + p, { ...o, headers }); }
  catch { throw new Error('Cannot reach the server. Run "npm start" and open http://localhost:3000 in your browser.'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { logout(); throw new Error('SESSION_EXPIRED'); }
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}
const view = h => $('#app').innerHTML = h;
const msg = (t, ok) => { const e = $('#m'); if (e) { e.textContent = t; e.className = ok ? 'ok' : 'err'; } };
const setAuth = d => { token = d.token; me = d.user; localStorage.setItem('token', token); localStorage.setItem('me', JSON.stringify(me)); };
const go = h => location.hash === h ? route() : (location.hash = h); // always renders exactly once
function logout() { token = me = null; localStorage.clear(); go('#/login'); }
const ago = iso => { const s = (Date.now() - new Date(iso)) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : Math.floor(s / 86400) + 'd'; };
const av = (u, c = '') => u.avatar ? `<img class="av ${c}" src="${esc(u.avatar)}" alt="">` : `<span class="av ${c}">${esc((u.name || '?')[0].toUpperCase())}</span>`;

const card = p => `<article class="card"><div class="ph">${av(p.author)}<div>
  <a href="#/u/${esc(p.author.username)}"><b>${esc(p.author.name)}</b></a> <span class="meta">@${esc(p.author.username)} · ${ago(p.createdAt)}</span>
  ${p.why ? `<div class="why">${esc(p.why)}</div>` : ''}</div>
  ${p.author.id === me.id ? `<button class="x" data-del="${p.id}" title="Delete">🗑</button>` : ''}</div>
  <p class="txt">${esc(p.text)}</p>${p.image ? `<img class="pimg" src="${esc(p.image)}" alt="">` : ''}
  <div class="acts"><button data-like="${p.id}">${p.liked ? '❤️' : '🤍'} ${p.likes}</button><button data-cm="${p.id}">💬 ${p.comments}</button></div>
  <div class="cmts" id="c-${p.id}" hidden></div></article>`;
const people = list => list.map(u => `<div class="person">${av(u, 'sm')}<a href="#/u/${esc(u.username)}">${esc(u.name)}</a>
  <button data-follow="${esc(u.username)}">${u.isFollowing ? 'Following' : 'Follow'}</button></div>`).join('') || '<p class="meta">No users.</p>';
const statsRow = u => `<div class="stats"><div><b>${u.posts}</b>Posts</div><div><b>${u.followers}</b>Followers</div><div><b>${u.following}</b>Following</div>${u.likesReceived !== undefined ? `<div><b>${u.likesReceived}</b>Likes</div>` : ''}</div>`;

function nav() {
  $('#nav').innerHTML = me ? `<a href="#/">Home</a><a href="#/u/${esc(me.username)}">Profile</a><button id="out">Logout</button>` : `<a href="#/login">Login</a><a href="#/register">Register</a>`;
  if (me) $('#out').onclick = logout;
}

async function feed() {
  const [posts, info, sug] = await Promise.all([api('/feed?mode=' + mode), api('/me'), api('/suggestions')]);
  me = { ...me, ...info };
  view(`<div class="layout"><div>
    <form id="compose" class="card"><textarea name="text" rows="3" maxlength="500" placeholder="What's on your mind?"></textarea>
      <div class="crow"><input type="file" name="image" accept="image/*"><button>Post</button></div><p id="m" class="err"></p></form>
    <div class="tabs">${[['ranked', 'For you'], ['following', 'Following'], ['latest', 'Latest']].map(([k, l]) => `<button data-mode="${k}" class="${mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${posts.map(card).join('') || '<p class="meta">Nothing here yet. Follow people or write a post!</p>'}</div>
    <aside><div class="card center">${av(info, 'lg')}<h3 style="margin:.2rem">${esc(info.name)}</h3><div class="meta">@${esc(info.username)}</div>${statsRow(info)}</div>
      <div class="card"><h4>Find people</h4><input id="find" placeholder="Search users…"><div id="found"></div><h4>Who to follow</h4>${people(sug)}</div></aside></div>`);
}

async function profile(un) {
  const { user: u, posts } = await api('/users/' + un);
  view(`<div class="card center">${av(u, 'lg')}<h2 style="margin:.2rem">${esc(u.name)}</h2><div class="meta">@${esc(u.username)}</div>
    <p>${esc(u.bio || 'No bio yet.')}</p>${statsRow(u)}
    ${u.isMe ? '<a class="btn" href="#/settings">Edit profile</a>' : `<button class="btn" data-follow="${esc(u.username)}">${u.isFollowing ? 'Unfollow' : 'Follow'}</button>`}</div>
    ${posts.map(card).join('') || '<p class="meta">No posts yet.</p>'}`);
}

function settings() {
  view(`<form id="settings" class="card box"><h2>Edit profile</h2>${av(me, 'lg')}
    <input name="name" value="${esc(me.name)}" placeholder="Name" required><textarea name="bio" rows="3" maxlength="160" placeholder="Bio (160 chars)">${esc(me.bio)}</textarea>
    <label>Profile picture<input type="file" name="avatar" accept="image/*"></label><button>Save</button><p id="m"></p></form>`);
}

function authPage(reg) {
  view(`<form id="auth" data-mode="${reg ? 'register' : 'login'}" class="card box"><h2>${reg ? 'Create account' : 'Login'}</h2>
    ${reg ? '<input name="name" placeholder="Full name" required><input name="username" placeholder="username" required><input name="email" type="email" placeholder="Email" required>'
          : '<input name="email" placeholder="Email or username" required>'}
    <input name="password" type="password" placeholder="Password (6+ chars)" required><button>${reg ? 'Register' : 'Login'}</button><p id="m" class="err"></p>
    ${reg ? '' : '<p class="meta">Demo: alice / bob / carol / dave, password demo1234</p>'}</form>`);
}

async function loadComments(id) {
  const list = await api(`/posts/${id}/comments`);
  $('#c-' + id).innerHTML = list.map(c => `<div class="cm">${av(c.author, 'sm')}<div><b>${esc(c.author.name)}</b> <span class="meta">${ago(c.createdAt)}</span><br>${esc(c.text)}</div></div>`).join('')
    + `<form class="cform" data-post="${id}"><input name="text" placeholder="Write a comment…" maxlength="300" required><button>Send</button></form>`;
  const b = document.querySelector(`[data-cm="${id}"]`); if (b) b.textContent = '💬 ' + list.length;
}

// ---- events ----
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  try {
    if (d.like) { const r = await api(`/posts/${d.like}/like`, { method: 'POST' }); b.textContent = `${r.liked ? '❤️' : '🤍'} ${r.likes}`; }
    if (d.cm) { const box = $('#c-' + d.cm); box.hidden = !box.hidden; if (!box.hidden) await loadComments(d.cm); }
    if (d.del && confirm('Delete this post?')) { await api('/posts/' + d.del, { method: 'DELETE' }); route(); }
    if (d.follow) { await api(`/users/${d.follow}/follow`, { method: 'POST' }); route(); }
    if (d.mode) { mode = d.mode; route(); }
  } catch (er) { if (er.message !== 'SESSION_EXPIRED') alert(er.message); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  try {
    if (f.id === 'auth') {
      const reg = f.dataset.mode === 'register', json = {};
      [...f.elements].forEach(el => { if (el.name) json[el.name] = el.value.trim(); });
      setAuth(await api(reg ? '/register' : '/login', { method: 'POST', json })); go('#/');
    }
    if (f.id === 'compose') { await api('/posts', { method: 'POST', body: new FormData(f) }); route(); }
    if (f.id === 'settings') { me = { ...me, ...(await api('/me', { method: 'PUT', body: new FormData(f) })) }; localStorage.setItem('me', JSON.stringify(me)); go('#/u/' + me.username); }
    if (f.classList.contains('cform')) { await api(`/posts/${f.dataset.post}/comments`, { method: 'POST', json: { text: f.elements.text.value } }); await loadComments(f.dataset.post); }
  } catch (er) { if (er.message === 'SESSION_EXPIRED') return; msg(er.message); if (f.classList.contains('cform')) alert(er.message); }
});
document.addEventListener('input', async e => {
  if (e.target.id !== 'find') return;
  const q = e.target.value.trim(); $('#found').innerHTML = q ? people(await api('/users?q=' + encodeURIComponent(q)).catch(() => [])) : '';
});

async function route() {
  nav();
  const path = location.hash.slice(1) || '/';
  if (!me) return authPage(path === '/register'); // logged-out users only see login / register
  try {
    if (path === '/register' || path === '/login') return go('#/');
    if (path.startsWith('/u/')) await profile(path.split('/')[2]);
    else if (path === '/settings') settings();
    else await feed();
  } catch (er) { if (er.message !== 'SESSION_EXPIRED') view(`<p class="err">${esc(er.message)}</p>`); }
}
addEventListener('hashchange', route); route();

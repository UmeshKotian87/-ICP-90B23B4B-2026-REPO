(() => {
  const $ = selector => document.querySelector(selector);

  // Builds an element safely: text is always added as text, never as HTML
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'class') el.className = value;
      else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else if (value === true) el.setAttribute(key, '');
      else if (value !== false && value != null) el.setAttribute(key, value);
    }
    children.flat().forEach(child => el.append(child instanceof Node ? child : document.createTextNode(String(child))));
    return el;
  }

  /* ---------- Owner key: how the server knows which links are yours ---------- */
  let memoryKey = null;
  function ownerKey() {
    try {
      let key = localStorage.getItem('snip.owner');
      if (!key) {
        const bytes = crypto.getRandomValues(new Uint8Array(24));
        key = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        localStorage.setItem('snip.owner', key);
      }
      return key;
    } catch {
      memoryKey = memoryKey || Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
      return memoryKey;
    }
  }

  // window.__api is only set by the hosted demo, which has no server behind it
  const request = window.__api || (async (method, path, body) => {
    let res;
    try {
      res = await fetch(`/api${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-Owner-Key': ownerKey() },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error('Cannot reach the server. Is it running?');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  });

  /* ---------- Small helpers ---------- */
  const fmtDate = iso => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const fmtDay = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const STATUS = { active: 'Active', expired: 'Expired', limit: 'Limit reached', disabled: 'Turned off' };

  function relative(ms) {
    const minutes = Math.max(1, Math.round(ms / 60000));
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'}`;
    return `${Math.round(hours / 24)} days`;
  }
  function expiryText(link) {
    if (!link.expiresAt) return 'Never expires';
    const left = Date.parse(link.expiresAt) - Date.now();
    return left <= 0 ? `Expired ${fmtDate(link.expiresAt)}` : `Expires in ${relative(left)}`;
  }

  async function copy(text, button) {
    try { await navigator.clipboard.writeText(text); } catch { window.prompt('Copy this link:', text); return; }
    const old = button.textContent;
    button.textContent = 'Copied!';
    setTimeout(() => { button.textContent = old; }, 1500);
  }

  // Short links are plain links on a real server. The demo has no server, so it simulates the visit.
  function openLink(url, code) {
    return h('a', { href: url, target: '_blank', rel: 'noopener', onclick: e => {
      if (window.__demo) { e.preventDefault(); window.__demo.visit(code).then(loadLinks); }
    } }, url);
  }

  /* ---------- Create form ---------- */
  const form = $('#create-form');
  $('#alias-prefix').textContent = `${location.host}/`;

  $('#expires').addEventListener('change', e => { $('#custom-date-wrap').hidden = e.target.value !== 'custom'; });

  let aliasTimer;
  $('#alias').addEventListener('input', e => {
    const status = $('#alias-status');
    const alias = e.target.value.trim();
    clearTimeout(aliasTimer);
    status.className = 'hint';
    if (!alias) { status.textContent = ''; return; }
    status.textContent = 'Checking...';
    aliasTimer = setTimeout(async () => {
      try {
        const res = await request('GET', `/check/${encodeURIComponent(alias)}`);
        if ($('#alias').value.trim() !== alias) return; // the text changed while waiting
        status.className = `hint ${res.available ? 'ok' : 'bad'}`;
        status.textContent = res.available ? 'Available' : res.reason;
      } catch { status.textContent = ''; }
    }, 400);
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const error = $('#form-error');
    error.textContent = '';
    const body = { url: $('#url').value.trim() };
    const alias = $('#alias').value.trim();
    if (alias) body.alias = alias;
    if ($('#expires').value === 'custom') {
      const picked = $('#custom-date').value;
      if (!picked) { error.textContent = 'Pick an expiry date and time, or choose another option.'; return; }
      body.expiresAt = new Date(picked).toISOString();
    } else {
      body.expiresIn = $('#expires').value;
    }
    const limit = $('#max-clicks').value.trim();
    if (limit) body.maxClicks = Number(limit);

    const button = $('#create-btn');
    button.disabled = true;
    try {
      showResult(await request('POST', '/links', body));
      form.reset();
      $('#custom-date-wrap').hidden = true;
      $('#alias-status').textContent = '';
      state.page = 1;
      state.search = '';
      $('#search').value = '';
      loadLinks();
    } catch (err) {
      error.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  });

  function showResult(link) {
    const box = $('#result');
    const copyBtn = h('button', { class: 'btn small', type: 'button', onclick: () => copy(link.shortUrl, copyBtn) }, 'Copy link');
    box.replaceChildren(
      h('span', { class: 'muted' }, 'Your short link'),
      h('div', { class: 'short' }, openLink(link.shortUrl, link.code)),
      h('div', { class: 'muted' }, `${expiryText(link)}${link.maxClicks ? `, up to ${link.maxClicks} clicks` : ''}`),
      h('div', { class: 'actions' }, copyBtn, h('button', { class: 'btn small ghost', type: 'button', onclick: () => openStats(link.code) }, 'View analytics'))
    );
    box.hidden = false;
  }

  /* ---------- My links ---------- */
  const state = { page: 1, search: '' };

  async function loadLinks() {
    const list = $('#links');
    try {
      const data = await request('GET', `/links?page=${state.page}&q=${encodeURIComponent(state.search)}`);
      if (data.links.length === 0) {
        list.replaceChildren(h('p', { class: 'empty' }, state.search ? 'No links match your search.' : 'No links yet. Create your first one above.'));
      } else {
        list.replaceChildren(...data.links.map((link, i) => linkCard(link, i)));
      }
      renderPager(data);
    } catch (err) {
      list.replaceChildren(h('p', { class: 'empty error' }, err.message));
    }
  }

  function linkCard(link, index) {
    const copyBtn = h('button', { class: 'btn small ghost', onclick: () => copy(link.shortUrl, copyBtn) }, 'Copy');
    const toggleBtn = h('button', { class: 'btn small ghost', onclick: async () => {
      await request('PATCH', `/links/${link.code}`, { isActive: !link.isActive });
      loadLinks();
    } }, link.isActive ? 'Turn off' : 'Turn on');
    const deleteBtn = h('button', { class: 'btn small danger', onclick: async () => {
      if (!confirm(`Delete ${link.shortUrl}? Its analytics will be deleted too.`)) return;
      await request('DELETE', `/links/${link.code}`);
      loadLinks();
    } }, 'Delete');

    const actions = [copyBtn, h('button', { class: 'btn small', onclick: () => openStats(link.code) }, 'Analytics'), toggleBtn, deleteBtn];
    if (window.__demo) actions.unshift(h('button', { class: 'btn small ghost', onclick: () => window.__demo.visit(link.code).then(loadLinks) }, 'Simulate a visit'));

    return h('article', { class: 'link-card', style: `animation-delay:${index * 40}ms` },
      h('div', { class: 'link-top' }, openLink(link.shortUrl, link.code), h('span', { class: `badge ${link.status}` }, STATUS[link.status])),
      h('div', { class: 'orig', title: link.originalUrl }, link.originalUrl),
      h('div', { class: 'meta' },
        h('span', {}, h('strong', {}, link.clickCount), link.maxClicks ? ` / ${link.maxClicks} clicks` : ' clicks'),
        h('span', {}, expiryText(link)),
        h('span', {}, `Created ${fmtDate(link.createdAt)}`)),
      h('div', { class: 'card-actions' }, ...actions));
  }

  function renderPager({ page, pages }) {
    const pager = $('#pager');
    if (pages <= 1) { pager.replaceChildren(); return; }
    pager.replaceChildren(
      h('button', { class: 'btn small ghost', disabled: page <= 1, onclick: () => { state.page -= 1; loadLinks(); } }, 'Previous'),
      h('span', {}, `Page ${page} of ${pages}`),
      h('button', { class: 'btn small ghost', disabled: page >= pages, onclick: () => { state.page += 1; loadLinks(); } }, 'Next'));
  }

  let searchTimer;
  $('#search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.search = e.target.value.trim(); state.page = 1; loadLinks(); }, 300);
  });

  /* ---------- Analytics dialog ---------- */
  const dialog = $('#stats-dialog');
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); }); // click the dark area to close

  async function openStats(code) {
    const body = $('#stats-body');
    body.replaceChildren(h('p', { class: 'empty', style: 'padding:3rem' }, 'Loading analytics...'));
    if (!dialog.open) dialog.showModal();
    try {
      body.replaceChildren(renderStats(await request('GET', `/links/${code}/stats`), code));
    } catch (err) {
      body.replaceChildren(h('p', { class: 'empty error' }, err.message), h('button', { class: 'btn small ghost', onclick: () => dialog.close() }, 'Close'));
    }
  }

  function breakdown(title, rows) {
    const max = Math.max(1, ...rows.map(r => r.clicks));
    return h('div', {}, h('h3', {}, title),
      rows.length ? rows.map(r => h('div', { class: 'stat-row' },
        h('div', {}, h('span', {}, r.name), h('span', { class: 'muted' }, r.clicks)),
        h('div', { class: 'meter' }, h('span', { style: `width:${(r.clicks / max) * 100}%` }))))
        : h('p', { class: 'muted' }, 'No data yet'));
  }

  function renderStats(data, code) {
    const { link, totals, byDay } = data;
    const max = Math.max(1, ...byDay.map(d => d.clicks));
    const last30 = byDay.reduce((sum, d) => sum + d.clicks, 0);

    return h('div', { class: 'stats' },
      h('div', { class: 'stats-head' },
        h('div', {}, h('h2', {}, 'Analytics'), h('p', {}, `${link.shortUrl} → ${link.originalUrl}`)),
        h('div', { class: 'card-actions' },
          h('button', { class: 'btn small ghost', onclick: () => openStats(code) }, 'Refresh'),
          h('button', { class: 'btn small', onclick: () => dialog.close() }, 'Close'))),
      h('div', { class: 'tiles' },
        h('div', { class: 'tile' }, h('strong', {}, totals.clicks), h('span', {}, 'Total clicks')),
        h('div', { class: 'tile' }, h('strong', {}, totals.uniqueVisitors), h('span', {}, 'Unique visitors')),
        h('div', { class: 'tile' }, h('strong', {}, last30), h('span', {}, 'Clicks, last 30 days')),
        h('div', { class: 'tile' }, h('strong', { style: 'font-size:1.05rem' }, STATUS[link.status]), h('span', {}, expiryText(link)))),
      totals.clicks === 0
        ? h('p', { class: 'empty' }, 'No clicks yet. Share your short link to start collecting data.')
        : h('div', {},
            h('h3', {}, 'Clicks per day (last 30 days)'),
            h('div', { class: 'bars', role: 'img', 'aria-label': `Clicks per day over the last 30 days, ${last30} in total` },
              byDay.map((d, i) => h('div', { class: `bar ${d.clicks ? '' : 'zero'}`, title: `${fmtDay(d.date)}: ${d.clicks} click${d.clicks === 1 ? '' : 's'}`,
                style: `height:${d.clicks ? Math.max(4, (d.clicks / max) * 100) : 2}%;animation-delay:${i * 15}ms` }))),
            h('div', { class: 'axis' }, h('span', {}, fmtDay(byDay[0].date)), h('span', {}, fmtDay(byDay[29].date)))),
      totals.clicks > 0 && h('div', { class: 'breakdowns' },
        breakdown('Top referrers', data.referrers), breakdown('Browsers', data.browsers),
        breakdown('Operating systems', data.os), breakdown('Devices', data.devices)),
      totals.clicks > 0 && h('div', {}, h('h3', {}, 'Recent visits'),
        h('ul', { class: 'recent' }, data.recent.map(r => h('li', {},
          h('span', {}, `${r.referrer || 'Direct'} · ${r.browser} on ${r.os} (${r.device})`),
          h('span', {}, fmtDate(r.clickedAt)))))));
  }

  loadLinks();
})();

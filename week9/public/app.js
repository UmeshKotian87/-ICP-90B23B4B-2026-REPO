const { useState, useEffect, useRef } = React;
const html = htm.bind(React.createElement);
const CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Other'];
const COLORS = ['#4f46e5', '#06b6d4', '#f59e0b', '#ef4444', '#22c55e', '#a855f7', '#94a3b8'];
const CUR = '₹'; // change to '$' etc. if you like
const fmt = n => CUR + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const today = () => new Date().toISOString().slice(0, 10);

async function api(p, o = {}) {
  const r = await fetch('/api' + p, { headers: { 'Content-Type': 'application/json' }, ...o, body: o.body && JSON.stringify(o.body) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}

function Cv({ type, data, options }) { // thin Chart.js wrapper
  const ref = useRef(), key = JSON.stringify([type, data]);
  useEffect(() => {
    const c = new Chart(ref.current, { type, data, options: { ...options, maintainAspectRatio: false } });
    return () => c.destroy();
  }, [key]);
  return html`<div className="chart"><canvas ref=${ref}></canvas></div>`;
}

function Dashboard({ month, v, bump }) {
  const [s, setS] = useState(null), [bud, setBud] = useState('');
  useEffect(() => { api('/analytics/summary?month=' + month).then(d => { setS(d); setBud(d.budget || ''); }); }, [month, v]);
  if (!s) return html`<p>Loading…</p>`;
  const over = s.budget > 0 && s.total > s.budget, pct = s.budget ? Math.min(100, s.total / s.budget * 100) : 0;
  return html`<div>
    <div className="kpis">
      <div className="kpi"><span>Total spent</span><b>${fmt(s.total)}</b></div>
      <div className="kpi"><span>Transactions</span><b>${s.count}</b></div>
      <div className="kpi"><span>Average per expense</span><b>${fmt(s.average)}</b></div>
      <div className="kpi"><span>Top category</span><b>${s.topCategory}</b></div>
    </div>
    <div className="panel"><h3>Monthly budget</h3>
      <div className="bar"><div className=${over ? 'fill over' : 'fill'} style=${{ width: pct + '%' }}></div></div>
      <p>${s.budget ? `${fmt(s.total)} of ${fmt(s.budget)} — ${over ? 'over by ' + fmt(s.total - s.budget) : fmt(s.budget - s.total) + ' left'}` : 'No budget set'}</p>
      <div className="row"><input type="number" min="0" placeholder="Monthly budget" value=${bud} onChange=${e => setBud(e.target.value)} />
        <button onClick=${async () => { await api('/budget', { method: 'PUT', body: { monthly: +bud } }); bump(); }}>Save budget</button></div>
    </div>
    <div className="two">
      <div className="panel"><h3>Spending by category</h3>${s.byCategory.length
        ? html`<${Cv} type="doughnut" data=${{ labels: s.byCategory.map(c => c.category), datasets: [{ data: s.byCategory.map(c => c.total), backgroundColor: COLORS }] }} />`
        : html`<p>No expenses this month.</p>`}</div>
      <div className="panel"><h3>Daily spending</h3><${Cv} type="line" options=${{ plugins: { legend: { display: false } } }}
        data=${{ labels: s.daily.map(d => d.day), datasets: [{ label: 'Spent', data: s.daily.map(d => d.total), borderColor: '#4f46e5', backgroundColor: '#4f46e533', fill: true, tension: .3 }] }} /></div>
    </div>
    <div className="panel"><h3>Category breakdown</h3><table><thead><tr><th>Category</th><th>Amount</th><th>Share</th></tr></thead>
      <tbody>${s.byCategory.map(c => html`<tr key=${c.category}><td>${c.category}</td><td>${fmt(c.total)}</td><td>${c.percent}%</td></tr>`)}</tbody></table></div>
  </div>`;
}

const blank = () => ({ title: '', amount: '', category: CATS[0], date: today() });
function Expenses({ month, v, bump }) {
  const [list, setList] = useState([]), [f, setF] = useState(blank()), [edit, setEdit] = useState(null);
  const [cat, setCat] = useState(''), [q, setQ] = useState(''), [err, setErr] = useState('');
  useEffect(() => { api(`/expenses?month=${month}&category=${cat}&q=${encodeURIComponent(q)}`).then(setList); }, [month, cat, q, v]);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setErr('');
    try { await api(edit ? '/expenses/' + edit : '/expenses', { method: edit ? 'PUT' : 'POST', body: { ...f, amount: +f.amount } }); setF(blank()); setEdit(null); bump(); }
    catch (x) { setErr(x.message); }
  };
  return html`<div>
    <form className="panel" onSubmit=${submit}><h3>${edit ? 'Edit expense' : 'Add expense'}</h3>
      <div className="row"><input placeholder="Title" value=${f.title} onChange=${set('title')} required />
        <input type="number" step="0.01" min="0.01" placeholder="Amount" value=${f.amount} onChange=${set('amount')} required />
        <select value=${f.category} onChange=${set('category')}>${CATS.map(c => html`<option key=${c}>${c}</option>`)}</select>
        <input type="date" value=${f.date} onChange=${set('date')} required />
        <button>${edit ? 'Update' : 'Add'}</button>
        ${edit && html`<button type="button" className="gray" onClick=${() => { setEdit(null); setF(blank()); }}>Cancel</button>`}</div>
      <span className="err">${err}</span></form>
    <div className="panel" style=${{ marginTop: '1rem' }}>
      <div className="row"><input placeholder="Search title…" value=${q} onChange=${e => setQ(e.target.value)} />
        <select value=${cat} onChange=${e => setCat(e.target.value)}><option value="">All categories</option>${CATS.map(c => html`<option key=${c}>${c}</option>`)}</select>
        <a className="btn" href=${'/api/export?month=' + month}>Download CSV</a></div>
      <table><thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>
        ${list.map(x => html`<tr key=${x.id}><td>${x.date}</td><td>${x.title}</td><td>${x.category}</td><td>${fmt(x.amount)}</td>
          <td><button className="sm" onClick=${() => { setEdit(x.id); setF({ title: x.title, amount: x.amount, category: x.category, date: x.date }); window.scrollTo(0, 0); }}>Edit</button>
          ${' '}<button className="sm red" onClick=${async () => { if (confirm('Delete this expense?')) { await api('/expenses/' + x.id, { method: 'DELETE' }); bump(); } }}>Delete</button></td></tr>`)}
      </tbody></table>${list.length === 0 && html`<p>No expenses found.</p>`}</div>
  </div>`;
}

function Reports({ v }) {
  const [year, setYear] = useState(String(new Date().getFullYear())), [rows, setRows] = useState([]);
  useEffect(() => { api('/analytics/monthly?year=' + year).then(setRows); }, [year, v]);
  const yearTotal = rows.reduce((s, r) => s + r.total, 0), names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return html`<div className="panel"><div className="row"><h3 style=${{ margin: 0, flex: 2 }}>Monthly report</h3>
      <input type="number" value=${year} onChange=${e => setYear(e.target.value)} /></div>
    <${Cv} type="bar" options=${{ plugins: { legend: { display: false } } }} data=${{ labels: names, datasets: [{ label: 'Spent', data: rows.map(r => r.total), backgroundColor: '#4f46e5' }] }} />
    <p><b>Year total: ${fmt(yearTotal)}</b></p>
    <table><thead><tr><th>Month</th><th>Total</th><th>Transactions</th><th>Top category</th></tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${r.month}><td>${names[i]}</td><td>${fmt(r.total)}</td><td>${r.count}</td><td>${r.topCategory}</td></tr>`)}</tbody></table></div>`;
}

function App() {
  const [tab, setTab] = useState('dashboard'), [month, setMonth] = useState(new Date().toISOString().slice(0, 7)), [v, setV] = useState(0);
  const bump = () => setV(x => x + 1), P = { month, v, bump };
  return html`<div className="wrap"><div className="top"><h1>💰 Expense Tracker</h1>
      <input type="month" value=${month} onChange=${e => e.target.value && setMonth(e.target.value)} /></div>
    <div className="tabs row">${[['dashboard', 'Dashboard'], ['expenses', 'Expenses'], ['reports', 'Reports']].map(([k, l]) =>
      html`<button key=${k} className=${tab === k ? 'on' : ''} onClick=${() => setTab(k)}>${l}</button>`)}</div>
    ${tab === 'dashboard' ? html`<${Dashboard} ...${P} />` : tab === 'expenses' ? html`<${Expenses} ...${P} />` : html`<${Reports} v=${v} />`}</div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);

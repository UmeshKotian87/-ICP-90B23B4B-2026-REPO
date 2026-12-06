const express = require('express'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, DB = path.join(__dirname, 'data', 'db.json');
const CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Other'];
fs.mkdirSync(path.dirname(DB), { recursive: true });

// ---- JSON file storage (swap for MongoDB/PostgreSQL later) ----
let db = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB)) : null;
const save = () => fs.writeFileSync(DB, JSON.stringify(db, null, 2));
if (!db) { // seed 6 months of demo data
  db = { budget: 30000, expenses: [] };
  let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const items = { Food: ['Groceries', 'Restaurant', 'Coffee'], Transport: ['Fuel', 'Bus pass', 'Cab'], Shopping: ['Clothes', 'Gadget'], Bills: ['Electricity', 'Internet', 'Phone'], Health: ['Pharmacy', 'Checkup'], Entertainment: ['Movie', 'Streaming'], Other: ['Gift', 'Misc'] };
  const now = new Date();
  for (let m = 5; m >= 0; m--) {
    const d0 = new Date(now.getFullYear(), now.getMonth() - m, 1), last = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    for (let i = 0; i < 14; i++) {
      const cat = CATS[Math.floor(rnd() * CATS.length)], day = 1 + Math.floor(rnd() * last);
      if (m === 0 && day > now.getDate()) continue;
      db.expenses.push({ id: crypto.randomUUID(), title: items[cat][Math.floor(rnd() * items[cat].length)], category: cat, amount: Math.round((100 + rnd() * 3000) * 100) / 100,
        date: `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` });
    }
  }
  save();
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
const V = { 'react.js': 'react/umd/react.production.min.js', 'react-dom.js': 'react-dom/umd/react-dom.production.min.js', 'chart.js': 'chart.js/dist/chart.umd.js', 'htm.js': 'htm/dist/htm.umd.js' };
app.get('/vendor/:f', (q, r) => V[q.params.f] ? r.sendFile(path.join(__dirname, 'node_modules', V[q.params.f])) : r.sendStatus(404)); // libs served locally (works offline)

const round = n => Math.round(n * 100) / 100;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const thisMonth = () => new Date().toISOString().slice(0, 7);
function clean(b) {
  const title = String(b.title || '').trim(), amount = Number(b.amount);
  if (!title) return { error: 'Title is required' };
  if (!(amount > 0) || !isFinite(amount)) return { error: 'Amount must be greater than 0' };
  if (!CATS.includes(b.category)) return { error: 'Invalid category' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || isNaN(new Date(b.date))) return { error: 'Invalid date' };
  return { value: { title, amount: round(amount), category: b.category, date: b.date } };
}

// ---- CRUD ----
app.get('/api/expenses', (req, res) => {
  const { month, category, q } = req.query;
  res.json(db.expenses.filter(e => (!month || e.date.startsWith(month)) && (!category || e.category === category) && (!q || e.title.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.date.localeCompare(a.date)));
});
app.post('/api/expenses', (req, res) => {
  const { value, error } = clean(req.body); if (error) return res.status(400).json({ error });
  const e = { id: crypto.randomUUID(), ...value }; db.expenses.push(e); save(); res.json(e);
});
app.put('/api/expenses/:id', (req, res) => {
  const e = db.expenses.find(x => x.id === req.params.id); if (!e) return res.status(404).json({ error: 'Not found' });
  const { value, error } = clean(req.body); if (error) return res.status(400).json({ error });
  Object.assign(e, value); save(); res.json(e);
});
app.delete('/api/expenses/:id', (req, res) => {
  const n = db.expenses.length; db.expenses = db.expenses.filter(x => x.id !== req.params.id);
  n === db.expenses.length ? res.status(404).json({ error: 'Not found' }) : (save(), res.json({ ok: true }));
});
app.put('/api/budget', (req, res) => {
  const m = Number(req.body.monthly); if (!(m >= 0)) return res.status(400).json({ error: 'Invalid budget' });
  db.budget = m; save(); res.json({ budget: m });
});

// ---- data aggregation ----
app.get('/api/analytics/summary', (req, res) => {
  const month = MONTH.test(req.query.month) ? req.query.month : thisMonth();
  const list = db.expenses.filter(e => e.date.startsWith(month)), total = list.reduce((s, e) => s + e.amount, 0);
  const cat = {}; list.forEach(e => cat[e.category] = (cat[e.category] || 0) + e.amount);
  const byCategory = Object.entries(cat).map(([category, t]) => ({ category, total: round(t), percent: round(t / total * 100) })).sort((a, b) => b.total - a.total);
  const [y, m] = month.split('-').map(Number), days = new Date(y, m, 0).getDate();
  const daily = Array.from({ length: days }, (_, i) => ({ day: i + 1, total: 0 }));
  list.forEach(e => daily[+e.date.slice(8) - 1].total = round(daily[+e.date.slice(8) - 1].total + e.amount));
  res.json({ month, total: round(total), count: list.length, average: list.length ? round(total / list.length) : 0, topCategory: byCategory[0]?.category || '-', budget: db.budget, byCategory, daily });
});
app.get('/api/analytics/monthly', (req, res) => {
  const year = /^\d{4}$/.test(req.query.year) ? req.query.year : String(new Date().getFullYear());
  res.json(Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`, list = db.expenses.filter(e => e.date.startsWith(key)), cat = {};
    list.forEach(e => cat[e.category] = (cat[e.category] || 0) + e.amount);
    return { month: key, total: round(list.reduce((s, e) => s + e.amount, 0)), count: list.length, topCategory: Object.entries(cat).sort((a, b) => b[1] - a[1])[0]?.[0] || '-' };
  }));
});
app.get('/api/export', (req, res) => { // CSV download
  const rows = db.expenses.filter(e => !req.query.month || e.date.startsWith(req.query.month)).sort((a, b) => a.date.localeCompare(b.date));
  const q = s => `"${String(s).replace(/"/g, '""')}"`;
  res.type('text/csv').attachment(`expenses-${req.query.month || 'all'}.csv`).send(['Date,Title,Category,Amount', ...rows.map(e => [e.date, q(e.title), e.category, e.amount].join(','))].join('\n'));
});

app.listen(PORT, () => console.log(`Expense Tracker running at http://localhost:${PORT}`));

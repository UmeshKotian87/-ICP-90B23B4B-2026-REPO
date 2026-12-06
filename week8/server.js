const express = require('express'), multer = require('multer'), bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me', PORT = process.env.PORT || 3000;
const DB = path.join(__dirname, 'data', 'db.json'), UP = path.join(__dirname, 'uploads');
fs.mkdirSync(UP, { recursive: true }); fs.mkdirSync(path.dirname(DB), { recursive: true });

// ---- tiny JSON "database" (swap for MongoDB/PostgreSQL in production) ----
let db = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB)) : { users: [], jobs: [], applications: [] };
const save = () => fs.writeFileSync(DB, JSON.stringify(db, null, 2));
const uid = () => crypto.randomUUID();
const STATUSES = ['Submitted', 'Reviewing', 'Shortlisted', 'Rejected'];
const TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];

if (!db.users.length) { // demo data on first run
  const emp = { id: uid(), name: 'Demo Employer', email: 'employer@demo.com', role: 'employer', company: 'Acme Tech', password: bcrypt.hashSync('demo1234', 8) };
  db.users.push(emp, { id: uid(), name: 'Demo Candidate', email: 'candidate@demo.com', role: 'candidate', password: bcrypt.hashSync('demo1234', 8) });
  [['Frontend Developer', 'Bengaluru', 'Full-time', '₹6-10 LPA', 'Build responsive React interfaces. HTML, CSS, JavaScript required.'],
   ['Node.js Backend Intern', 'Remote', 'Internship', '₹15k/month', 'Work on REST APIs with Express and databases. Great for learners.'],
   ['Data Entry Associate', 'Mangaluru', 'Part-time', '₹12k/month', 'Maintain records and spreadsheets accurately.']]
    .forEach(([title, location, type, salary, description]) => db.jobs.push({ id: uid(), employerId: emp.id, company: emp.company, title, location, type, salary, description, createdAt: new Date().toISOString() }));
  save();
}

// ---- upload config: pdf/doc/docx, max 2MB, random stored name ----
const upload = multer({
  storage: multer.diskStorage({ destination: UP, filename: (r, f, cb) => cb(null, uid() + path.extname(f.originalname).toLowerCase()) }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (r, f, cb) => ['.pdf', '.doc', '.docx'].includes(path.extname(f.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Resume must be PDF, DOC or DOCX')),
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---- auth helpers ----
const sign = u => jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: '7d' });
const pub = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, company: u.company });
const auth = (...roles) => (req, res, next) => {
  try {
    const t = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    req.user = db.users.find(u => u.id === t.id);
    if (!req.user) throw 0;
    if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed for your role' });
    next();
  } catch { res.status(401).json({ error: 'Please log in' }); }
};

app.post('/api/register', (req, res) => {
  const { name, email, password, role, company } = req.body;
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ error: 'Name, email and a 6+ character password are required' });
  if (!['employer', 'candidate'].includes(role)) return res.status(400).json({ error: 'Choose employer or candidate' });
  if (role === 'employer' && !company) return res.status(400).json({ error: 'Company name is required' });
  if (db.users.some(u => u.email === email.toLowerCase())) return res.status(409).json({ error: 'Email already registered' });
  const u = { id: uid(), name, email: email.toLowerCase(), role, company: role === 'employer' ? company : undefined, password: bcrypt.hashSync(password, 10) };
  db.users.push(u); save();
  res.json({ token: sign(u), user: pub(u) });
});

app.post('/api/login', (req, res) => {
  const u = db.users.find(x => x.email === (req.body.email || '').toLowerCase());
  if (!u || !bcrypt.compareSync(req.body.password || '', u.password)) return res.status(401).json({ error: 'Invalid email or password' });
  res.json({ token: sign(u), user: pub(u) });
});

// ---- jobs: public search + filter ----
app.get('/api/jobs', (req, res) => {
  const q = (req.query.q || '').toLowerCase(), loc = (req.query.location || '').toLowerCase(), type = req.query.type || '';
  res.json(db.jobs.filter(j =>
    (!q || [j.title, j.company, j.description].some(s => s.toLowerCase().includes(q))) &&
    (!loc || j.location.toLowerCase().includes(loc)) && (!type || j.type === type))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});
app.get('/api/jobs/:id', (req, res) => {
  const j = db.jobs.find(x => x.id === req.params.id);
  j ? res.json(j) : res.status(404).json({ error: 'Job not found' });
});

// ---- employer: post / delete / dashboard ----
app.post('/api/jobs', auth('employer'), (req, res) => {
  const { title, location, type, salary, description } = req.body;
  if (!title || !location || !description || !TYPES.includes(type)) return res.status(400).json({ error: 'Title, location, type and description are required' });
  const job = { id: uid(), employerId: req.user.id, company: req.user.company, title, location, type, salary: salary || 'Not disclosed', description, createdAt: new Date().toISOString() };
  db.jobs.push(job); save(); res.json(job);
});
app.delete('/api/jobs/:id', auth('employer'), (req, res) => {
  const j = db.jobs.find(x => x.id === req.params.id && x.employerId === req.user.id);
  if (!j) return res.status(404).json({ error: 'Job not found' });
  db.applications.filter(a => a.jobId === j.id).forEach(a => fs.unlink(path.join(UP, a.file), () => { }));
  db.applications = db.applications.filter(a => a.jobId !== j.id);
  db.jobs = db.jobs.filter(x => x.id !== j.id); save(); res.json({ ok: true });
});
app.get('/api/my/jobs', auth('employer'), (req, res) =>
  res.json(db.jobs.filter(j => j.employerId === req.user.id).map(j => ({ ...j, applications: db.applications.filter(a => a.jobId === j.id).map(({ file, ...a }) => a) }))));

// ---- candidate: apply with resume / dashboard ----
app.post('/api/jobs/:id/apply', auth('candidate'), upload.single('resume'), (req, res) => {
  const j = db.jobs.find(x => x.id === req.params.id);
  const drop = () => req.file && fs.unlink(req.file.path, () => { });
  if (!j) { drop(); return res.status(404).json({ error: 'Job not found' }); }
  if (!req.file) return res.status(400).json({ error: 'Please attach your resume' });
  if (db.applications.some(a => a.jobId === j.id && a.candidateId === req.user.id)) { drop(); return res.status(409).json({ error: 'You already applied to this job' }); }
  const a = { id: uid(), jobId: j.id, candidateId: req.user.id, name: req.user.name, email: req.user.email, cover: req.body.cover || '', file: req.file.filename, originalName: req.file.originalname, status: 'Submitted', createdAt: new Date().toISOString() };
  db.applications.push(a); save(); res.json({ ok: true });
});
app.get('/api/my/applications', auth('candidate'), (req, res) =>
  res.json(db.applications.filter(a => a.candidateId === req.user.id).map(({ file, ...a }) => ({ ...a, job: db.jobs.find(j => j.id === a.jobId) || { title: '(removed)', company: '' } }))));

// ---- application management ----
app.patch('/api/applications/:id', auth('employer'), (req, res) => {
  const a = db.applications.find(x => x.id === req.params.id), j = a && db.jobs.find(x => x.id === a.jobId);
  if (!j || j.employerId !== req.user.id) return res.status(404).json({ error: 'Application not found' });
  if (!STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status' });
  a.status = req.body.status; save(); res.json({ ok: true });
});
app.get('/api/applications/:id/resume', auth(), (req, res) => { // only the owner employer or the candidate
  const a = db.applications.find(x => x.id === req.params.id), j = a && db.jobs.find(x => x.id === a.jobId);
  if (!a || !(a.candidateId === req.user.id || (j && j.employerId === req.user.id))) return res.status(404).json({ error: 'Not found' });
  res.download(path.join(UP, a.file), a.originalName);
});

app.use((err, req, res, next) => res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Resume must be under 2MB' : err.message }));
app.listen(PORT, () => console.log(`Job Board running at http://localhost:${PORT}`));

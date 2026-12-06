# Job Board Platform (Project 8)
Full-stack job board with **Employer** and **Candidate** roles, search & filters, and resume upload.

## Features
- Register / login (JWT, bcrypt-hashed passwords) with role-based access
- Public job search: keyword, location, job type
- Employers: post & delete jobs, view applicants, download resumes, update status (Submitted / Reviewing / Shortlisted / Rejected)
- Candidates: apply with cover letter + resume (PDF/DOC/DOCX, max 2MB), track application status
- Security: resumes are private (only the applicant and the job's employer can download), duplicate applications blocked, HTML escaped on the client

## Tech
Node.js, Express, Multer (uploads), JWT, bcryptjs, vanilla JS single-page frontend. Data is stored in `data/db.json`.

## How to run
Requires **Node.js 18+** (https://nodejs.org).
```bash
cd job-board
npm install
npm start
```
Open **http://localhost:3000**. Optional env vars: `PORT`, `JWT_SECRET`.

### Demo accounts (seeded on first run, password `demo1234`)
- Employer: `employer@demo.com`
- Candidate: `candidate@demo.com`

### Try it
1. Log in as the candidate, open a job, upload a PDF and apply.
2. Log out, log in as the employer, open Dashboard, download the resume and change the status.
3. Log back in as the candidate and see the updated status.
To reset everything, stop the server and delete the `data/` and `uploads/` folders.

## API
| Method | Endpoint | Who |
|---|---|---|
| POST | /api/register, /api/login | public |
| GET | /api/jobs?q=&location=&type= , /api/jobs/:id | public |
| POST / DELETE | /api/jobs, /api/jobs/:id | employer |
| GET | /api/my/jobs | employer |
| PATCH | /api/applications/:id | employer |
| POST | /api/jobs/:id/apply (multipart `resume`, `cover`) | candidate |
| GET | /api/my/applications | candidate |
| GET | /api/applications/:id/resume | applicant or job owner |

## Deploy
Render/Railway: build `npm install`, start `npm start`, set `JWT_SECRET`. For persistent storage replace the JSON file with MongoDB/PostgreSQL and uploads with S3/Cloudinary (free hosts reset local disk).

## Learnings / next steps
Role-based middleware, multipart uploads, protecting private files. Next: pagination, email notifications, a real database, tests.

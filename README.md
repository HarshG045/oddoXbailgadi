# 💸 Reimbursement Manager

> Stop chasing receipts. Submit, track, and approve company expenses — all in one place.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

Reimbursement Manager is a full-stack web app that makes corporate expense management painless. Employees snap a receipt and submit. Managers approve with one click. Admins get the full picture with analytics and custom approval rules.

---

## ✨ What can it do?

### 👤 For Employees
- **Scan receipts automatically** — point the camera at a receipt and OCR fills in the form for you
- **Never lose a draft** — forms auto-save to your browser so you can pick up where you left off
- **Expense in any currency** — enter amounts in foreign currencies and they convert automatically
- **Attach proof** — upload receipt images or PDFs (up to 10MB) alongside your claim
- **Track your claims** — watch your expense move through `Draft → Pending → Approved / Rejected` in real time

### 🧑‍💼 For Managers

- One clean queue — all expenses waiting on you, in one place
- Full context inline — see the description, amount, and attached receipt without leaving the page
- Rule-based automation — managers can auto-approve expenses using predefined approval rules

### 🛡️ For Admins
- **Manage your team** — add users, assign roles (Admin / Manager / Employee), and map who reports to whom
- **Build approval rules** — set up logic like *"expenses over $500 need two manager sign-offs"*
- **See the big picture** — analytics dashboard with spending by category, approval rates, and trends

---

## 🛠️ Tech Stack

| | |
|---|---|
| **Frontend** | React 18, Vite, Zustand, React Router v6, Tailwind CSS, Recharts |
| **Backend** | Node.js, Express.js |
| **Database** | MySQL 8 |
| **Auth** | JWT |
| **OCR** | Tesseract.js |
| **File Uploads** | Multer |

---

## 🚀 Running it locally

### What you'll need

- [Node.js v18+](https://nodejs.org/)
- MySQL 8 running locally (or a remote connection)
- Two terminal windows (one for backend, one for frontend)

---

### Step 1 — Clone the repo

```bash
git clone https://github.com/your-username/reimbursement-manager.git
cd reimbursement-manager
```

---

### Step 2 — Set up the backend

```bash
cd backend
npm install
```

Create your environment file from the example:

```bash
cp .env.example .env
```

Open `backend/.env` and fill in your database credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=your_mysql_password
DB_NAME=reimbursement_db
JWT_SECRET=any_long_random_string
PORT=5000
FRONTEND_URL=http://localhost:5173
```

Run the migrations — this creates the database and all tables automatically, no manual SQL needed:

```bash
npm run migrate
```

You should see output like:

```
Running 001_companies.sql...
Running 002_users.sql...
...
Migrations completed successfully.
```

Start the backend server:

```bash
npm run dev
```

> Backend is now running at `http://localhost:5000`

---

### Step 3 — Set up the frontend

Open a **new terminal tab/window**, then:

```bash
cd frontend
npm install
cp .env.example .env
```

The default `frontend/.env` works as-is and points to your local backend:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

> Open `http://localhost:5173` in your browser.

---

### Step 4 — Load demo data (optional but recommended)

The project ships with a seed script that populates the database with a sample company, users, expenses, and approval workflows so you can explore the app immediately without setting anything up manually.

In your backend terminal (make sure the server is running first), open a new tab and run:

```bash
cd backend
node seed.js
```

This creates the following demo accounts — all with password `Test@123`:

| Role | Email |
|---|---|
| Admin | `admin@bailgadi.com` |
| Manager | `manager@bailgadi.com` |
| Employee | `employee@bailgadi.com` |
| Employee | `sneha@bailgadi.com` |

It also seeds 8 sample expenses across different statuses (approved, pending, rejected) so the dashboards and analytics have real data to show.

> ⚠️ Running the seed script clears all existing data first. Don't run it on a database you care about.

---

### Step 5 — First-time admin setup (skip if you ran the seed)

If you skipped the seed and signed up manually, new accounts default to the `employee` role. To get admin access, run this one SQL command after signing up:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

After that, all user and role management can be done from the Admin panel inside the app — no more database access needed.

---

### Quick reference

| What | Where |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend API | `http://localhost:5000` |
| Run migrations | `cd backend && npm run migrate` |
| Seed demo data | `cd backend && node seed.js` |
| Start backend | `cd backend && npm run dev` |
| Start frontend | `cd frontend && npm run dev` |

---

## 📁 Project Structure

```
reimbursement-manager/
├── backend/
│   ├── controllers/       # Request handlers for each resource
│   ├── middleware/        # Auth guards, role checks, file upload config
│   ├── migrations/        # SQL schema files + auto-runner
│   ├── models/            # Database queries
│   ├── routes/            # API route definitions
│   ├── utils/             # OCR receipt parser helper
│   └── app.js             # Express app + middleware setup
│
└── frontend/
    └── src/
        ├── api/           # Axios API clients (one per resource)
        ├── components/    # Reusable UI components
        ├── hooks/         # Custom React hooks (drafts, OCR)
        ├── pages/         # Full page views tied to routes
        ├── store/         # Zustand global state
        └── styles/        # CSS design system & Tailwind config
```

---

## 🔌 API Reference

| Method | Endpoint | Who can use it |
|---|---|---|
| `POST` | `/api/auth/signup` | Anyone |
| `POST` | `/api/auth/login` | Anyone |
| `GET` | `/api/expenses` | All authenticated users |
| `POST` | `/api/expenses` | Employees, Admins |
| `GET` | `/api/approvals` | Managers, Admins |
| `POST` | `/api/approvals/:id` | Managers, Admins |
| `GET` | `/api/rules` | Admins |
| `POST` | `/api/rules` | Admins |
| `GET` | `/api/analytics` | Admins |
| `POST` | `/api/ocr` | Employees, Admins |
| `GET` | `/api/currency/rates` | All authenticated users |

---

## ⚙️ Environment Variables

**`backend/.env`**

| Variable | What it's for |
|---|---|
| `DB_HOST` | MySQL server host |
| `DB_USER` | MySQL username |
| `DB_PASS` | MySQL password |
| `DB_NAME` | Database name (default: `reimbursement_db`) |
| `JWT_SECRET` | Secret used to sign auth tokens — keep this private |
| `PORT` | Port the backend runs on (default: `5000`) |
| `FRONTEND_URL` | Your frontend URL, used for CORS |

**`frontend/.env`**

| Variable | What it's for |
|---|---|
| `VITE_API_BASE_URL` | URL of your backend API |

---

## ⚠️ Good to know

- **Don't delete users with pending expenses** — it can orphan approval data. Reassign their role instead.
- **Currency codes must be ISO 4217** — use `USD`, `EUR`, `INR`, etc. Free-text won't work.
- **First admin requires a manual SQL update** — just the one time, as described in Step 4 above.

---


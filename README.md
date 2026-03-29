<<<<<<< HEAD
# Reimbursement Manager

A full-stack web application designed for seamless corporate expense tracking, automated approvals, and company-wide financial analytics. Built with a bespoke modern SaaS UI design, this platform consolidates receipt OCR, multi-currency handling, and complex approval rules into a single intuitive interface.

## 🚀 Features

### For Employees
- **Smart Expense Submission**: Automatically extract data from receipts using built-in OCR scanning.
- **Auto-drafts**: Form data natively saves into your browser's local storage so you never lose an expense claim mid-entry.
- **Multi-currency Support**: Enter expenses in foreign currencies with real-time conversion rates to your company's base currency.
- **Proof Attachments**: Securely upload images or PDF receipts (up to 10MB) to attach to your claims.
- **History & Status Tracking**: Live dashboard showing pipeline states (Draft, Pending, Approved, Rejected).

### For Managers
- **Approval Workflows**: Dedicated queue for reviewing, approving, or rejecting team expenses.
- **Inline Reviews**: View assigned expenses, exact descriptions, and attached receipt proofs instantly.

### For Admins
- **Team Management**: Complete control over user provisioning, role assignments (Admin, Manager, Employee), and manager mapping.
- **Dynamic Rules Engine**: Configure multi-step approval workflows (e.g., 'Expenses over $500 require two manager approvals').
- **Analytics**: Company-wide financial insights, spending categories, and aggregate status tracking.

---

## 🛠 Tech Stack

**Frontend**
- **React.js (v18)** powered by **Vite**
- **Zustand** for lightweight state management
- **React Router** for multi-role routing architecture
- Custom CSS design system (`saas-*` component specs alongside Tailwind CSS utilities)
- **Lucide React** for modern iconography

**Backend**
- **Node.js & Express.js**
- **MySQL** relational database setup
- **JWT (JSON Web Tokens)** for secure, stateless authentication

---

## 💻 Getting Started (How to Use)

### Prerequisites
- Node.js (v18+ recommended)
- MySQL Server running locally or remotely

### 1. Database Setup
1. Create a MySQL database named `reimbursement_db`:
   ```sql
   CREATE DATABASE reimbursement_db;
   ```
2. Execute the provided SQL seeding scripts (if any are present in the backend folder) or simply let the application initialize the schema.

### 2. Backend Initialization
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` folder with the following keys:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=your_mysql_password
   DB_NAME=reimbursement_db
   JWT_SECRET=super_secret_jwt_key_2026
   PORT=5000
   FRONTEND_URL=http://localhost:5173
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```

### 3. Frontend Initialization
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `frontend` folder with the following:
   ```env
   VITE_API_BASE_URL=http://localhost:5000
   ```
4. Start the frontend development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173` in your browser. Complete a new user sign-up or login to an existing seeded account.

---

## ⚠️ Important Guidelines (How NOT to use)

To ensure system stability and an optimal experience, please avoid the following:

- **Do NOT upload files larger than 10MB**: The proof file attachment system enforces size limits. Excessively large PDFs or high-res uncompressed images will bounce. Keep scans compressed.
- **Do NOT bypass the UI for currency operations**: The frontend uses explicit standard currency codes (ISO format like `USD`, `INR`, `EUR`). Avoid injecting free-text strings directly into currency endpoints to prevent NaN calculations.
- **Do NOT ignore the Admin setup step**: If starting from a blank database, you must ensure the first user created is elevated to an `Admin` via the database manually (if the signup route forces `employee` default), otherwise you will be locked out of configuring the essential Approval Rules.
- **Avoid mixing CSS paradigms**: The application uses a hybrid approach of Tailwind utility classes and specific bespoke classes (`.saas-card`, `.saas-table`, `.saas-btn`). If making custom UI components, stick to the `saas-*` standard for large element layouts to prevent design fragmentation.
- **Do NOT delete users with active pipelines**: Currently, deleting a user who has active pending requests in a manager's queue might orphan data. Use the application's role downgrades or reassignment tools instead.

## 🎨 UI/UX Note
The UI has been strictly calibrated for premium SaaS design standards. The login screen utilizes ambient MP4 backgrounds, and the inner dashboards use specific border radiuses (`var(--radius-xl)`), shadow depth scaling, and grid layouts. When contributing to the frontend, always refer to `src/styles/ui.css` for standardized reusable components.
=======
# oddoXbailgadi
>>>>>>> 6d7ea3a48ab369bab17d6654d08522459e916f54

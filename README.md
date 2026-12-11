# CampusHire — College Placement Management System (MERN Stack)

A full-stack **College Placement Management System** built with **MongoDB, Express.js, React.js, and Node.js (MERN)**. It provides dedicated role-based portals for **Students** and **Placement Admins** with JWT authentication, real-time eligibility verification, full CRUD operations, and live MongoDB persistence.

---

## Key Features

### Student Portal
- **Registration & Login:** Secure student registration (with academic details) and JWT-based authentication.
- **Student Profile:** View and update name, USN, branch, CGPA, email, active backlogs, phone, graduation year, skills, and resume URL.
- **Placement Drives:** Browse available campus drives with search and status filters.
- **Automated Eligibility Check:** Automatically checks eligibility against each drive's minimum CGPA, maximum allowed backlogs, allowed branches, and application deadline—showing exact reasons when ineligible.
- **Apply & Track Status:** Apply to eligible drives in one click, view all applied companies, track live status updates (`Applied`, `Shortlisted`, `Interview Scheduled`, `Selected`, `Rejected`) and admin remarks, or withdraw while still in `Applied` status.

### Admin Portal
- **Placement Statistics Dashboard:** Real-time metrics for total students, placed students, placement rate, partner companies, active drives, application pipeline breakdown, branch-wise placement summary, and top hiring companies.
- **Student Record Management:** Search and filter students by branch and placement status; create, view, edit, and delete student records.
- **Company Management:** Full CRUD for recruiting companies (name, industry, location, website, description, HR contact details).
- **Placement Drive & Eligibility Management:** Create, update, and delete placement drives with configurable eligibility criteria (`minCGPA`, `maxBacklogs`, `allowedBranches`).
- **Application Review & Selection:** Filter student applications by drive, branch, or status, and update selection status with interview notes/remarks. Marking a student `Selected` automatically updates their placement status.

---

## Tech Stack

- **Frontend:** React 18, React Router v6, Axios, Vite, Custom SVG Icons & Responsive CSS
- **Backend:** Node.js, Express.js, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database:** MongoDB with Mongoose ODM (`User`, `Student`, `Company`, `PlacementDrive`, `Application`)

---

## Project Structure

```text
Placement-Management-System/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── applicationController.js
│   │   ├── authController.js
│   │   ├── companyController.js
│   │   ├── dashboardController.js
│   │   ├── driveController.js
│   │   └── studentController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Application.js
│   │   ├── Company.js
│   │   ├── PlacementDrive.js
│   │   ├── Student.js
│   │   └── User.js
│   ├── routes/
│   │   ├── applicationRoutes.js
│   │   ├── authRoutes.js
│   │   ├── companyRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── driveRoutes.js
│   │   └── studentRoutes.js
│   ├── seed/
│   │   └── seedData.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── eligibility.js
│   │   ├── generateToken.js
│   │   └── placementSync.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js
│   │   ├── components/
│   │   │   ├── AlertMessage.jsx
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── DashboardLayout.jsx
│   │   │   ├── DriveCard.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── Icons.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── StatCard.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── constants/
│   │   │   └── options.js
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── student/
│   │   │   ├── LoginPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── utils/
│   │   │   └── authStorage.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
└── README.md
```

---

## Setup & Installation

### Prerequisites
- **Node.js** (v18 or higher) and **npm**
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas URI)

### 1. Configure Environment Variables

#### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set your own values:

```bash
cp backend/.env.example backend/.env
```

Update `backend/.env`:
- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/placement_management`
- `JWT_SECRET=<your_long_random_secret>`
- `JWT_EXPIRES_IN=7d`
- `CLIENT_URL=http://localhost:5173`
- `ADMIN_SEED_EMAIL=<admin_email>` (used when running `npm run seed`)
- `ADMIN_SEED_PASSWORD=<strong_admin_password>` (used when running `npm run seed`)
- `STUDENT_SEED_PASSWORD=<optional_sample_student_password>`

#### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

```bash
cp frontend/.env.example frontend/.env
```

- `VITE_API_URL=http://localhost:5000/api`

> **Security & `.env` Note:** Never commit `.env` files, passwords, database URIs, or JWT secrets to version control. All `.env` files are ignored via `.gitignore`. If your password or `JWT_SECRET` contains `#`, wrap the value in double quotes (e.g., `ADMIN_SEED_PASSWORD="My#Password123"`) so `dotenv` does not treat `#` as a comment.

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Seed Initial Admin & Sample Data (Optional)

Ensure MongoDB is running, then from `backend/`:

```bash
npm run seed
```

This creates the initial Admin user (using `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` from `backend/.env`) along with sample companies, placement drives, and (if `STUDENT_SEED_PASSWORD` is set) sample student accounts.

### 4. Run the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## REST API Overview

| Module | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | Public | Server health check |
| Auth | `POST /api/auth/register` | Public | Register student account & profile |
| Auth | `POST /api/auth/login` | Public | Login (Student or Admin) & get JWT |
| Auth | `GET /api/auth/me` | Private | Get current user & student profile |
| Dashboard | `GET /api/dashboard/student` | Student | Student summary, upcoming drives, recent apps |
| Dashboard | `GET /api/dashboard/admin` | Admin | Placement stats, branch summary, hiring stats |
| Students | `GET / PUT /api/students/me` | Student | View & update own profile |
| Students | `GET / POST /api/students` | Admin | List/filter students or create student |
| Students | `GET / PUT / DELETE /api/students/:id` | Admin | View, update, or delete student |
| Companies | `GET /api/companies` | Private | List companies |
| Companies | `POST / PUT / DELETE /api/companies/:id` | Admin | Create, update, delete companies |
| Drives | `GET /api/drives` | Private | List drives (with eligibility for students) |
| Drives | `POST / PUT / DELETE /api/drives/:id` | Admin | Create, update, delete drives & criteria |
| Applications | `POST /api/applications` | Student | Apply to an eligible drive |
| Applications | `GET /api/applications/me` | Student | View own applications |
| Applications | `DELETE /api/applications/:id` | Student | Withdraw application (while `Applied`) |
| Applications | `GET /api/applications` | Admin | View & filter all student applications |
| Applications | `PUT /api/applications/:id/status` | Admin | Update selection status & remarks |

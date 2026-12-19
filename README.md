# Student Task Management System (StudyFlow)

A full-stack web application built with **EJS**, **Node.js**, **Express.js**, and **MongoDB** for the **Corizo Web Development Minor Project**.

Students can register and log in securely, manage their own academic and personal tasks, update task statuses and progress percentages, track deadlines from an interactive dashboard, and search or filter tasks effortlessly.

---

## Features & Modules

### 1. User Authentication
- Student registration with full name, email, optional course/major, and password confirmation.
- Secure password hashing with **`bcryptjs`** (12 salt rounds).
- Session-based authentication using **`express-session`** with **`connect-mongo`** (sessions persisted in MongoDB).
- Session regeneration on login/register to prevent session fixation, plus secure logout that destroys the session and clears the cookie.
- Strict per-student data isolation: every task query and mutation is scoped to `req.session.userId`.

### 2. Dashboard
- Summary KPI cards displaying **Total**, **Pending**, **In Progress**, and **Completed** tasks.
- Overall average progress bar and completion rate percentage.
- **Upcoming Tasks** summary showing the next incomplete deadlines with overdue and "Due today / Due tomorrow" indicators and one-click completion.
- Overdue warning banner when incomplete tasks are past their due date.
- Active task breakdown by priority (`High`, `Medium`, `Low`) and category distribution bars.
- Recently completed tasks panel.

### 3. Task Management
- Full **Create, View, Edit, and Delete** workflow for tasks.
- Fields: **Title**, **Description**, **Category** (`Academic`, `Assignment`, `Exam`, `Project`, `Personal`, `Other`), **Due Date**, **Priority** (`Low`, `Medium`, `High`), **Status**, and **Progress** (`0–100%`).
- Clean validation with helpful inline errors and form repopulation.
- Delete confirmation dialog on task cards and detail pages.

### 4. Task Status & Progress Management
- Switch status between **Pending**, **In Progress**, and **Completed** inline from the task list, dashboard, or detail view.
- Interactive progress range slider (`0%–100%`) synchronized with status:
  - Marking a task **Completed** automatically sets progress to `100%` and records `completedAt`.
  - Setting progress to `100%` automatically marks the task **Completed**.
  - Setting progress between `1%–99%` updates status to **In Progress**.
  - Marking a task **Pending** resets progress to `0%`.

### 5. Search & Filter
- Live **Search by Title** (case-insensitive, regex-escaped for safety).
- Filter by **Category**, **Priority**, and **Status** individually or combined.
- Sort by Due Date (soonest/latest), Priority (high first), Progress (highest), Newest Created, or Title (A–Z).

---

## Tech Stack

- **Backend:** Node.js, Express.js
- **Templating:** EJS (`ejs`)
- **Database & ODM:** MongoDB, Mongoose (`mongoose`)
- **Authentication & Sessions:** `bcryptjs`, `express-session`, `connect-mongo`
- **Utilities & Security:** `dotenv`, `connect-flash`, `method-override`, `helmet`
- **Frontend:** Responsive HTML5, CSS3 (no external CDN dependency), vanilla JavaScript

---

## Project Structure

```text
corizo/
├── config/
│   └── db.js                 # MongoDB connection setup
├── controllers/
│   ├── authController.js     # Register, login, logout handlers
│   ├── dashboardController.js# KPI aggregation & upcoming tasks
│   └── taskController.js     # Scoped CRUD, status/progress, search & filter
├── middleware/
│   ├── auth.js               # Route protection (isAuthenticated, isGuest)
│   └── locals.js             # Shared template variables & helpers
├── models/
│   ├── User.js               # Student schema with bcrypt password hashing
│   └── Task.js               # Task schema with status/progress sync hook
├── public/
│   ├── css/style.css         # Responsive application stylesheet
│   └── js/app.js             # Slider sync, mobile drawer, confirmations
├── routes/
│   ├── index.js              # Landing route
│   ├── auth.js               # Authentication routes
│   ├── dashboard.js          # Dashboard route
│   └── tasks.js              # Task management routes
├── utils/
│   └── helpers.js            # Date formatting, due status, regex escaping
├── views/
│   ├── auth/                 # login.ejs, register.ejs
│   ├── dashboard/            # index.ejs
│   ├── errors/               # 404.ejs, 500.ejs
│   ├── partials/             # head, sidebar, flash, footer
│   ├── tasks/                # index.ejs, new.ejs, show.ejs, edit.ejs
│   └── index.ejs             # Public landing page
├── .env.example
├── .gitignore
├── package.json
├── seed.js                   # Optional demo account & sample tasks seeder
└── server.js                 # Express entry point
```

---

## Setup & Running Locally

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** (either a local MongoDB Community Server or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and update the values:
```bash
cp .env.example .env
```
On Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Edit `.env`:
```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/student_task_manager
SESSION_SECRET=replace_with_a_strong_random_secret
```

### 3. (Optional) Seed Demo Data
To populate a sample student account with 6 realistic tasks:
```bash
npm run seed
```
Demo credentials:
- **Email:** `student@studyflow.edu`
- **Password:** `password123`

### 4. Start the Application
```bash
# Development mode (auto-reloads with nodemon)
npm run dev

# Production mode
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Route Overview

| Method | Route | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Landing page (redirects to dashboard if signed in) | Public |
| `GET/POST` | `/auth/register` | Student registration | Guest |
| `GET/POST` | `/auth/login` | Student login | Guest |
| `POST` | `/auth/logout` | Destroy session and log out | Auth |
| `GET` | `/dashboard` | Task statistics & upcoming summary | Auth |
| `GET` | `/tasks` | Task list with search, filter & sort query params | Auth |
| `GET` | `/tasks/new` | Create task form | Auth |
| `POST` | `/tasks` | Save new task | Auth |
| `GET` | `/tasks/:id` | View task details & progress controls | Auth (owner) |
| `GET` | `/tasks/:id/edit` | Edit task form | Auth (owner) |
| `PUT` | `/tasks/:id` | Update task fields | Auth (owner) |
| `PATCH` | `/tasks/:id/status` | Quick status update | Auth (owner) |
| `PATCH` | `/tasks/:id/progress` | Update progress & status | Auth (owner) |
| `DELETE` | `/tasks/:id` | Delete task | Auth (owner) |

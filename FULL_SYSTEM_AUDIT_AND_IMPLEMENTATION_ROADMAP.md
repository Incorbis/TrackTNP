# TrackTNP — Full System Audit and Implementation Roadmap

**Audit Date:** 2025  
**Auditor:** Senior Software Architect / Full-Stack Engineering Lead  
**Status:** PRE-IMPLEMENTATION — awaiting approval before any code change

---

## Table of Contents

1. [Project Architecture Overview](#1-project-architecture-overview)
2. [Five Dashboard Analysis](#2-five-dashboard-analysis)
3. [Complete Page-by-Page Audit](#3-complete-page-by-page-audit)
4. [Existing Backend Inventory](#4-existing-backend-inventory)
5. [Database and Data Flow](#5-database-and-data-flow)
6. [Missing Functionality](#6-missing-functionality)
7. [Security and Performance Audit](#7-security-and-performance-audit)
8. [Phased Implementation Plan](#8-phased-implementation-plan)
9. [Testing Strategy](#9-testing-strategy)
10. [Final Completion Checklist](#10-final-completion-checklist)

---

## 1. Project Architecture Overview

### Technology Stack

| Layer                | Technology                                                           |
| -------------------- | -------------------------------------------------------------------- |
| Frontend framework   | React 18 (Vite)                                                      |
| Frontend routing     | React Router DOM v7                                                  |
| Frontend HTTP client | Axios (via `apiClient` wrapper)                                      |
| Frontend styling     | Tailwind CSS v4, shadcn/ui (Radix primitives)                        |
| Frontend icons       | Lucide React, Heroicons                                              |
| Frontend state       | Local `useState`/`useEffect` per component (no global state manager) |
| Frontend context     | `ThemeContext` (dark/light only) — no auth/user context              |
| PDF/export           | jsPDF, html2canvas                                                   |
| Resume builder       | Custom multi-template React component (no library backend)           |
| Excel import         | read-excel-file (browser)                                            |
| Backend framework    | Django 6.1                                                           |
| Backend API style    | Django REST Framework 3.18 (ViewSets + Routers)                      |
| Authentication       | SimpleJWT (JWT access + refresh tokens, blacklist on logout)         |
| Authorization        | Custom DRF permission classes                                        |
| Database             | PostgreSQL (production), SQLite (dev fallback via env var)           |
| ORM                  | Django ORM                                                           |
| File storage         | Cloudinary (via django-cloudinary-storage)                           |
| Environment config   | python-dotenv                                                        |
| CORS                 | django-cors-headers                                                  |

### Frontend Architecture

```
Frontend/
├── src/
│   ├── App.jsx                        — Route tree + ProtectedRoute HOC
│   ├── main.jsx                       — React root, ThemeProvider
│   ├── Pages/
│   │   ├── MainPage/main.jsx          — Landing page
│   │   ├── LoginSection/Auth.jsx      — Login/Signup UI
│   │   ├── FirstTimeLogin.jsx         — Student first-login profile wizard
│   │   ├── AdminDash/AdminDash.jsx    — Admin shell (sidebar + outlet)
│   │   ├── CollegeCoordinatordash/    — CC shell
│   │   ├── DeptCoordinatorDash/       — DC shell
│   │   ├── StudentDash/StudentDash.jsx— Student shell
│   │   ├── VounteerDash/              — Volunteer shell
│   │   └── (static pages: About, FAQ, Pricing, Docs, etc.)
│   ├── components/
│   │   ├── AdminDashboard/            — Admin feature components
│   │   ├── CollegeCoordinator/        — CC feature components
│   │   ├── DeptcoordinatorDash/       — DC feature components
│   │   ├── StudentDashboard/          — Student feature components
│   │   └── VolunteerDashboard/        — Volunteer feature components
│   └── Utils/
│       ├── api/                       — HTTP service files per domain
│       ├── context/ThemeContext.jsx   — Global theme context
│       └── Hooks/                     — Theme toggle utilities
```

**Critical Architecture Issue:** There is no global auth/user context. User data (`role`, `name`, `email`, `is_verified`) is stored in `localStorage` / `sessionStorage` and read directly by each component. The `ProtectedRoute` component in `App.jsx` reads from storage directly. This is a central weakness affecting every dashboard.

### Backend Architecture

```
Backend/
├── manage.py
├── .env                               — DB credentials + Cloudinary keys
├── backend/                           — Django project config
│   ├── settings.py
│   └── urls.py                        — Only: admin/, api/
├── api/                               — Single Django app (all business logic)
│   ├── models.py                      — All 20+ models in one file
│   ├── urls.py                        — DRF router + manual paths
│   ├── permissions.py                 — 7 custom permission classes
│   ├── notification_views.py          — Notification ViewSet (outside views/)
│   ├── admin.py                       — (not customized)
│   ├── views/                         — Feature view files
│   │   ├── auth_views.py
│   │   ├── student_views.py
│   │   ├── admin_student_views.py
│   │   ├── company_views.py
│   │   ├── staff_views.py
│   │   ├── org_views.py
│   │   ├── volunteer_views.py
│   │   ├── calender_views.py
│   │   ├── results_views.py
│   │   └── comms_views.py             — EMPTY FILE
│   └── serializers/                   — Serializer files per domain
│       ├── student_serializers.py
│       ├── company_serializers.py
│       ├── staff_serializers.py
│       ├── calender_serializers.py
│       ├── notification_serializers.py
│       └── org_serializers.py
```

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                   PUBLIC INTERNET                    │
└──────────────────────┬──────────────────────────────┘
                       │
          ┌────────────▼────────────┐
          │   React Frontend (Vite) │
          │   localhost:5173        │
          └────────────┬────────────┘
                       │  Axios + JWT Bearer
          ┌────────────▼────────────┐
          │   Django REST API       │
          │   localhost:8000/api/   │
          └────────────┬────────────┘
               ┌───────┴────────┐
   ┌───────────▼───┐      ┌────▼──────────┐
   │  PostgreSQL DB │      │   Cloudinary  │
   │  (local/prod) │      │  (file store) │
   └───────────────┘      └───────────────┘
```

---

## 2. Five Dashboard Analysis

### Dashboard 1: Admin Dashboard

**Intended User Role:** `admin`  
**Route Base:** `/admindashboard`

| Sub-Route                | Component              | Purpose                                     |
| ------------------------ | ---------------------- | ------------------------------------------- |
| `` (index)               | `Overview.jsx`         | Placement statistics overview               |
| `settings`               | `Settings.jsx`         | Admin profile/system settings               |
| `calender`               | `Calendar.jsx`         | Event calendar                              |
| `staff`                  | `AddStaff.jsx`         | Staff CRUD manager                          |
| `volunteerdetails`       | `VolunteerDetails.jsx` | Volunteer CRUD manager                      |
| `company/add`            | `AddCompany.jsx`       | Company drive CRUD                          |
| `company/drive`          | `CompanyDrives.jsx`    | Company drive list                          |
| `company/drive/overview` | `DriveOverview.jsx`    | Per-drive detailed view                     |
| `results`                | `Result.jsx`           | Drive application results + round recording |
| `student/details`        | `StudentDetails.jsx`   | Student search + detail view                |
| `student/add`            | `AddSudent.jsx`        | Student CRUD + bulk import                  |
| `notifications`          | `Notification.jsx`     | Notification broadcast manager              |

**Navigation:** Sidebar with collapsible submenus. Company and Students have child dropdowns.

**Backend Connected Endpoints:**

- Staff: `GET/POST/PATCH/DELETE /api/staff/`
- Volunteers: `GET/POST/PATCH/DELETE /api/volunteers/`
- Companies: `GET/POST/PATCH/DELETE /api/companies/`, `/dashboard-stats/`, `/upload-file/`, `/delete-file/`
- Students: `GET/POST/PATCH/DELETE /api/students/`, `/stats/`, `/import/`
- Notifications: `GET/POST/DELETE /api/notifications/`, `/stats/`
- Calendar: `GET/POST/DELETE /api/events/`
- Drive Applications: `GET /api/drive-applications/`, `PATCH /…/round-result/`, `PATCH /…/decision/`
- Drive Rounds: `GET/POST/DELETE /api/drive-rounds/`
- Colleges/Departments: `GET /api/colleges/`, `GET /api/departments/`

**Missing Backend Connections:**

- Settings page: no backend (pure UI)
- Drive Overview: fully hardcoded data
- Company Drives list: fully hardcoded data
- Admin Overview: fully hardcoded data (no real API calls)
- Top-bar user name/email: hardcoded "User Name / user@internhub.com"
- Staff permissions page: partially implemented (permissions.jsx exists but content unclear)

**Admin Responsibilities:**

- Create/manage colleges and departments (READ-only on frontend — no CREATE/UPDATE UI)
- Create/manage staff and volunteers
- Create company drives and record results
- Broadcast notifications
- Manage students (add, import, edit, verify)

---

### Dashboard 2: College Coordinator Dashboard

**Intended User Role:** `college_coordinator`  
**Route Base:** `/collegecoordinatordashboard`

| Sub-Route        | Component                  | Purpose             |
| ---------------- | -------------------------- | ------------------- |
| `` (index)       | `CoordinatorOverview`      | Overview            |
| `studentdetails` | `StudentListVolunteer`     | View students       |
| `results`        | `ResultsPageVolunteer`     | View drive results  |
| `company`        | `CoordinatorCompany`       | View company drives |
| `notifications`  | `CoordinatorNotifications` | View notifications  |
| `calender`       | `CoordinatorCalendar`      | View calendar       |
| `settings`       | `SettingsPage`             | Profile settings    |

**Backend Connected Endpoints:**

- Results: `GET /api/drive-applications/`, uses `companyApi.fetchDriveApplications()`
- Notifications: `GET /api/notifications/`

**Fully Hardcoded (No API):**

- Overview: entire dashboard (companies, students, placements hardcoded)
- Student Details: hardcoded `STUDENTS_DATA` array
- Company: hardcoded company list
- Calendar: NEEDS INVESTIGATION (component file exists but API usage unclear)
- Settings: pure UI form

**CC Responsibilities:**

- View students at their college
- View drive results for their college
- View company drives and calendar
- Receive notifications

**Critical Gaps:** Almost completely disconnected from backend. The CC cannot see real student data, real company info, or perform any meaningful action.

---

### Dashboard 3: Department Coordinator Dashboard

**Intended User Role:** `department_coordinator`  
**Route Base:** `/departmentcoordinatordashboard`

| Sub-Route        | Component                  | Purpose                    |
| ---------------- | -------------------------- | -------------------------- |
| `` (index)       | `DepartmentOverview`       | Overview                   |
| `company`        | `DepartmentCompany`        | View company drives        |
| `calender`       | `DepartmentCalendar`       | View calendar              |
| `settings`       | `DepartmentSettings`       | Profile settings           |
| `results`        | `DepartmentResult`         | View drive results         |
| `offerletters`   | `DepartmentOfferLetter`    | View student offer letters |
| `studentdetails` | `DepartmentStudentDetails` | View students              |
| `notifications`  | `DepartmentNotification`   | View notifications         |

**Backend Connected Endpoints:**

- None confirmed connected. `DeptcoordinatorDash` components import `useTheme` and display hardcoded data.

**Fully Hardcoded:**

- Overview: hardcoded
- Company: hardcoded
- Student Details: exact same hardcoded `STUDENTS_DATA` array as CC dashboard
- Offer Letters: hardcoded (pure UI with no API calls)
- Results: NEEDS INVESTIGATION
- Calendar, Notifications, Settings: NEEDS INVESTIGATION

**DC Responsibilities:**

- View students in their department
- View offer letters of department students
- View drive results filtered to department
- View notifications and calendar

---

### Dashboard 4: Student Dashboard

**Intended User Role:** `student`  
**Route Base:** `/studentdashboard`

| Sub-Route              | Component                 | Purpose                       |
| ---------------------- | ------------------------- | ----------------------------- |
| `` (index)             | `Overview`                | Student overview              |
| `companyregistration`  | `Company`                 | Browse and apply for drives   |
| `offerletter`          | `OfferLetters`            | Upload/manage offer letters   |
| `internshipdetails`    | `Internship`              | Upload/manage internships     |
| `certificationdetails` | `Certification`           | Upload/manage certifications  |
| `feedback`             | `PlacementFeedbackSystem` | Feedback on drives            |
| `projectdetails`       | `ProjectManager`          | Add/manage projects           |
| `profilesettings`      | `Profile`                 | View/edit student profile     |
| `calender`             | `StudentCalendar`         | View calendar events          |
| `resume`               | `ResumeBuilder`           | Multi-template resume builder |
| `notifications`        | `VolunteerNotifications`  | View notifications            |

**Backend Connected Endpoints:**

- Company Drives: `GET /api/student/company-drives/` (eligibility-filtered list)
- Apply: `POST /api/student/company-drives/{id}/apply/`
- Offer Letters: `GET/POST/PATCH/DELETE /api/offer-letters/` — **broken: uses raw `axios` without auth token**
- Internships: `GET/POST/PATCH/DELETE /api/internships/` — **broken: uses raw `axios` without auth token**
- Certifications: `GET/POST/PATCH/DELETE /api/certifications/` — **broken: uses raw `axios` without auth token**
- Projects: `GET/POST/PUT/DELETE /api/projects/` — **broken: uses raw `axios` without auth token + uses PUT not PATCH**
- Profile: `GET/PATCH /api/students/complete-profile/`
- Calendar: `GET /api/events/` — **broken: uses raw `axios` without auth token**
- Notifications: `GET /api/notifications/`, `POST /api/notifications/{id}/mark_read/`
- First Login: `PATCH /api/students/complete-profile/`

**Hardcoded / Non-functional:**

- Overview: entire page uses hardcoded data (internship stats, project count, company count — none fetched from API)
- Feedback: `getFeedbackCompanies()` fetches completed company list, but feedback is never persisted to backend (no Feedback model or endpoint)
- Resume Builder: fully client-side, no persistence
- Student calendar: uses hardcoded `DEV_HARDCODED_STUDENT_COLLEGE_ID = 4` to filter events

---

### Dashboard 5: Volunteer Dashboard

**Intended User Role:** `volunteer`  
**Route Base:** `/volunteerdashboard`

| Sub-Route      | Component              | Purpose                          |
| -------------- | ---------------------- | -------------------------------- |
| `` (index)     | `VolunteerOverview`    | Overview of assigned drive       |
| `settings`     | `VolunteerSetting`     | Profile settings                 |
| `history`      | `HistoryPageVolunteer` | Drive history                    |
| `company`      | `VolunteerCompany`     | View assigned drive company info |
| `calender`     | `VolunteerCalendar`    | Calendar                         |
| `notification` | `Notification`         | View notifications               |

**Backend Connected Endpoints:**

- Volunteer profile + assigned drive: `GET /api/volunteer/me/`
- Drive List (Volunteer): `fetchVolunteerProfile()` from `volunteerApi.js`
- Notifications: `GET /api/notifications/` (filtered to volunteer recipients)

**Hardcoded / Non-functional:**

- Overview: `fetchVolunteerProfile()` is called — **partially integrated**: fetches real data but mapping from API response to UI state needs verification
- Company view: imports `fetchVolunteerProfile` — **partially integrated**
- History: NEEDS INVESTIGATION
- Calendar: NEEDS INVESTIGATION
- Settings: pure UI

---

## 3. Complete Page-by-Page Audit

| Dashboard          | Page / Route                                                   | Frontend Status       | Backend Status                             | Integration Status   | Required Work                                                                               |
| ------------------ | -------------------------------------------------------------- | --------------------- | ------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------- |
| **Admin**          | Overview                                                       | FRONTEND ONLY         | EXISTS (stats, companies, staff endpoints) | NOT INTEGRATED       | Connect to real API data                                                                    |
| **Admin**          | Company/Add (Add Company)                                      | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Full CRUD works; files upload works; some form-to-API mapping issues possible               |
| **Admin**          | Company/Drive (Company Drives list)                            | FRONTEND ONLY         | EXISTS                                     | NOT INTEGRATED       | Hardcoded data — connect to `/api/companies/`                                               |
| **Admin**          | Company/Drive/Overview (Drive Overview)                        | FRONTEND ONLY         | EXISTS (DriveApplication)                  | NOT INTEGRATED       | Hardcoded drives — needs real company + application data                                    |
| **Admin**          | Results                                                        | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Fetches real data; round results + decisions work; needs verification                       |
| **Admin**          | Staff Details                                                  | COMPLETE              | COMPLETE                                   | INTEGRATED           | Full CRUD + colleges/departments dropdowns wired                                            |
| **Admin**          | Add Students                                                   | COMPLETE              | COMPLETE                                   | INTEGRATED           | CRUD + bulk import wired                                                                    |
| **Admin**          | Student Details                                                | COMPLETE              | COMPLETE                                   | INTEGRATED           | Search + detail view + verification toggle work                                             |
| **Admin**          | Volunteer Details                                              | COMPLETE              | COMPLETE                                   | INTEGRATED           | Full CRUD wired                                                                             |
| **Admin**          | Notifications                                                  | COMPLETE              | COMPLETE                                   | INTEGRATED           | Create, list, delete, stats all wired                                                       |
| **Admin**          | Calendar                                                       | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Fetches and creates events; uses raw `axios` without auth token                             |
| **Admin**          | Settings                                                       | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Pure UI — no backend for profile updates or password change                                 |
| **Admin**          | Staff Permissions                                              | NEEDS INVESTIGATION   | NOT IMPLEMENTED                            | NOT INTEGRATED       | `StaffPermission.jsx` exists but route not in App.jsx                                       |
| **College Coord.** | Overview                                                       | FRONTEND ONLY         | PARTIAL                                    | NOT INTEGRATED       | Hardcoded stats                                                                             |
| **College Coord.** | Student Details                                                | FRONTEND ONLY         | EXISTS (admin student endpoint)            | NOT INTEGRATED       | Hardcoded student array                                                                     |
| **College Coord.** | Results                                                        | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Uses `companyApi.fetchDriveApplications()` — backend filters by college; needs verification |
| **College Coord.** | Company                                                        | FRONTEND ONLY         | EXISTS                                     | NOT INTEGRATED       | Hardcoded companies                                                                         |
| **College Coord.** | Notifications                                                  | COMPLETE              | COMPLETE                                   | INTEGRATED           | Uses `notificationsApi`                                                                     |
| **College Coord.** | Calendar                                                       | NEEDS INVESTIGATION   | COMPLETE                                   | NEEDS INVESTIGATION  | —                                                                                           |
| **College Coord.** | Settings                                                       | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Pure UI                                                                                     |
| **Dept. Coord.**   | Overview                                                       | FRONTEND ONLY         | PARTIAL                                    | NOT INTEGRATED       | Hardcoded stats                                                                             |
| **Dept. Coord.**   | Company                                                        | FRONTEND ONLY         | EXISTS                                     | NOT INTEGRATED       | Hardcoded companies                                                                         |
| **Dept. Coord.**   | Calendar                                                       | NEEDS INVESTIGATION   | COMPLETE                                   | NEEDS INVESTIGATION  | —                                                                                           |
| **Dept. Coord.**   | Settings                                                       | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Pure UI                                                                                     |
| **Dept. Coord.**   | Results                                                        | NEEDS INVESTIGATION   | COMPLETE                                   | NEEDS INVESTIGATION  | —                                                                                           |
| **Dept. Coord.**   | Offer Letters                                                  | FRONTEND ONLY         | EXISTS (OfferLetter model/view)            | NOT INTEGRATED       | Dept coordinator should see students' offer letters; not connected                          |
| **Dept. Coord.**   | Student Details                                                | FRONTEND ONLY         | EXISTS                                     | NOT INTEGRATED       | Hardcoded student array (same as CC)                                                        |
| **Dept. Coord.**   | Notifications                                                  | NEEDS INVESTIGATION   | COMPLETE                                   | NEEDS INVESTIGATION  | —                                                                                           |
| **Student**        | Overview                                                       | FRONTEND ONLY         | EXISTS (multiple)                          | NOT INTEGRATED       | All stats hardcoded                                                                         |
| **Student**        | Company Registration                                           | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Fetches eligible drives; apply works; but auth token issues via `apiClient`                 |
| **Student**        | Offer Letters                                                  | PARTIALLY IMPLEMENTED | COMPLETE                                   | BROKEN               | Uses raw `axios` — no auth token sent; will return 401                                      |
| **Student**        | Internship                                                     | PARTIALLY IMPLEMENTED | COMPLETE                                   | BROKEN               | Uses raw `axios` — no auth token sent; will return 401                                      |
| **Student**        | Certification                                                  | PARTIALLY IMPLEMENTED | COMPLETE                                   | BROKEN               | Uses raw `axios` — no auth token sent; will return 401                                      |
| **Student**        | Projects                                                       | PARTIALLY IMPLEMENTED | COMPLETE                                   | BROKEN               | Uses raw `axios` + uses PUT not PATCH + no auth                                             |
| **Student**        | Feedback                                                       | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Collects feedback locally only; no Feedback model/endpoint                                  |
| **Student**        | Profile                                                        | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | GET/PATCH profile works; profile image not persisted (only local preview)                   |
| **Student**        | Calendar                                                       | PARTIALLY IMPLEMENTED | COMPLETE                                   | BROKEN               | Uses raw `axios` + hardcoded college ID filter                                              |
| **Student**        | Resume Builder                                                 | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Fully client-side; no persistence                                                           |
| **Student**        | Notifications                                                  | COMPLETE              | COMPLETE                                   | INTEGRATED           | List + mark-read wired                                                                      |
| **Student**        | First Time Login                                               | COMPLETE              | COMPLETE                                   | INTEGRATED           | Multi-step wizard submits to `/api/students/complete-profile/`                              |
| **Volunteer**      | Overview                                                       | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Fetches volunteer profile; display needs verification                                       |
| **Volunteer**      | Company (Drive info)                                           | PARTIALLY IMPLEMENTED | COMPLETE                                   | PARTIALLY INTEGRATED | Uses volunteer profile data                                                                 |
| **Volunteer**      | History                                                        | NEEDS INVESTIGATION   | PARTIAL                                    | NEEDS INVESTIGATION  | —                                                                                           |
| **Volunteer**      | Calendar                                                       | NEEDS INVESTIGATION   | COMPLETE                                   | NEEDS INVESTIGATION  | —                                                                                           |
| **Volunteer**      | Settings                                                       | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Pure UI                                                                                     |
| **Volunteer**      | Notifications                                                  | COMPLETE              | COMPLETE                                   | INTEGRATED           | Volunteer filtered by recipient records                                                     |
| **Public**         | Login                                                          | COMPLETE              | COMPLETE                                   | INTEGRATED           | JWT login + role-based redirect + is_verified check                                         |
| **Public**         | Signup form                                                    | FRONTEND ONLY         | NOT IMPLEMENTED                            | NOT INTEGRATED       | Sign-up form renders but calls login endpoint; student accounts are admin-created           |
| **Public**         | Landing, FAQ, Pricing, Docs, About, Contact, Services, Privacy | FRONTEND ONLY         | NOT APPLICABLE                             | NOT APPLICABLE       | Static marketing pages                                                                      |

---

## 4. Existing Backend Inventory

### Authentication Endpoints

| Method | Route                | Purpose                            | Auth Required | Permission           | Status      |
| ------ | -------------------- | ---------------------------------- | ------------- | -------------------- | ----------- |
| POST   | `/api/auth/login/`   | Login, return JWT pair + user info | None          | AllowAny             | ✅ COMPLETE |
| POST   | `/api/auth/logout/`  | Blacklist refresh token            | None          | AllowAny             | ✅ COMPLETE |
| POST   | `/api/auth/refresh/` | Refresh access token               | None          | AllowAny (SimpleJWT) | ✅ COMPLETE |

### Student Endpoints

| Method | Route                             | Purpose                                              | Permission | Status      |
| ------ | --------------------------------- | ---------------------------------------------------- | ---------- | ----------- |
| GET    | `/api/students/`                  | List students (admin-scoped, filterable)             | IsAdmin    | ✅ COMPLETE |
| POST   | `/api/students/`                  | Create student (admin creates, sets random password) | IsAdmin    | ✅ COMPLETE |
| GET    | `/api/students/{id}/`             | Student detail with nested data                      | IsAdmin    | ✅ COMPLETE |
| PATCH  | `/api/students/{id}/`             | Update student                                       | IsAdmin    | ✅ COMPLETE |
| DELETE | `/api/students/{id}/`             | Delete student + user                                | IsAdmin    | ✅ COMPLETE |
| GET    | `/api/students/stats/`            | Aggregate stats                                      | IsAdmin    | ✅ COMPLETE |
| POST   | `/api/students/import/`           | Bulk import from JSON rows                           | IsAdmin    | ✅ COMPLETE |
| GET    | `/api/students/complete-profile/` | Student self-profile read                            | IsStudent  | ✅ COMPLETE |
| PATCH  | `/api/students/complete-profile/` | Student self-profile update + verify                 | IsStudent  | ✅ COMPLETE |

### Company Endpoints

| Method | Route                                        | Purpose              | Permission     | Status      |
| ------ | -------------------------------------------- | -------------------- | -------------- | ----------- |
| GET    | `/api/companies/`                            | List companies       | IsAdminOrStaff | ✅ COMPLETE |
| POST   | `/api/companies/`                            | Create company drive | IsAdminOrStaff | ✅ COMPLETE |
| GET    | `/api/companies/{id}/`                       | Company detail       | IsAdminOrStaff | ✅ COMPLETE |
| PATCH  | `/api/companies/{id}/`                       | Update company       | IsAdminOrStaff | ✅ COMPLETE |
| DELETE | `/api/companies/{id}/`                       | Delete company       | IsAdminOrStaff | ✅ COMPLETE |
| GET    | `/api/companies/dashboard-stats/`            | Aggregate stats      | IsAdminOrStaff | ✅ COMPLETE |
| POST   | `/api/companies/{id}/upload-file/`           | Upload company files | IsAdminOrStaff | ✅ COMPLETE |
| DELETE | `/api/companies/{id}/delete-file/{file_id}/` | Delete company file  | IsAdminOrStaff | ✅ COMPLETE |

### Student Company Drive Endpoints

| Method | Route                                           | Purpose                         | Permission | Status      |
| ------ | ----------------------------------------------- | ------------------------------- | ---------- | ----------- |
| GET    | `/api/student/company-drives/`                  | Eligibility-filtered drive list | IsStudent  | ✅ COMPLETE |
| GET    | `/api/student/company-drives/{id}/eligibility/` | Check single drive eligibility  | IsStudent  | ✅ COMPLETE |
| POST   | `/api/student/company-drives/{id}/apply/`       | Apply for drive                 | IsStudent  | ✅ COMPLETE |

### Drive Results Endpoints

| Method | Route                                        | Purpose                                 | Permission            | Status      |
| ------ | -------------------------------------------- | --------------------------------------- | --------------------- | ----------- |
| GET    | `/api/drive-applications/`                   | List applications (admin/staff scoped)  | IsAdminOrStaffResults | ✅ COMPLETE |
| GET    | `/api/drive-applications/{id}/`              | Application detail                      | IsAdminOrStaffResults | ✅ COMPLETE |
| PATCH  | `/api/drive-applications/{id}/round-result/` | Record round pass/fail                  | IsAdmin               | ✅ COMPLETE |
| PATCH  | `/api/drive-applications/{id}/decision/`     | Set final outcome                       | IsAdmin               | ✅ COMPLETE |
| GET    | `/api/drive-rounds/`                         | List rounds (filterable by company)     | IsAdmin               | ✅ COMPLETE |
| POST   | `/api/drive-rounds/`                         | Create drive round                      | IsAdmin               | ✅ COMPLETE |
| DELETE | `/api/drive-rounds/{id}/`                    | Delete round (blocked if results exist) | IsAdmin               | ✅ COMPLETE |

### Student Profile Data Endpoints (Student-only)

| Method                | Route                             | Purpose                    | Permission | Status      |
| --------------------- | --------------------------------- | -------------------------- | ---------- | ----------- |
| GET/POST/PATCH/DELETE | `/api/internships/` + `/{id}/`    | Student internship CRUD    | IsStudent  | ✅ COMPLETE |
| GET/POST/PATCH/DELETE | `/api/certifications/` + `/{id}/` | Student certification CRUD | IsStudent  | ✅ COMPLETE |
| GET/POST/PATCH/DELETE | `/api/offer-letters/` + `/{id}/`  | Student offer letter CRUD  | IsStudent  | ✅ COMPLETE |
| GET/POST/PATCH/DELETE | `/api/projects/` + `/{id}/`       | Student project CRUD       | IsStudent  | ✅ COMPLETE |

### Staff & Volunteer Endpoints

| Method | Route                   | Purpose                              | Permission  | Status      |
| ------ | ----------------------- | ------------------------------------ | ----------- | ----------- |
| GET    | `/api/staff/`           | List staff (admin-scoped)            | IsAdmin     | ✅ COMPLETE |
| POST   | `/api/staff/`           | Create staff member + user           | IsAdmin     | ✅ COMPLETE |
| PATCH  | `/api/staff/{id}/`      | Update staff                         | IsAdmin     | ✅ COMPLETE |
| DELETE | `/api/staff/{id}/`      | Delete staff                         | IsAdmin     | ✅ COMPLETE |
| GET    | `/api/volunteers/`      | List volunteers                      | IsAdmin     | ✅ COMPLETE |
| POST   | `/api/volunteers/`      | Create volunteer + user              | IsAdmin     | ✅ COMPLETE |
| PATCH  | `/api/volunteers/{id}/` | Update volunteer                     | IsAdmin     | ✅ COMPLETE |
| DELETE | `/api/volunteers/{id}/` | Delete volunteer                     | IsAdmin     | ✅ COMPLETE |
| GET    | `/api/volunteer/me/`    | Volunteer self + assigned drive data | IsVolunteer | ✅ COMPLETE |

### Notifications Endpoints

| Method | Route                                | Purpose                                        | Permission      | Status      |
| ------ | ------------------------------------ | ---------------------------------------------- | --------------- | ----------- |
| GET    | `/api/notifications/`                | List (filtered by user type/college/dept/year) | IsAuthenticated | ✅ COMPLETE |
| POST   | `/api/notifications/`                | Create + fan-out to recipients                 | IsAdmin         | ✅ COMPLETE |
| DELETE | `/api/notifications/{id}/`           | Delete notification                            | IsAdmin         | ✅ COMPLETE |
| GET    | `/api/notifications/stats/`          | Aggregate counts by type                       | IsAdmin         | ✅ COMPLETE |
| POST   | `/api/notifications/{id}/mark_read/` | Mark notification as read                      | IsAuthenticated | ✅ COMPLETE |

### Calendar Endpoints

| Method | Route               | Purpose              | Permission       | Status      |
| ------ | ------------------- | -------------------- | ---------------- | ----------- |
| GET    | `/api/events/`      | List calendar events | IsCalendarReader | ✅ COMPLETE |
| POST   | `/api/events/`      | Create event         | IsAdmin (write)  | ✅ COMPLETE |
| PATCH  | `/api/events/{id}/` | Update event         | IsAdmin (write)  | ✅ COMPLETE |
| DELETE | `/api/events/{id}/` | Delete event         | IsAdmin (write)  | ✅ COMPLETE |

### Organization Endpoints

| Method | Route                    | Purpose                                  | Permission | Status      |
| ------ | ------------------------ | ---------------------------------------- | ---------- | ----------- |
| GET    | `/api/colleges/`         | List colleges (admin-scoped)             | IsAdmin    | ✅ COMPLETE |
| GET    | `/api/colleges/{id}/`    | College detail                           | IsAdmin    | ✅ COMPLETE |
| GET    | `/api/departments/`      | List departments (filterable by college) | IsAdmin    | ✅ COMPLETE |
| GET    | `/api/departments/{id}/` | Department detail                        | IsAdmin    | ✅ COMPLETE |

### Missing / Non-existent Backend

The following are missing entirely:

- **College/Department CREATE/UPDATE/DELETE** — no write endpoints for org management
- **User profile update** (password change, profile image, name) — for staff, students, volunteers via their own dashboards
- **Feedback / Drive Ratings** — no model, no endpoint
- **Resume persistence** — no model, no endpoint
- **Admin dashboard aggregate stats** — `/companies/dashboard-stats/` exists but no endpoint aggregating students + companies + staff + placements together
- **Student placement summary** (how many students placed across all drives) — no endpoint
- **College Coordinator student list** — no dedicated read endpoint scoped to CC's college for students
- **Department Coordinator offer letter view** — no DC-scoped endpoint for student offer letters
- **Password reset / forgot password flow** — not implemented
- **Volunteer settings / profile update** — no endpoint
- **Student first-login image upload** — the profile image upload in `FirstTimeLogin.jsx` stores image only as local base64, never sends to backend

---

## 5. Database and Data Flow

### Core Entity Relationships

```
User (AbstractUser)
 ├── Student (1:1 user) → College, Department
 │    ├── PastQualification (many)
 │    ├── SemesterResult (many)
 │    ├── CodingPlatform (many)
 │    ├── Achievement (many)
 │    ├── Internship (many)
 │    ├── Certification (many)
 │    ├── Project (many)
 │    ├── OfferLetter (many) → Company (optional FK)
 │    └── DriveApplication (many) → Company
 │         └── ApplicationRoundResult (many) → DriveRound
 ├── Staff (1:1 user) → College, Department(optional)
 └── Volunteer (1:1 user) → Company drive (optional FK)

College
 └── Department (many) → College

Company (Drive)
 ├── DriveApplication (many) → Student
 ├── DriveRound (many)
 ├── CompanyFile (many)
 ├── CalendarEvent (many, optional)
 └── OfferLetter (many, optional)

Notification
 └── NotificationRecipient (many) → User
```

### Cross-Dashboard Data Flow

```
ADMIN creates Company Drive
    → Students see it in /studentdashboard/companyregistration (filtered by eligibility)
    → Students apply → DriveApplication created
    → ADMIN/CC sees applications in /api/drive-applications/
    → ADMIN records round results → ApplicationRoundResult created
    → ADMIN sets final decision (outcome = placement/internship/not_selected)
    → CC and DC can view filtered results

ADMIN creates Notification
    → NotificationRecipient rows fan-out to matching students + volunteers
    → Students and volunteers see it in their notification pages
    → Mark-read updates NotificationRecipient.is_read

ADMIN creates CalendarEvent
    → Students, CC, DC, Volunteers can read events (filtered by target_colleges etc.)

ADMIN creates Staff (CC or DC)
    → CC/DC can log in and access their respective dashboard
    → CC/DC can view students at their college/department
    → DriveApplication queries are scoped by Staff.college_id or Staff.department_id

ADMIN creates Student
    → Student receives account (random password assigned at creation)
    → Student logs in → redirected to /firstlogin (is_verified = false)
    → Student completes profile → is_verified = true → redirected to /studentdashboard

ADMIN creates Volunteer
    → Assigns a Company drive FK
    → Volunteer logs in, sees their assigned drive data
    → Volunteer can view applicants for that drive
```

### Source of Truth per Entity

| Entity                   | Source of Truth | Created By            | Consumed By                         |
| ------------------------ | --------------- | --------------------- | ----------------------------------- |
| Company Drive            | Backend DB      | Admin                 | Admin, CC, DC, Students, Volunteers |
| Drive Application        | Backend DB      | Student (self-apply)  | Admin, CC, DC, Volunteer            |
| Application Round Result | Backend DB      | Admin                 | Admin, CC, DC                       |
| Student                  | Backend DB      | Admin                 | Student self, Admin, CC, DC         |
| Staff                    | Backend DB      | Admin                 | Admin, Staff (login only)           |
| Volunteer                | Backend DB      | Admin                 | Admin, Volunteer (self)             |
| Notification             | Backend DB      | Admin                 | All roles via NotificationRecipient |
| Calendar Event           | Backend DB      | Admin                 | All roles                           |
| Offer Letter             | Backend DB      | Student (self-upload) | Student, DC (view)                  |
| Internship               | Backend DB      | Student (self-upload) | Student                             |
| Certification            | Backend DB      | Student (self-upload) | Student                             |
| Project                  | Backend DB      | Student (self-create) | Student                             |
| Feedback                 | NOWHERE         | Student (UI only)     | NOBODY — not persisted              |

### Key Business Logic Flow (Mermaid)

```mermaid
flowchart TD
    A[Admin creates Company Drive] --> B[Drive marked: registration_status=open]
    B --> C{Student visits /companyregistration}
    C --> D[Backend checks eligibility via StudentCompanyDriveViewSet.list]
    D --> E{Eligible?}
    E -- No --> F[Drive not shown to student]
    E -- Yes --> G[Student sees drive with has_applied annotation]
    G --> H[Student clicks Apply]
    H --> I[POST /student/company-drives/{id}/apply/]
    I --> J[DriveApplication created with outcome=pending]
    J --> K[Company.total_registered incremented atomically]
    K --> L[Admin opens Results page]
    L --> M[Fetches DriveApplications filtered by company]
    M --> N[Admin creates DriveRound for company]
    N --> O[Admin records round results per application]
    O --> P{All rounds passed?}
    P -- Yes --> Q[Admin sets decision = placement or internship]
    P -- No --> R[Admin sets decision = not_selected]
    Q --> S[DriveApplication.outcome updated, finalized_by + finalized_at set]
    R --> S
    S --> T[CC/DC can see updated results filtered by their college/dept]
```

---

## 6. Missing Functionality

### A. Working Functionality (Confirmed or Strongly Likely)

1. JWT login/logout with role-based redirect
2. Student first-time profile completion wizard (complete-profile endpoint)
3. Admin Staff CRUD (create, list, update, delete with User creation)
4. Admin Volunteer CRUD (create, list, update, delete with User creation)
5. Admin Student CRUD (create, list, search, update, delete, bulk import)
6. Admin Student Details view (search + nested profile view)
7. Admin Company drive CRUD (add, edit, delete, file upload/delete)
8. Admin Notification create, list, delete, stats
9. Admin Drive Application results (list, round results, final decision)
10. Admin Drive Round management
11. Student-side company drive listing (eligibility-filtered)
12. Student apply for drive
13. Student notification view + mark-read
14. Volunteer profile + assigned drive data fetch
15. Volunteer notification view
16. CC notification view

### B. Partially Working Functionality

1. Admin Calendar: fetches and creates events but uses raw `axios` without auth — will silently fail in production
2. Student Company view: wired to backend but `has_applied` annotation display needs verification
3. Admin Results page: wired to real data; round recording and decisions work, but theme state uses local `useState("light")` not ThemeContext
4. Student Profile view: GET/PATCH works; profile image is local-only
5. Volunteer Overview: fetches profile data; UI rendering of `applicants` array needs verification

### C. Frontend-Only (No Persistence)

1. Admin Overview — entirely hardcoded statistics and company/placement data
2. Admin Company Drives list — hardcoded company cards
3. Admin Drive Overview — hardcoded drive data
4. Admin Settings — pure UI
5. College Coordinator Overview — hardcoded
6. College Coordinator Student Details — hardcoded student array
7. College Coordinator Company — hardcoded company cards
8. College Coordinator Settings — pure UI
9. Department Coordinator Overview — hardcoded
10. Department Coordinator Company — hardcoded
11. Department Coordinator Student Details — hardcoded student array (identical to CC)
12. Department Coordinator Offer Letters — hardcoded
13. Department Coordinator Settings — pure UI
14. Student Overview — hardcoded placement/internship counts
15. Student Feedback — feedback collected but never sent to backend
16. Student Resume Builder — client-side only

### D. Broken Integrations (Will Fail at Runtime)

1. **Student Internship CRUD** — `internshipApi.js` uses raw `axios` with no auth header → 401
2. **Student Certification CRUD** — `certificationApi.js` uses raw `axios` with no auth header → 401
3. **Student Offer Letter CRUD** — `OfferletterApi.js` uses raw `axios` with no auth header → 401
4. **Student Project CRUD** — `projectApi.js` uses raw `axios` with no auth header + uses `PUT` → 401 / 405
5. **Student Calendar** — `calenderApi.js` uses raw `axios` without auth header → 401 + hardcoded college ID filter
6. **Admin Calendar** — same `calenderApi.js` issue → 401

### E. Missing Backend Functionality (No Implementation)

1. **College/Department management** — no CREATE/UPDATE/DELETE endpoints for College and Department models. Admin has no way to add new colleges or departments through the UI
2. **User profile updates** — staff, volunteers, admins have no way to change their password, name, or profile image through any API
3. **Feedback model and API** — `PlacementFeedbackSystem` collects ratings and notes but there is no backend storage
4. **Resume persistence** — resume data has no model or storage endpoint
5. **Student placement status** — no aggregated endpoint showing a student's placement history across all drives
6. **Admin overview aggregated stats API** — no endpoint combining total students + companies + staff + overall placement rate into a single response
7. **Password reset / forgot password** — the "Forgot password?" button on the login page is non-functional
8. **Student profile image upload** — backend `User.profile_image` field exists but no endpoint to update it
9. **Volunteer settings/profile update** — no endpoint for volunteer to update their profile
10. **Staff Permissions page** — `StaffPermission.jsx` exists but has no route in `App.jsx` and no backend
11. **Pagination** — `NotificationViewSet` has `PageNumberPagination` but other list endpoints (companies, students, staff, volunteers) return all records unbounded
12. **Search/filter on company drives** — `GET /api/companies/` accepts no search/filter query params in the view
13. **CC/DC scoped student list endpoint** — `CollegeViewSet` and `DepartmentViewSet` are read-only but there is no endpoint for CC to list all students at their college

### F. Bugs and Architectural Problems

1. **No global auth/user context** — every component reads from `localStorage`/`sessionStorage` independently. No token refresh interceptor. If the access token expires during a session, all API calls silently fail with 401.
2. **No token refresh interceptor** — `client.js` has no response interceptor to call `/auth/refresh/` on 401 and retry. Users are silently logged out.
3. **Sign-up form is a dead UI** — the sign-up form (`renderSignUpForm`) is fully rendered and accessible via `navigate("signup")` but submits to the login endpoint and would error. Student accounts are only admin-created; this form should not exist or should be clearly labeled "account creation not available."
4. **`companyFromApi` import inconsistency** — `AddCompany.jsx` imports from `companyApi` but `companyAPI.js` has two export forms (`companyApi` default and named exports). Some components import from `companyAPI` (capital), others from `companyApi` (lowercase). There may be case-sensitivity issues on Linux/production.
5. **`comms_views.py` is empty** — imported in `views/__init__.py` but file has no code
6. **`StaffPermission.jsx`** — file exists under `AdminDashboard/Staff/` but is never routed or imported anywhere
7. **Admin dashboard top-bar shows hardcoded "User Name / user@internhub.com"** — user data from `localStorage` is never read and displayed in the top-bar
8. **Admin Results page uses `useState("light")` for theme** — ignores the global `ThemeContext`, so it won't respond to theme toggle
9. **Calendar components across all dashboards** — calendarApi uses hardcoded `http://127.0.0.1:8000/api` base URL, not `import.meta.env.VITE_API_BASE_URL`
10. **`DEV_HARDCODED_STUDENT_COLLEGE_ID = 4`** — hardcoded in `StudentCalendar.jsx`. Must be replaced with the authenticated student's actual college ID
11. **`projectApi.js` uses `PUT`** — DRF `ModelViewSet` does not register a `PUT` route by default on partial updates. Should use `PATCH`
12. **Logout uses raw `fetch()`** — `AdminDash.jsx` calls logout with a hardcoded `http://127.0.0.1:8000/api/auth/logout/` URL using raw `fetch()`, not `apiClient`
13. **`notification_views.py` is outside the `views/` directory** — it lives at `api/notification_views.py` and is not imported from `api/views/__init__.py` cleanly (imported directly in `api/urls.py`). The import in `views/__init__.py` says `from ..notification_views import NotificationViewSet` which works but is inconsistent
14. **`comms_serializers.py` is empty** — no communication serializers despite the file existing
15. **Font injection via `document.createElement`** — multiple components inject Google Fonts via imperative `document.createElement("style")` on every render. This is a React anti-pattern that creates duplicate style tags

---

## 7. Security and Performance Audit

### Security Findings

| Severity    | Issue                                                                                                                                                                                                           | Location             | Recommendation                                                                                                                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 🔴 CRITICAL | Cloudinary `API_SECRET` stored in `.env` and `.env` is not in `.gitignore` list (or if it is, the file is committed)                                                                                            | Backend/.env         | Rotate credentials. Add `.env` to `.gitignore`. Use environment variables in deployment. Never commit secrets.                                                                                   |
| 🔴 CRITICAL | Database password stored in `.env` in plaintext with no `.gitignore`                                                                                                                                            | Backend/.env         | Same as above                                                                                                                                                                                    |
| 🔴 HIGH     | No token refresh interceptor — 401 responses are not automatically retried with a refreshed token, leaving sessions silently broken                                                                             | `client.js`          | Add Axios response interceptor: on 401, call `/auth/refresh/`, retry original request. On second failure, redirect to `/login`.                                                                  |
| 🟠 HIGH     | `ProtectedRoute` only checks `localStorage`/`sessionStorage` for access token presence, never validates token expiry or signature on the client                                                                 | `App.jsx`            | Use token expiry check (decode JWT) in `ProtectedRoute`. Always enforce server-side authorization (backend already does this correctly).                                                         |
| 🟠 HIGH     | No CSRF protection for state-changing requests                                                                                                                                                                  | `settings.py`        | CSRF middleware is present but `corsheaders` with `CORS_ALLOWED_ORIGINS` and JWT (not cookies) means CSRF is not the main concern. However, verify cookie-based session endpoints are protected. |
| 🟡 MEDIUM   | `DEBUG` defaults to `False` in settings but the env fallback string check is correct. Verify in production that `DJANGO_DEBUG` is not set to true.                                                              | `settings.py`        | Document deployment checklist item                                                                                                                                                               |
| 🟡 MEDIUM   | `DJANGO_SECRET_KEY` has an insecure default (`'django-insecure-…'`) — if `.env` is missing in production this default is used                                                                                   | `settings.py`        | In production, raise an exception if `DJANGO_SECRET_KEY` is not set via environment                                                                                                              |
| 🟡 MEDIUM   | Student profile image upload in `FirstTimeLogin.jsx` stores image only as base64 in component state — the image is never sent to the backend. `User.profile_image` field exists on the model but is unreachable | `FirstTimeLogin.jsx` | Add image upload to `PATCH /api/students/complete-profile/` endpoint using `multipart/form-data`                                                                                                 |
| 🟡 MEDIUM   | `OrganizationViewSet` (colleges, departments) are `IsAdmin` only. CC/DC can't query their own college/department info                                                                                           | `org_views.py`       | Add a read permission for CC/DC to access their own college/department                                                                                                                           |
| 🟡 MEDIUM   | `fetchDepartments()` in `staffApi.js` is accessible to the admin frontend but `DepartmentViewSet` is `IsAdmin`. This is correct but CC/DC lookup of their department has no endpoint                            | `org_views.py`       | Add a self-info endpoint for staff                                                                                                                                                               |
| 🟢 LOW      | No rate limiting on login endpoint — brute-force possible                                                                                                                                                       | `auth_views.py`      | Add `django-ratelimit` or `django-axes` for login protection in production                                                                                                                       |
| 🟢 LOW      | Error responses in `LoginView` are identical for "user not found" and "wrong password" — this is intentional and correct                                                                                        | `auth_views.py`      | Good practice, keep as-is                                                                                                                                                                        |
| 🟢 LOW      | `AllowAny` on `LogoutView` means anyone can blacklist any refresh token they know                                                                                                                               | `auth_views.py`      | Acceptable; no information is leaked. Keep as-is.                                                                                                                                                |

### Performance Findings

| Issue                                                                            | Location                      | Recommendation                                                          |
| -------------------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------- |
| No pagination on company list                                                    | `company_views.py`            | Add `PageNumberPagination`                                              |
| No pagination on student list                                                    | `admin_student_views.py`      | Add `PageNumberPagination` (already has search/filter)                  |
| No pagination on staff list                                                      | `staff_views.py`              | Add `PageNumberPagination`                                              |
| Notification filter iterates all notifications in Python                         | `notification_views.py`       | Move college/dept/year matching into a database query using `Q` objects |
| `NotificationCreateSerializer` iterates all students in Python for fan-out       | `notification_serializers.py` | Use database filtering for recipient matching                           |
| No `select_related`/`prefetch_related` on some viewsets                          | Various                       | Audit N+1 queries: `VolunteerViewSet`, `CalendarEventViewSet`           |
| Font injection on every render                                                   | Multiple components           | Move to `index.css` or a single `<link>` in `index.html`                |
| No code splitting or lazy loading                                                | `App.jsx`                     | Use `React.lazy()` + `Suspense` for dashboard route chunks              |
| `StudentCompanyDriveViewSet.list` checks eligibility in Python for every company | `company_views.py`            | For large datasets, consider pre-computing eligibility or batching      |

### Database Design Concerns

| Issue                                                                                                                                                           | Recommendation                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `placed_student_prn` and `internship_selected_prn` on `Company` are plain `TextField` storing comma-separated PRNs                                              | These should be derived from `DriveApplication.outcome` rather than stored as denormalized text          |
| `Company` model has 50+ fields, many of which are college-specific selection counts (pccoe*\*, pccoer*\*, etc.) — tightly coupled to specific institution names | These should be a separate `CollegeSelectionResult` model keyed to `(Company, College)` for scalability  |
| `Volunteer.drive` is a nullable FK to `Company` — one volunteer can only be assigned to one drive                                                               | Acceptable for current design; note this if multi-drive volunteers are needed                            |
| No `audit_log` table                                                                                                                                            | For sensitive admin operations (deleting students, changing staff status), an audit trail is recommended |
| `DriveApplication` is ordered by `-created_at` in Meta but most queries sort by student PRN                                                                     | Add index on `(company, student)` — the unique constraint provides this index                            |

---

## 8. Phased Implementation Plan

### Phase 1: Foundation Fixes — Auth, API Client, and Dev Environment

**Objective:** Fix the broken foundation that blocks all subsequent integration work.

**Scope:** `client.js`, `App.jsx`, `Auth.jsx`, deployment config

**Existing code to reuse:** `client.js` structure, `apiClient` instance

**Frontend changes required:**

1. Add Axios **response interceptor** in `client.js`: on 401, call `POST /api/auth/refresh/` with stored refresh token, store new access token, retry original request. On second 401 or if refresh token is missing, clear storage and redirect to `/login`.
2. Create a **`AuthContext`** (`Utils/context/AuthContext.jsx`) that holds `{ user, accessToken, login, logout }`, reads initial state from storage, exposes the user object to all components.
3. Update `ProtectedRoute` in `App.jsx` to consume `AuthContext` instead of reading `localStorage` directly.
4. Update `Auth.jsx` login handler to call `AuthContext.login()`.
5. Remove the sign-up form from `Auth.jsx` (or disable the tab) since student accounts are admin-created.
6. Fix all API files that use raw `axios` to use `apiClient` instead: `internshipApi.js`, `certificationApi.js`, `OfferletterApi.js`, `projectApi.js`, `calenderApi.js`.
7. Replace hardcoded base URLs (`http://127.0.0.1:8000/api`) with `import.meta.env.VITE_API_BASE_URL` across all API files.
8. Fix `projectApi.js`: change `PUT` to `PATCH`.

**Backend changes required:**

1. Secure `.env` — verify it is in `.gitignore`.
2. Add `DJANGO_SECRET_KEY` validation: raise `ImproperlyConfigured` if key equals the insecure default in non-DEBUG mode.

**Database changes required:** None.

**Security considerations:** This phase directly resolves the broken auth chain.

**Testing requirements:** Login → verify token stored → access protected route → let token expire → verify silent refresh → logout → verify blacklisted token is rejected.

**Acceptance criteria:**

- All five dashboards load real data after login without 401 errors
- Expired access token auto-refreshes without user action
- Logout revokes refresh token
- Raw `axios` calls are eliminated from student API files

**Expected deliverables:** Patched `client.js`, new `AuthContext.jsx`, patched API files, updated `App.jsx`.

---

### Phase 2: Admin Dashboard Overview — Real Data

**Objective:** Replace hardcoded stats and tables in Admin Overview with real API data.

**Scope:** `AdminDashboard/Overview/Overview.jsx`

**Existing code to reuse:** `getDashboardStats()` in `companyAPI.js`, `fetchStudentStats()` in `studentsApi.js`, `fetchStaff()` in `staffApi.js`

**Frontend changes required:**

1. On mount, call `getDashboardStats()` → total companies, open drives, completed, total placements.
2. Call `fetchStudentStats()` → total students, active students.
3. Call `fetchStaff()` → count staff members.
4. Call `fetchCompanies()` → derive active drives for the "Active Drives" card.
5. Call `fetchDriveApplications()` → derive recent placements table.
6. Replace all `data.companies`, `data.placements`, `data.recentActivity` with real API data.
7. Add loading skeletons and error state.
8. Display logged-in user name from `AuthContext` in the top-bar (remove hardcoded "User Name").

**Backend changes required:**

1. Create a new `GET /api/admin/overview-stats/` endpoint that returns in a single query: `{ total_companies, open_drives, completed_drives, total_placements, total_students, active_students, total_staff }`.
   - Reuses `Company`, `Student`, `Staff` queries.
   - Requires `IsAdmin` permission.

**Database changes required:** None.

**Acceptance criteria:** All six stat cards show real database values. Active drives list shows real companies. Recent placements table shows real `DriveApplication` records with `outcome = placement`.

---

### Phase 3: Student Dashboard — Full API Integration

**Objective:** Connect all student feature pages to their existing backend endpoints.

**Scope:** Student Overview, Internship, Certification, OfferLetter, Project, Calendar, Profile

**Phase 1 is a prerequisite.**

**Frontend changes required:**

1. **Overview**: Build a `GET /api/student/overview/` call or aggregate data from multiple APIs: internship count, certification count, project count, applied drives count, offer letters count. Alternatively, call each respective endpoint and derive counts.
2. **Internship**: Replace `internshipApi.js` calls — now using `apiClient`. Add loading/error states.
3. **Certification**: Same fix.
4. **Offer Letters**: Same fix.
5. **Projects**: Same fix + change `updateProject` to use `PATCH`.
6. **Calendar**: Replace `calenderApi.js` to use `apiClient`. Remove hardcoded `DEV_HARDCODED_STUDENT_COLLEGE_ID`. Use college ID from `AuthContext.user` or from student profile.
7. **Profile**: Profile image — send image file in `multipart/form-data` to backend.

**Backend changes required:**

1. Add a `GET /api/student/overview-stats/` endpoint (or use `complete-profile` GET + aggregation): returns count of internships, certifications, projects, offer letters, applied drives for the authenticated student.
2. Update `StudentProfileCompleteView.patch()` to handle `profile_image` file upload and save to `User.profile_image`.

**Database changes required:** None.

**Security considerations:** Every student endpoint already uses `IsStudent` permission and scopes to `request.user`. Verify no IDOR is possible via IDs.

**Acceptance criteria:** All student pages load real data. CRUD operations persist to DB. Calendar shows only events relevant to the student's college. Profile image uploads successfully.

---

### Phase 4: Admin Dashboard — Company Drives List and Drive Overview

**Objective:** Connect `CompanyDrives.jsx` and `DriveOverview.jsx` to real backend data.

**Scope:** `AdminDashboard/Company/CompanyDrives.jsx`, `DriveOverview.jsx`

**Frontend changes required:**

1. **Company Drives list**: Fetch from `GET /api/companies/` using `fetchCompanies()`. Display real company cards. Add search and filter.
2. **Drive Overview**: This page appears to show per-drive details including registered students and round management. Connect to `GET /api/companies/{id}/`, `GET /api/drive-applications/?company={id}`, `GET /api/drive-rounds/?company={id}`.
3. Navigation from Drive list → Drive Overview should pass company ID via route params or URL query.

**Backend changes required:**

1. Add query parameter filtering on `GET /api/companies/`: `?search=`, `?registration_status=`, `?drive_completed=`, `?year=`.
2. Add ordering param: `?ordering=date`.

**Database changes required:** None (indexes already exist).

**Acceptance criteria:** Company drives list shows all real drives. Clicking a drive opens its real overview with real applicant data.

---

### Phase 5: College and Department Coordinator Dashboards — Full Integration

**Objective:** Connect all CC and DC pages to real backend data.

**Scope:** All CC and DC components.

**Frontend changes required:**

1. **CC Overview**: Build using a combination of `GET /api/drive-applications/` (filtered), `GET /api/companies/`, and student stats.
2. **CC Student Details**: Replace hardcoded array with `GET /api/students/?college={collegeId}` — the admin student endpoint already supports college filtering.
3. **CC Company**: Replace hardcoded data with `GET /api/companies/`.
4. **CC Calendar**: Wire to `GET /api/events/` via `apiClient`.
5. **CC Results**: Already calls `fetchDriveApplications()` — verify filtering by college works correctly.
6. **DC Overview**: Similar to CC Overview but filtered by department.
7. **DC Student Details**: `GET /api/students/?college={collegeId}&department={deptId}`.
8. **DC Company**: Same as CC Company.
9. **DC Offer Letters**: Build new view using a new backend endpoint (see backend changes).
10. **DC Results**: Wire to `GET /api/drive-applications/?department={deptId}` (see backend changes).
11. All settings pages: wire to user profile endpoints.

**Backend changes required:**

1. Extend `IsAdminOrStaff` permission on `AdminStudentViewSet` to also allow CC and DC to list students scoped to their college/department.
2. Alternatively, create a dedicated `StaffStudentViewSet` or add a staff action to `AdminStudentViewSet`.
3. Add `GET /api/staff/me/` endpoint returning the authenticated staff member's college/department info (needed by CC/DC to know their own scope).
4. Verify `DriveApplicationViewSet` correctly filters by college for CC and by college+department for DC.
5. Add endpoint or query param for DC to view offer letters of their department's students: `GET /api/offer-letters/?department={deptId}` — requires `IsAdminOrStaff` permission.

**Database changes required:** None.

**Acceptance criteria:** CC sees only their college's students, results, and drives. DC sees only their department's data. No cross-contamination between coordinators.

---

### Phase 6: Volunteer Dashboard — Full Integration

**Objective:** Verify and complete volunteer dashboard integration.

**Scope:** Volunteer Overview, Company view, Calendar, History, Settings.

**Frontend changes required:**

1. **Overview**: Verify `fetchVolunteerProfile()` data maps correctly to all UI elements (drive details, applicant list).
2. **Company view**: Verify same.
3. **History**: Determine what "history" means for a volunteer — previous drives assigned? Needs design clarification. If showing completed drives, build from volunteer's assigned company data.
4. **Calendar**: Wire via `apiClient`.
5. **Settings**: Wire to a volunteer profile update endpoint.

**Backend changes required:**

1. Add `PATCH /api/volunteer/me/` endpoint for volunteer to update their own profile (name, phone, password).

**Database changes required:** None.

---

### Phase 7: College and Department Management (Admin)

**Objective:** Allow admins to create and manage colleges and departments through the UI.

**Scope:** New admin pages for college/department management.

**Frontend changes required:**

1. Add two new admin routes: `/admindashboard/colleges` and `/admindashboard/departments`.
2. Build college CRUD UI (list + create + edit + delete).
3. Build department CRUD UI (list + create + edit + delete, filtered by college).
4. Add "Colleges" link to admin sidebar.

**Backend changes required:**

1. Upgrade `CollegeViewSet` from `ReadOnlyModelViewSet` to `ModelViewSet` with `IsAdmin` permission for write operations.
2. Upgrade `DepartmentViewSet` similarly.
3. Add serializers with CREATE/UPDATE validation (unique code, college-dept relationship).

**Database changes required:** None (models already have unique constraints and proper FK).

---

### Phase 8: User Profile and Password Management

**Objective:** Allow all roles to update their own profile and change their password.

**Scope:** Settings pages across all five dashboards.

**Frontend changes required:**

1. All settings pages: wire "Save Profile" and "Change Password" buttons to backend.
2. Admin settings: update admin's own User record.
3. Display actual logged-in user's name and email in admin sidebar top-bar.

**Backend changes required:**

1. Create `GET/PATCH /api/auth/me/` endpoint (or `auth/profile/`): returns and updates the authenticated user's own profile (name, email, phone, profile image).
2. Create `POST /api/auth/change-password/` endpoint: validates old password, sets new password.
3. For student profile image: integrate into `StudentProfileCompleteView` or create a dedicated upload endpoint.

**Security considerations:** Verify that `change-password` requires current password and applies Django's password validators.

---

### Phase 9: Student Dashboard — Feedback, Resume Persistence, and Overview Stats

**Objective:** Backend-persist feedback and resume; build real student overview stats.

**Scope:** `StudentDashboard/Feedback.jsx`, `ResumeBuilder/*`, `StudentDashboard/Overview.jsx`

**Frontend changes required:**

1. **Feedback**: After user submits, call `POST /api/feedback/` with company ID, rating, and form data.
2. **Resume Builder**: On save, call `POST /api/resumes/` with the resume JSON payload. On load, call `GET /api/resumes/` to restore saved data.
3. **Student Overview**: Build stats panel from real API data (applied drives, placed status, offer letters count).

**Backend changes required:**

1. Create `Feedback` model: `student` FK, `company` FK (or company name), `rating` (int 1–5), `rounds_info`, `additional_comments`, timestamps.
2. Create `FeedbackViewSet` with `IsStudent` permission: list own feedback, create new.
3. Create `Resume` model: `student` FK (OneToOne), `resume_data` JSON field, `template_name`, timestamps.
4. Create `ResumeViewSet` with `IsStudent`: get own resume, create/update.
5. Create `GET /api/student/overview-stats/` returning aggregated counts for the authenticated student.

**Database changes required:** Two new tables: `feedback`, `resumes`.

---

### Phase 10: Security Hardening and Production Readiness

**Objective:** Harden all security gaps before production deployment.

**Frontend changes required:**

1. Remove all hardcoded `http://127.0.0.1:8000` URLs — use env variable exclusively.
2. Move all Google Font imports to `index.html` or `index.css` (remove `document.createElement` anti-pattern).
3. Add global error boundary.
4. Implement proper empty states for all list pages.
5. Ensure session expiry redirects to `/login` gracefully.

**Backend changes required:**

1. Add `django-ratelimit` or `django-axes` for login rate limiting.
2. Add `WhiteNoise` or nginx static file serving for production.
3. Set `ALLOWED_HOSTS` correctly for production.
4. Set `SECURE_HSTS_SECONDS`, `SECURE_SSL_REDIRECT`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE` for HTTPS deployment.
5. Add `django.middleware.security.SecurityMiddleware` to run first.
6. Validate that `DJANGO_SECRET_KEY` is set in production env.
7. Configure proper `LOGGING` with structured log output.

**Database changes required:**

1. Add indexes for common query patterns (company registration status + date, student college+dept+year).
2. Review and add `VACUUM ANALYZE` to deployment checklist for PostgreSQL.

---

### Phase 11: Performance Optimization

**Objective:** Ensure the application performs well under load.

**Backend changes required:**

1. Add `PageNumberPagination` to all list endpoints: companies, students, staff, volunteers, drive applications.
2. Refactor `NotificationViewSet.get_queryset()` Python loop into a database query using `Q` objects with JSON field lookups or a dedicated filter method.
3. Refactor `NotificationCreateSerializer.create()` fan-out loop into a database-side batch approach for large student populations.
4. Add `select_related` / `prefetch_related` to `VolunteerViewSet` and `CalendarEventViewSet`.
5. Consider caching `GET /api/admin/overview-stats/` with a short TTL.

**Frontend changes required:**

1. Add `React.lazy()` + `Suspense` for all dashboard route chunks.
2. Memoize expensive computations (already partially done with `useMemo`).
3. Add debounced search inputs where missing.
4. Avoid duplicate API calls on re-render.

---

## 9. Testing Strategy

### Unit Testing

| Layer               | Framework                           | Coverage Targets                                              |
| ------------------- | ----------------------------------- | ------------------------------------------------------------- |
| Backend serializers | Django `TestCase` / `pytest-django` | Validation rules, `create`/`update` methods, permission logic |
| Backend views       | DRF `APIClient`                     | Each endpoint: 200/201/400/401/403/404 responses              |
| Frontend utilities  | Vitest                              | `companyToApi()`, `companyFromApi()`, `mapDriveApplication()` |

### API Testing

- For each endpoint in the inventory: test with valid input, invalid input, missing auth, wrong role, and boundary values.
- Key scenarios:
  - Login with wrong password → 401
  - Admin-only endpoint with student JWT → 403
  - Student apply for ineligible drive → 400 with reasons
  - Student apply twice for same drive → 200 (not 201), no duplicate application
  - Admin set placement decision before all rounds passed → 400

### Integration Testing

- Full login → dashboard load → data mutation cycle for each role.
- Admin creates company → student sees it → student applies → admin records round result → admin finalizes outcome → CC/DC see updated results.
- Admin creates notification → student sees it → student marks it read → read count increments.

### Database Testing

- Verify `UniqueConstraint` on `DriveApplication (company, student)` prevents duplicates.
- Verify `unique_together` on `SemesterResult (student, semester)` prevents duplicates.
- Verify cascade deletes: deleting a Student deletes their User, qualifications, results, etc.
- Test migration rollback.

### Authentication and Authorization Testing

For each role, test: access to own dashboard (200), access to another role's dashboard (403), access to unauthenticated endpoint (401).

| Role                   | Should Access                                                              | Should Not Access                         |
| ---------------------- | -------------------------------------------------------------------------- | ----------------------------------------- |
| admin                  | `/api/students/`, `/api/staff/`, `/api/companies/`                         | `/api/internships/` (IsStudent)           |
| student                | `/api/internships/`, `/api/offer-letters/`, `/api/student/company-drives/` | `/api/students/` (IsAdmin), `/api/staff/` |
| college_coordinator    | `/api/drive-applications/` (read-only, own college)                        | `/api/drive-applications/{id}/decision/`  |
| department_coordinator | `/api/drive-applications/` (read-only, own dept)                           | Anything requiring IsAdmin                |
| volunteer              | `/api/volunteer/me/`, `/api/notifications/` (own)                          | `/api/companies/` write operations        |

### End-to-End Testing

Recommended framework: Playwright or Cypress.

Minimum E2E scenarios:

1. Admin creates student → student logs in → completes profile → accesses dashboard
2. Admin creates company drive → student sees drive → student applies → admin records results
3. Admin broadcasts notification → student sees and reads it
4. Admin creates volunteer → volunteer logs in → sees assigned drive

### Security Testing

- Verify no JWT token is stored in `httpOnly` cookies (they are stored in `localStorage` — this is by design but document the XSS risk)
- Test IDOR: student A cannot access student B's internships via `GET /api/internships/{id}/`
- Test privilege escalation: student cannot access admin endpoints even with valid JWT

### Performance Testing

- Load test with 1000 concurrent requests on `GET /api/companies/` using k6 or Locust
- Measure response time for `GET /api/notifications/` with 10,000 notification rows
- Confirm pagination prevents full-table scans

---

## 10. Final Completion Checklist

### Authentication and Authorization

- [ ] JWT login functional for all five roles
- [ ] Token refresh interceptor implemented
- [ ] Logout blacklists refresh token
- [ ] `ProtectedRoute` uses `AuthContext`
- [ ] All dashboard routes protected by correct role
- [ ] Sign-up dead form removed or disabled
- [ ] Forgot password flow implemented

### Admin Dashboard

- [ ] Overview shows real stats (companies, students, staff, placements)
- [ ] Top-bar shows logged-in user's real name and email
- [ ] Company Details CRUD fully functional
- [ ] Company Drives list shows real data
- [ ] Drive Overview shows real per-drive data
- [ ] Results page correctly records round results and final decisions
- [ ] Staff CRUD fully functional
- [ ] Volunteer CRUD fully functional
- [ ] Add Students (single + bulk import) fully functional
- [ ] Student Details search and view fully functional
- [ ] Notifications create/list/delete/stats fully functional
- [ ] Calendar fetches and creates events (via `apiClient`)
- [ ] Settings page saves profile and changes password
- [ ] College/Department management pages exist and work

### College Coordinator Dashboard

- [ ] Overview shows real stats
- [ ] Student Details shows real students (scoped to CC's college)
- [ ] Company list shows real drives
- [ ] Results page shows real applications (scoped to CC's college)
- [ ] Notifications functional
- [ ] Calendar functional
- [ ] Settings saves profile

### Department Coordinator Dashboard

- [ ] Overview shows real stats
- [ ] Student Details shows real students (scoped to DC's department)
- [ ] Company list shows real drives
- [ ] Results page shows real applications (scoped to DC's department)
- [ ] Offer Letters shows real offer letters for department students
- [ ] Notifications functional
- [ ] Calendar functional
- [ ] Settings saves profile

### Student Dashboard

- [ ] Overview shows real stats (internship count, cert count, project count, applied drives, offer letters)
- [ ] Company Registration lists eligible drives, apply button works
- [ ] Offer Letters CRUD with file upload works
- [ ] Internship CRUD with file upload works
- [ ] Certification CRUD with file upload works
- [ ] Project CRUD works
- [ ] Feedback submits to backend
- [ ] Profile view shows real data; profile image uploads
- [ ] Calendar shows real events filtered by student's college
- [ ] Resume Builder saves and restores data
- [ ] Notifications functional
- [ ] First-time login wizard completes and sets `is_verified = true`

### Volunteer Dashboard

- [ ] Overview shows real assigned drive info and applicant list
- [ ] Company page shows real assigned drive details
- [ ] History shows past activities
- [ ] Calendar functional
- [ ] Settings saves profile
- [ ] Notifications functional

### Backend

- [ ] No empty view/serializer files
- [ ] All student API files use `apiClient` (no raw `axios`)
- [ ] All hardcoded base URLs removed
- [ ] College/Department write endpoints created
- [ ] `PATCH /api/auth/me/` user profile update endpoint
- [ ] `POST /api/auth/change-password/` endpoint
- [ ] Feedback model and endpoint
- [ ] Resume model and endpoint
- [ ] Admin overview stats aggregate endpoint
- [ ] Student overview stats endpoint
- [ ] CC/DC scoped student list endpoint
- [ ] DC offer letter view endpoint
- [ ] Volunteer self-update endpoint
- [ ] Pagination on all list endpoints
- [ ] Notification filter moved to database query
- [ ] Rate limiting on login

### Security

- [ ] `.env` in `.gitignore` and not committed
- [ ] Cloudinary and DB credentials rotated
- [ ] `DJANGO_SECRET_KEY` validated in production
- [ ] Security headers configured for production
- [ ] HTTPS enforcement configured
- [ ] Token refresh interceptor handles expired sessions gracefully
- [ ] IDOR tested on all student-scoped endpoints

### Performance

- [ ] Pagination implemented on all list endpoints
- [ ] `React.lazy()` applied to all dashboard route chunks
- [ ] No N+1 query issues in heavily used endpoints
- [ ] Font imports moved to `index.html`

---

_End of Audit Document_  
_Total pages in codebase reviewed: 70+ source files across frontend and backend_  
_Implementation phases above are ordered by dependency — do not begin a phase until all prerequisites are confirmed complete._

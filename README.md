# JobTrack
hello
JobTrack is a responsive job-search workspace built with React, Vite, Express, and MongoDB. It supports individual accounts, private application tracking, interview scheduling, follow-up reminders, calendar and analytics views, preferences, profile management, and administrator account controls.

## Project overview

| Item | Details |
| --- | --- |
| Project | JobTrack — a personal job application and interview tracker |
| Primary users | Job seekers managing their own application pipeline; admins managing account access |
| Client | Responsive single-page application served by Vite during development |
| API | Express JSON REST API under `/api` |
| Database | MongoDB through Mongoose |

## Technologies

- **Frontend:** React 18, Vite 6, CSS, Axios, and Lucide React icons.
- **Backend:** Node.js, Express 4, Mongoose 8, and MongoDB.
- **Authentication:** MongoDB-backed opaque sessions in HttpOnly cookies; Node.js `crypto.scrypt` password hashing.
- **Email:** Nodemailer over configurable SMTP for password reset links.
- **Backend tests:** Node.js test runner, Supertest, and `mongodb-memory-server`.

## Architecture

The browser uses page components and Axios service modules to call the Express API. Express authenticates private requests from the session cookie; controllers derive the account ID from the session and apply owner filters before reading or changing private records. Mongoose persists users, applications (the existing `jobs` collection), interviews, reminders, and preferences. Admin routes are protected separately by the user role and return account metadata and application counts without job notes.

```mermaid
flowchart LR
  Browser[React pages and forms] --> Services[Axios service modules]
  Services --> API[Express REST API]
  API --> Session[MongoDB session and user checks]
  API --> Owner[Authentication and owner-scoped controllers]
  Owner --> DB[(MongoDB via Mongoose)]
  Admin[Admin-only routes] --> API
```

## Requirements

- Node.js 18 or later and npm
- MongoDB running on your machine, or a MongoDB connection string
- SMTP credentials only if you want password reset emails to be delivered

## Local setup

Run these commands from the repository root. Install dependencies for both apps:

```sh
npm --prefix backend install
npm --prefix frontend install
```

Create `backend/.env` by copying `backend/.env.example`, then edit it for your machine. On macOS or Linux:

```sh
cp backend/.env.example backend/.env
```

In PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
```

The sample file works with a local MongoDB using `mongodb://127.0.0.1:27017/jobtrack`. Make sure MongoDB is running before starting the API. For MongoDB Atlas or another database, replace `MONGODB_URI` with that connection string.

| Variable | What to set |
| --- | --- |
| `PORT` | API port; defaults to `5000` |
| `MONGODB_URI` | Local or hosted MongoDB connection string |
| `CLIENT_URL` | Frontend origin, normally `http://localhost:5173` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | SMTP server settings for password reset email |
| `SMTP_USER`, `SMTP_PASSWORD` | SMTP login credentials |
| `MAIL_FROM` | Sender address for reset emails |
| `BOOTSTRAP_ADMIN_EMAIL` | Existing account email used by the admin setup command |
| `LEGACY_DATA_OWNER_EMAIL` | Existing account email used only for the legacy data migration |

The frontend uses `http://localhost:5000/api` by default. If you change the API address, create `frontend/.env` and set `VITE_API_URL` to the full API base URL, for example `http://localhost:5000/api`. Keep real `.env` files and credentials private; `.gitignore` excludes them and keeps `.env.example` files tracked.

## Start locally

Start the backend and frontend in separate terminals from the repository root:

Terminal 1:

```sh
npm --prefix backend run dev
```

Terminal 2:

```sh
npm --prefix frontend run dev
```

Open [http://localhost:5173](http://localhost:5173). The API health endpoint is [http://localhost:5000/api/health](http://localhost:5000/api/health) and should return `{"status":"ok"}`. Register an account in the app to begin tracking applications.

If the browser shows a blank page or an API/CORS error, open the app using `http://localhost:5173` (not `127.0.0.1:5173`) so it matches the default `CLIENT_URL`. Check that MongoDB is running and that the backend terminal reports it is listening on port `5000`.

## Production build

Run the API with `npm --prefix backend start`. Build the frontend with:

```sh
npm --prefix frontend run build
```

The static frontend files are written to `frontend/dist`. Set `NODE_ENV=production` and use HTTPS in production so session cookies use the Secure flag. Configure `CLIENT_URL` to the deployed frontend origin.

## First administrator

Public registration always creates a normal user. Register the account that should administer this deployment, then set its email in `BOOTSTRAP_ADMIN_EMAIL` and run:

```sh
npm --prefix backend run bootstrap-admin
```

The command refuses to proceed if an active administrator already exists or the email has no account. Remove the bootstrap email from the environment after use. Administrator APIs cannot expose private application notes or descriptions. The last active administrator cannot be suspended or demoted.

## Existing unowned applications

Older JobTrack records may not have an owner. They are not visible to signed-in users until an operator explicitly assigns them to one existing account. Back up the database first, choose the intended account, set `LEGACY_DATA_OWNER_EMAIL` in the backend environment, and run:

```sh
npm --prefix backend run migrate:legacy-owner
```

The migration only assigns records with no owner, reports a count, and does not print record contents. Review the selected email and backup before running it; all matched legacy applications become private to that account.

## Features

- Dashboard with live totals, status distribution, and recent applications.
- Application list with CRUD, details, server-side search, status filtering, sorting, and pagination.
- Interviews with scheduling, rescheduling, completion, cancellation, recruiter details, and meeting links.
- Calendar timeline of application dates, interviews, and follow-up reminders.
- Analytics for status distribution, monthly activity, and interview/selection conversion.
- Individual profile and password management, account preferences, and logout.
- Admin-only user search, registration/application counts, role changes, and suspension/reactivation.
- Every private record query is scoped to the authenticated account; client-supplied owner IDs are ignored.

Application statuses are `Applied`, `Interview`, `Offer`, `Selected`, and `Rejected`. Existing `Offer` status remains supported.

## Short demonstration

1. Register a user or sign in; refresh the page to confirm the session remains active.
2. Add an application with company, role, status, date, and notes. Search for it, change the status filter, then open its details.
3. Schedule an interview for that application and add a follow-up reminder. Open Calendar to see those dates together.
4. Open Analytics to review status and monthly counts. Change a setting in Settings and update profile details.
5. For the admin view, first bootstrap an admin account as described above; then open User management to search users, review counts, and confirm a role or suspension action.

This README uses a short walkthrough instead of embedded screenshots. Screenshots can be added once captured from a running app with a configured MongoDB database.

## API reference

All routes below use the `/api` prefix. Sign-in routes set the session cookie. Private routes require that cookie; admin routes also require the admin role.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Public API health check |
| `POST` | `/auth/register` | Create a normal account and sign in |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/logout` | Revoke the current session |
| `GET` | `/auth/me` | Return the current account |
| `PATCH` | `/auth/profile` | Update the signed-in account name and email |
| `POST` | `/auth/change-password` | Change password and revoke older sessions |
| `POST` | `/auth/forgot-password` | Request a one-hour reset link by email |
| `POST` | `/auth/reset-password` | Set a new password using a reset token |
| `GET`, `POST` | `/jobs` | List or create owned applications; list supports search/status/page/limit/sort/order |
| `GET` | `/jobs/stats` | Owner-scoped status counts |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/jobs/:id` | Read, update, or delete an owned application |
| `GET`, `POST` | `/interviews` | List or schedule owned interviews |
| `PUT`, `PATCH`, `DELETE` | `/interviews/:id` | Reschedule/update status or delete an owned interview |
| `GET`, `POST` | `/reminders` | List or create owned reminders |
| `PUT`, `PATCH`, `DELETE` | `/reminders/:id` | Update status/details or delete an owned reminder |
| `GET`, `PUT`, `PATCH` | `/preferences` | Read or save the signed-in account preferences |
| `GET` | `/analytics` | Owner-scoped statuses, monthly activity, and conversion rates |
| `GET` | `/admin/users` | Admin-only user search/list/counts and application counts |
| `PATCH` | `/admin/users/:id/status` | Admin-only activate or suspend action |
| `PATCH` | `/admin/users/:id/role` | Admin-only user/admin role change |

Application records include company, position, status, applied date, location, salary, job URL, and private notes. Interview records reference an owned application and include schedule, recruiter, link, notes, and status. Reminders include title, due date, optional owned job/interview references, notes, and status. Invalid fields return `400`; unauthenticated requests return `401`; role failures return `403`; missing or non-owned records return `404`; duplicate emails return `409`.

## Verification

Run the backend integration suite and frontend production build:

```sh
npm --prefix backend test
npm --prefix frontend run build
```

The backend suite uses an in-memory MongoDB. With configured MongoDB and SMTP, manually check registration, login/logout and refresh persistence, password reset delivery, two-account application isolation, interview/reminder/calendar flows, admin access/suspension, and the legacy ownership migration on a disposable database. Resize the browser to desktop, tablet, and mobile widths to check the responsive pages.

In the current development workspace, `npm --prefix frontend run build` succeeded. `npm --prefix backend test` exited with both test files failing, but the captured output did not expose the underlying child-test errors. Backend behavior is therefore not reported as verified.

## AI development experience (Code0)

Code0 was used to organize and implement the work in reviewable tasks, inspect the existing repository, and record verification evidence. Specific tasks completed with Code0 included:

1. Implemented the initial validated JobTrack REST API and MongoDB model.
2. Built the responsive dashboard and application create/edit/delete workflow.
3. Added account sessions, password recovery, and owner-scoped application/interview/reminder APIs.
4. Added admin APIs and the user management page with role and suspension controls.
5. Added the dashboard, application details, interviews, calendar, analytics, profile, and preferences pages, then updated setup/API documentation.

Code0’s review workflow also kept the unverified backend test results visible instead of treating a failed run as a pass.

## Known limitations

- Password recovery depends on a reachable SMTP service and the listed mail settings.
- Reminders are stored and shown in the calendar; this app does not run a background scheduler to send reminder notifications yet.
- The first-admin and legacy-owner commands require an operator to run them against the intended MongoDB database.
- This is a single-organization deployment; it does not include email verification, billing, or organization workspaces.

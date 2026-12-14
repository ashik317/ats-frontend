# HireTrack — Applicant Tracking System frontend

Next.js 16 + React 19 + Tailwind CSS 4 frontend for the
[Applicant Tracking System API](https://github.com/ashik317/Applicant_Tracking_System) (Django REST Framework).

## Features

**Everyone**
- Landing page and public job board with search, filters (location, skill, job type,
  experience, workplace, minimum salary), sorting and pagination
- Job detail page

**Candidates**
- Sign up / log in (email + password, or Google), forgot and reset password
- Apply with a saved resume or upload one in the apply dialog
- Dashboard, my applications (with stage and status), withdraw
- Interviews (upcoming / past) with meeting links
- Private file manager (resumes, cover letters, certificates)
- Notifications with unread badge, profile, photo and password change

**Recruiters and admins**
- Hiring dashboard from `/report/overview/` with filters and CSV export
- Companies: details, logo, benefits, team members, departments, locations, documents
- Hiring pipelines: create, rename, set default, add / edit / reorder / delete stages
- Jobs: create (draft or publish), edit, change status, delete
- **Pipeline board** per job: drag candidates between stages, funnel report
- Application page: move / reject / reopen with internal notes, resume download,
  history, interviews (schedule, edit, cancel, interviewers with clash check), scorecards
- Admins: user list, create users, change roles, delete users

## Run it

```bash
cp .env.example .env.local      # set NEXT_PUBLIC_API_URL if the API isn't on :8000
npm install
npm run dev                     # http://localhost:3000
```

Production: `npm run build && npm start`.

In the API's `.env`, allow the frontend's address:

```
DJANGO_CORS_ALLOWED_ORIGINS=http://localhost:3000
PASSWORD_RESET_URL=http://localhost:3000/reset-password
```

For Google login, put the same OAuth client ID in `NEXT_PUBLIC_GOOGLE_CLIENT_ID` here and
`GOOGLE_CLIENT_IDS` in the API, and add `http://localhost:3000` to the client's
"Authorized JavaScript origins". Without it, the Google button is hidden.

## How it talks to the API

- `src/lib/api.ts` — fetch wrapper: JWT in localStorage, automatic refresh on 401
  (refresh tokens rotate), DRF error messages, paginated `fetchAll`, authenticated downloads.
- `src/lib/auth.tsx` — current user (`/user/me/`) and role helpers.
- `src/lib/choices.ts` — the API's enums with labels.

The API lists every company to any signed-in user. To find the companies a recruiter
manages, the frontend asks `/company-list/<alias>/members/` for each one (404 = not a member)
and caches the answer. With many companies, a `?managed=true` filter on `/company-list/`
in the API would make this one request.

## Structure

```
src/app/(public)     landing, /jobs, /jobs/[alias]
src/app/(auth)       login, register, forgot-password, reset-password
src/app/(app)        signed-in area: dashboard, applications, interviews, files,
                     notifications, profile, companies, manage-jobs, users
src/components       UI kit, app shell, forms (company, job, interview, scorecard)
src/lib              API client, auth, hooks, types, formatting
```

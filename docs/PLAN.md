# CareerCompass v2 plan

**Current step:** 1 to 3 are done on `rebuild-v2`, and step 4 is partly done. Next is the rest of step 4.

## Decisions

- Students use mobile only. Web is the landing page and admin.
- Android first, shared as an APK from the landing page. iPhone comes later.
- The mobile app starts on Expo SDK 58, the latest stable version, and is tested in Expo Go from expo.dev/go.
- Fresh accounts. No v1 user data is migrated.
- Admins are a separate table from students, made with `python -m app.cli create-admin`. There is no admin sign up.
- Full redesign that keeps the logo and the green (`#4A6A3B`).
- Course facts come from named sources: jobs from O*NET, pay from the Philippine Statistics Authority. If there is no real number, the app doesn't show one.
- Gemini (free tier) replaces Groq, and only works behind the scenes: it turns that data into course guide drafts, and a person approves each one. It never writes numbers, picks courses or receives student data. Google's terms don't allow it in apps that people under 18 are likely to use, so no student feature may call it.
- No Redis, microservices or Kubernetes at this size.

## Stack

| Part | Choice |
|---|---|
| Backend | FastAPI, SQLAlchemy 2, Alembic |
| Database and images | PostgreSQL and Storage on Supabase |
| Mobile | React Native, Expo, TypeScript |
| Web | React, Vite, TypeScript, Tailwind |
| Login | Tokens for mobile; secure cookie and 2FA for admin |

TypeScript types for mobile and web are generated from the FastAPI schema.

Target layout: `backend/`, `mobile/`, `web/`.

## Steps

1. **Clean up** (done): tag `v1`, create the branch, remove private files, the default admin password and the old code.
2. **Backend and database** (done): new FastAPI app, Postgres schema and migrations, student and admin login, rate limits, course seed data.
   Done when: tests cover sign up, login, password reset and admin access, and migrations run on an empty database.
3. **Assessment** (done): score by skill, map all 73 courses, explain each match.
   Questions and each course's three main skills are in `backend/app/data/assessment.json`. Raise its `version` whenever the questions change. The skill map was written by Claude and still needs a check by the owner or a guidance counselor.
   Done when: the same answers always give the same ranking, and every course can come out on top for some set of answers.
4. **Mobile app** (started; done so far: welcome, sign up, login, home, course lists, course pages with real jobs and pay, assessment, results, log out): onboarding, forgot password, course guides, jobs, profile.
   Done when: a new student can go from install to results on a real Android phone, in Expo Go and in the APK.
5. **Web:** landing page at `/` with screenshots, how it works, a download button and QR code; admin at `/admin`.
   Done when: the student web pages are gone and admin needs 2FA.
6. **Launch:** deploy, publish the APK, merge to `main`.

## Still open

- Course guides: Gemini drafted BSN, BSIT, BSCE, BEED and BSA. They wait for the owner's review before the other 68.
- Which jobs belong to each course (`backend/app/data/course_jobs.json`) was chosen by Claude and still needs a check by the owner or a guidance counselor.
- Data we don't have yet: schools per course (CHED blocks automatic downloads, so the owner gets the file), board exams (PRC) and pay per job (PSA).
- Where to host the backend. The v1 Railway app no longer exists.
- GitHub environments and deploy secrets: wait until hosting is chosen.
- Supabase project: needs to be created by the owner.

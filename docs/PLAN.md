# CareerCompass v2 plan

**Current step:** 1 to 3 are done on `rebuild-v2`. Steps 4 and 5 are built and tested on the PC, and wait for the owner's test on a real phone and the guide reviews.

## Decisions

- Students use mobile only. Web is the landing page and admin.
- Android first, shared as an APK from the landing page. iPhone comes later.
- The mobile app starts on Expo SDK 58, the latest stable version, and is tested in Expo Go from expo.dev/go.
- Fresh accounts. No v1 user data is migrated.
- Admins are a separate table from students, made with `python -m app.cli create-admin`. There is no admin sign up.
- Staff can see the overview and review and publish guides, but no students. An admin invites them at `/admin/staff` with a link that works once, for 48 hours, and they set their own password and 2FA. Admins can only be made with the command.
- The mobile app keeps the v1 look: bottom tabs, field photos and the green (`#4A6A3B`), but is arranged for a phone. Every screen has the same bar, one main button near the thumb, and rows on white blocks instead of many boxes. The moving background is now still circles, only on the first screens and the login forms. Match levels with reasons replace v1's made-up percentages, and "4 Years" and "High Demand" are gone, because nothing backed them.
- What the app got from the server is kept on the phone, so screens open at once and work without signal. Logging out clears it. An unfinished assessment stays, one for each student who uses the phone.
- A course's fit comes from the newest result about its field, so an older result stays useful after a retake.
- Pay is an average for an industry. The app always names the industry, says it isn't a starting salary, and says when public schools or public health aren't counted.
- New passwords can't be ones that everybody guesses. Wrong logins are limited per account and per address, but one address can't lock an account for everyone else.
- Anyone can look around before signing up: fields, courses, schools and ways to pay. Saving courses and the assessment need an account. The field and course a guest came from are remembered through sign up and login. The field is ticked for them if it ties, and the results say how that course fits. It never changes the scores.
- Results have a "My strengths" view, from the student's own answers. It says it isn't a skills test, and shows no percentages.
- Signing up says when a username is taken, but the username check never answers about emails.
- Changing the password needs the current one, and logs out every other phone.
- Left out from v1 on purpose: the assessment timer and profile photos.
- Course facts come from named sources: jobs from O*NET, pay from the Philippine Statistics Authority, board exams from PRC, schools from CHED's HEIDA directory, and financial aid from UniFAST, CHED and public DOST announcements. If there is no real number, the app doesn't show one.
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
4. **Mobile app** (built): welcome, looking around as a guest, sign up, login, password reset, home, assessment, results and strengths, comparing courses, course search, course pages with jobs, pay, guide and board exam, saved courses, school finder, ways to pay, privacy, account and password.
   Screens show grey shapes while they load, saving a course shows right away and goes back if it fails, and picking an answer gives a small vibration.
   Done when: a new student can go from install to results on a real Android phone, in Expo Go and in the APK.
5. **Web** (built): landing page at `/`, with a download button and QR code once `VITE_APK_URL` is set; `/privacy`; a page for links that lead nowhere; admin at `/admin` with an overview, guide reviews, students and staff.
   Link previews get their picture (`web/public/preview.jpg`) once `VITE_SITE_URL` has the site's address.
   The site has to pass `/api` on to the backend from its own address, because the admin cookie only works there. Every other path has to open `index.html`.
   Done when: the student web pages are gone and admin needs 2FA.
6. **Launch:** set up error tracking, deploy, repeat the load test there, set `VITE_SITE_URL` and `VITE_APK_URL`, publish the APK, merge to `main`.
   `scripts/load.py` sends made-up students through the whole app at once. On the PC, 200 at the same moment all finished in 13 seconds.
   For the deploy:
   - Set `BREVO_API_KEY`, `MAIL_FROM` and `WEB_ORIGINS`. The API doesn't start in production without them.
   - Run the migrations and the seed before sending traffic. `/health` answers 503 while there are no courses.
   - Behind a proxy, start uvicorn with `--proxy-headers` and `--forwarded-allow-ips`. Otherwise all students share one address, and one login limit.
   - Each API process uses up to 15 database connections.
   - Put the API and the web live together. A newly published guide can take 5 minutes to show in the app.

## Still open

- Course guides: Gemini writes drafts for all 73 courses. None is published until the owner has reviewed it at `/admin/guides`.
- Which jobs belong to each course (`backend/app/data/course_jobs.json`) was chosen by Claude and still needs a check by the owner or a guidance counselor.
- Which schools offer each course. CHED's scholarship site shows a public list of about 4,200 school and course pairs with a high quality rating (https://bpms.ched.gov.ph/priority-lists), but its server refuses outside programs, so the app only links to it. The owner can ask CHED for the file.
- PLM (Manila) and the University of Makati are missing from CHED's data, so the school finder doesn't have them.
- "None in PRC's exam schedule" is only as complete as `backend/app/data/board_exams.json`.
- Pay per job (PSA only publishes it by industry in its open data).
- `backend/app/data/aid.json` has deadlines and amounts that change every year. Check it each June and August, and update `checked`. The DOST-SEI entry comes from news about the 2027 call, because its site doesn't allow automated reading, so a person should check it.
- The privacy text is a plain description written by Claude, not legal advice. Have someone check it against the Data Privacy Act before launch.
- Where to host the backend. The v1 Railway app no longer exists.
- GitHub environments and deploy secrets: wait until hosting is chosen.
- Supabase project: needs to be created by the owner.

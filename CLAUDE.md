# CareerCompass

Helps students in the Philippines find a college course that fits them, through an assessment, course matches and related jobs.

Students use the mobile app only. The web is only the landing page (its goal is app downloads) and the admin panel.

The app is being rebuilt on `rebuild-v2`. Read `docs/PLAN.md` for the stack, the decisions and the current step, and update it when a step finishes or a decision changes.

## Things the code won't tell you

- `backend/` (Flask), `careercompass-mobile/` and `frontend-web/` are v1. Port from them, but don't copy their patterns. The tag `v1` keeps the original.
- v1 scoring is not a reference. It ignores each question's skill `tags` and adds random numbers. In v2, the same answers must always give the same result.
- Only 24 of the 73 seeded courses have skills mapped in v1.
- v1 job search queries Adzuna's Singapore endpoint, even for Philippine locations.
- Worth porting: the question bank and AI generation in `backend/services/question_generator.py`, and the course list in `backend/app.py`.
- The repo is public. Student data, uploads and secrets stay out of Git.

# CareerCompass

Helps students in the Philippines find a college course that fits them, through an assessment, course matches and related jobs.

Students use the mobile app only. The web is only the landing page (its goal is app downloads) and the admin panel.

The app is being rebuilt on `rebuild-v2`. Read `docs/PLAN.md` for the stack, the decisions and the current step, and update it when a step finishes or a decision changes.

## Things the code won't tell you

- All v1 code is only in the `v1` tag: `backend/`, `careercompass-mobile/` and `frontend-web/`, for example `git show v1:backend/app.py`. Port from it, but don't copy its patterns.
- v1 scoring is not a reference. It ignores each question's skill `tags` and adds random numbers. In v2, the same answers must always give the same result.
- Only 24 of the 73 seeded courses have skills mapped in v1.
- v1 job search queries Adzuna's Singapore endpoint, even for Philippine locations.
- Worth porting: the question bank and AI generation in `v1:backend/services/question_generator.py`.
- The only settings file is `backend/.env.local`. `backend/.env.example` lists what goes in it.
- The repo is public. Student data, uploads and secrets stay out of Git.

## Testing

- Test what a student or admin would notice, including what must be refused. Each test should catch a bug that no other test does.
- Before committing, run the tests for what changed. For a screen, also open it and look at it, at phone size for mobile, and at phone and desktop size for web.
- The owner tests often on a real Android phone with Expo Go, and that is separate from Claude's own checks. Say which of the two has happened.
- After a mobile change, say in a line or two what to try on the phone.
- Test accounts and prompts use made-up people.

## Expo Go

- The owner's Expo Go comes from https://expo.dev/go, not the Play Store, whose version lags behind. Stay on the latest stable SDK that page offers, not a beta.
- Mobile must keep running in Expo Go, so only add native libraries that it includes. If a feature needs a development build, ask first.
- `scripts/mobile.ps1` starts the API and Expo together, on the PC's Wi-Fi address.
- The phone can't reach `localhost`. In development the app needs the PC's Wi-Fi address, and the API has to listen on it.

## Commits

`type(area): what changed, in plain words`, describing what was really done. For example:

- `feat(products): fill in the product code automatically`
- `fix(security): keep starter passwords out of the code`
- `docs(review): add the code quality review and its outcome`

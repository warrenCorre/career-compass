import { Link } from 'react-router';

import { Logo } from './logo';

export function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-8 sm:px-8">
      <title>Privacy: CareerCompass</title>
      <meta
        name="description"
        content="What CareerCompass keeps about you, why, who can see it, and how to correct or delete it."
      />
      <Link to="/" className="flex min-h-11 w-fit items-center gap-3 font-heading text-xl">
        <Logo className="h-8" />
        CareerCompass
      </Link>
      <h1 className="mt-12 text-4xl">Privacy</h1>
      <div className="mt-6 space-y-5 text-lg leading-relaxed [&_h2]:pt-4 [&_h2]:text-2xl">
        <h2>What we keep</h2>
        <p>
          Your name, age, username and email, a scrambled form of your password that we can&apos;t
          read, your assessment answers and results, and the courses you save.
        </p>
        <h2>On your phone</h2>
        <p>
          So that they work without signal, your name, age, username, email, results, saved courses
          and the pages you opened are also kept on your phone until you log out. An unfinished
          assessment stays, so that you can carry on. So does the region you chose in Find a
          school.
        </p>
        <h2>Why</h2>
        <p>
          To log you in, to show your matches, and to email you a code when you forget your password.
          We don&apos;t sell your details, show ads, or give your results to schools.
        </p>
        <h2>Who can see it</h2>
        <p>
          The people who run CareerCompass can see your name, age, username and email to help with
          your account. Their page shows results only as totals, not by student. To find problems,
          the server also notes which account asked for which page, and when. Reset codes are sent
          with Brevo, an email service, which gets your email address for that.
        </p>
        <p>The app never sends your details or your answers to an AI service.</p>
        <h2>Your choices</h2>
        <p>
          You can correct your details or delete your account in the app, under Profile. Deleting it
          removes your details, results and saved courses.
        </p>
      </div>
    </main>
  );
}

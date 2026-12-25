import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router';

import { Logo } from './logo';

const APK = import.meta.env.VITE_APK_URL as string | undefined;

const steps = [
  {
    title: 'Answer honestly',
    text: 'Say how much each sentence sounds like you. It takes about ten minutes, and there are no wrong answers.',
    image: '/screens/assessment.jpg',
    alt: 'The assessment, asking how much a sentence sounds like you',
  },
  {
    title: 'See what fits, and why',
    text: 'You get a ranked list of courses. Each one tells you which of your answers put it there.',
    image: '/screens/results.jpg',
    alt: 'A list of matching courses with the reasons for each',
  },
  {
    title: 'Plan the next step',
    text: 'Look up the jobs, the board exam, schools in your region and ways to pay before you decide.',
    image: '/screens/course.jpg',
    alt: 'A course page with jobs and average pay',
  },
];

const sources = [
  ['Jobs', 'O*NET 31.1, U.S. Department of Labor'],
  ['Pay', '2024 Occupational Wages Survey, Philippine Statistics Authority'],
  ['Board exams', 'Professional Regulation Commission'],
  ['Schools', 'Directory of the Commission on Higher Education'],
  ['Free tuition and scholarships', 'UniFAST, CHED and public DOST announcements'],
];

export function Landing() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <span className="flex items-center gap-3 font-heading text-xl">
          <Logo className="h-8" />
          CareerCompass
        </span>
        <a href="#get" className="rounded-md px-2 py-2 font-semibold text-green underline-offset-4 hover:underline">
          Get the app
        </a>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-8 pb-20 sm:px-8 md:grid-cols-[1.15fr_1fr] md:pt-14">
          <div>
            <h1 className="text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
              Find the course that fits you
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Choosing a college course is hard when you only know a few. CareerCompass compares 73
              of them with what you like and what you&apos;re good at. It&apos;s free, and made for
              students in the Philippines.
            </p>
            <GetApp />
          </div>
          <Phone src="/screens/home.jpg" alt="The CareerCompass home screen" className="mx-auto w-64 sm:w-72" />
        </section>

        <section className="bg-green text-white">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 className="max-w-xl text-4xl sm:text-5xl">From not sure to a shortlist</h2>
            <ol className="mt-14 grid gap-14 md:grid-cols-3 md:gap-10">
              {steps.map((step, i) => (
                <li key={step.title}>
                  <Phone src={step.image} alt={step.alt} className="w-52" />
                  <h3 className="mt-8 text-2xl">
                    {i + 1}. {step.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-green-soft">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-2">
          <div>
            <h2 className="text-4xl">Real numbers, with their source</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
              If there is no real number for something, the app says nothing instead of guessing. The
              same answers always give the same result, and no school can pay to rank higher.
            </p>
          </div>
          <dl className="divide-y divide-line border-y border-line">
            {sources.map(([what, from]) => (
              <div key={what} className="grid gap-1 py-4 sm:grid-cols-[11rem_1fr] sm:gap-4">
                <dt className="font-semibold">{what}</dt>
                <dd className="text-muted">{from}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="get" className="bg-green-soft">
          <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-20 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="text-4xl sm:text-5xl">Take it with you</h2>
              <p className="mt-4 text-lg leading-relaxed text-ink">
                Use your result to start a talk with your family or your guidance counselor. It is a
                guide, not a final answer.
              </p>
              <GetApp />
            </div>
            {APK && (
              <figure className="hidden shrink-0 text-center md:block">
                <div className="rounded-2xl bg-white p-5">
                  <QRCodeSVG value={APK} size={176} fgColor="#2a3b43" title="QR code to download the app" />
                </div>
                <figcaption className="mt-3 text-sm">Scan it with your phone</figcaption>
              </figure>
            )}
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-10 text-muted sm:px-8">
        <p>CareerCompass</p>
        <Link to="/privacy" className="underline underline-offset-4 hover:text-ink">
          Privacy
        </Link>
      </footer>
    </>
  );
}

function GetApp() {
  if (!APK) {
    return (
      <p className="mt-8 inline-block rounded-xl border-2 border-green px-6 py-4 text-lg font-semibold text-green">
        Coming soon to Android
      </p>
    );
  }
  return (
    <div className="mt-8">
      <a
        href={APK}
        className="inline-block rounded-xl bg-green px-7 py-4 text-lg font-semibold text-white transition-colors hover:bg-green-dark"
      >
        Download for Android
      </a>
      <p className="mt-3 text-sm text-muted">
        Your phone will ask you to allow the install, because it isn&apos;t from the Play Store.
      </p>
    </div>
  );
}

function Phone({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[2rem] border-8 border-ink bg-page ${className}`}>
      <img src={src} alt={alt} width={384} height={842} className="block h-auto w-full" />
    </div>
  );
}

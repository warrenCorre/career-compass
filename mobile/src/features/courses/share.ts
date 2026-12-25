import type { CourseDetail } from '@/lib/api';
import { payIsAbout } from '@/lib/pay';

const pesos = (amount: number) => `₱${String(amount).replace(/\B(?=(\d{3})+$)/g, ',')}`;

/** What a student sends to family. It has the course's facts and nothing about the student. */
export function shareCourse({
  name,
  jobs,
  pay,
  exam,
  sources: [jobSource, paySource],
}: CourseDetail) {
  const sources = [
    jobs.length &&
      `${jobSource.name}, ${jobSource.publisher} (describes work in the United States)`,
    pay && `${paySource.name}, ${paySource.publisher}`,
    exam && 'Professional Regulation Commission (PRC)',
  ].filter(Boolean);
  return [
    name,
    jobs.length && `Jobs it can lead to:\n${jobs.map((job) => `- ${job.title}`).join('\n')}`,
    pay &&
      `Average monthly pay, ${pay.year}: ${pesos(pay.monthly)}\n` +
        `${payIsAbout(pay.industry)} It isn't a starting salary, and it isn't about this course alone.`,
    exam && `Board exam: ${exam.name}`,
    sources.length && `Sources: ${sources.join('; ')}`,
    'Shared from CareerCompass',
  ]
    .filter(Boolean)
    .join('\n\n');
}

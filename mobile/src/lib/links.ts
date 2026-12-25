import { router } from 'expo-router';

// `navigate` and not `push`, so that a double tap doesn't open a page twice.

export const openCourse = (code: string) =>
  router.navigate({ pathname: '/course/[code]', params: { code } });

export const openField = (id: number) =>
  router.navigate({ pathname: '/field/[id]', params: { id } });

/** To the assessment. It carries on by itself when one was left unfinished. */
export const openAssessment = (field?: string, course?: string) =>
  router.navigate({ pathname: '/assessment', params: { field, course } });

const DOUBLE_TAP = 400;
let wentBack = 0;

/** Back, or home when this screen was the first one to open. A double tap goes back only once. */
export function goBack() {
  const now = Date.now();
  if (now - wentBack < DOUBLE_TAP) return;
  wentBack = now;
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

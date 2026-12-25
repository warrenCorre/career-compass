import { router } from 'expo-router';

export const openCourse = (code: string) =>
  router.push({ pathname: '/course/[code]', params: { code } });

export const openField = (id: number) =>
  router.push({ pathname: '/field/[id]', params: { id } });

/** To the assessment. It carries on by itself when one was left unfinished. */
export const openAssessment = (field?: string) =>
  router.push({ pathname: '/assessment', params: field ? { field } : {} });

/** Back, or home when this screen was the first one to open. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

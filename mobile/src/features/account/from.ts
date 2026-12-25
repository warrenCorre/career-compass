import { useLocalSearchParams, type Href } from 'expo-router';

/** What a guest was looking at before the login screens: a field by name, or a course by code. */
export type From = { field?: string; course?: string };

export function useFrom(): From {
  const { field, course } = useLocalSearchParams<From>();
  return { field, course };
}

const assessment = (field?: string): Href => ({ pathname: '/assessment', params: field ? { field } : {} });

/** Someone new has no result yet, so whatever they came from, the assessment is next. */
export const afterSignup = ({ field, course }: From) =>
  field || course ? assessment(field) : undefined;

export function afterLogin({ field, course }: From): Href | undefined {
  if (course) return { pathname: '/course/[code]', params: { code: course } };
  return field ? assessment(field) : undefined;
}

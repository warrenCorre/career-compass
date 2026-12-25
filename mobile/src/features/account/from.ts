import { useLocalSearchParams, type Href } from 'expo-router';

import type { Category } from '@/lib/api';
import { peek } from '@/lib/cache';

/** What a guest was looking at before the login screens: a field by name, or a course by code. */
export type From = { field?: string; course?: string };

export function useFrom(): From {
  const { field, course } = useLocalSearchParams<From>();
  return { field, course };
}

/** What they came from, for in a sentence. */
export const nameOf = ({ field, course }: From) => (course ? 'this course' : field);

/** Someone new has no result yet, so whatever they came from, the assessment is next. */
export const afterSignup = ({ field, course }: From): Href | undefined =>
  field || course ? { pathname: '/assessment', params: { field, course } } : undefined;

/** Back to what they were looking at, where a student with results sees how it fits. */
export function afterLogin({ field, course }: From): Href | undefined {
  if (course) return { pathname: '/course/[code]', params: { code: course } };
  // They came from the page of the field, so the fields are on the phone.
  const id = peek<Category[]>('categories')?.data.find(({ name }) => name === field)?.id;
  return id === undefined ? undefined : { pathname: '/field/[id]', params: { id } };
}

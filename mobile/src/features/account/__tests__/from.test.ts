import { put } from '@/lib/cache';

import { afterLogin, afterSignup } from '../from';

test('a guest who logs in goes back to the course they came from', () => {
  expect(afterLogin({ field: 'Technology', course: 'BSIT' })).toEqual({
    pathname: '/course/[code]',
    params: { code: 'BSIT' },
  });
});

test('a guest who logs in from a field goes back to that field, not into a new assessment', () => {
  put('categories', [{ id: 3, name: 'Engineering' }, { id: 7, name: 'Technology' }]);
  expect(afterLogin({ field: 'Technology' })).toEqual({ pathname: '/field/[id]', params: { id: 7 } });
});

test('a new student starts with the assessment, and what they came from goes along', () => {
  expect(afterSignup({ field: 'Technology', course: 'BSIT' })).toEqual({
    pathname: '/assessment',
    params: { field: 'Technology', course: 'BSIT' },
  });
});

test('without a field or course, both end on the home screen', () => {
  expect(afterSignup({})).toBeUndefined();
  expect(afterLogin({})).toBeUndefined();
});

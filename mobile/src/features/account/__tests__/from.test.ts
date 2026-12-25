import { afterLogin, afterSignup } from '../from';

test('a guest who logs in goes back to the course they came from', () => {
  expect(afterLogin({ field: 'Technology', course: 'BSIT' })).toEqual({
    pathname: '/course/[code]',
    params: { code: 'BSIT' },
  });
});

test('a new student starts with the assessment, and their field goes along', () => {
  expect(afterSignup({ field: 'Technology', course: 'BSIT' })).toEqual({
    pathname: '/assessment',
    params: { field: 'Technology' },
  });
  expect(afterSignup({ course: 'BSIT' })).toEqual({ pathname: '/assessment', params: {} });
});

test('without a field or course, both end on the home screen', () => {
  expect(afterSignup({})).toBeUndefined();
  expect(afterLogin({})).toBeUndefined();
});

import { knownCode, searchCourses } from '../search';

const course = (code: string, name: string, field: string) => ({ code, name, field });
const courses = [
  course('BSCS', 'Bachelor of Science in Computer Science', 'Technology'),
  course('BSIT', 'Bachelor of Science in Information Technology', 'Technology'),
  course(
    'BSIT-Multimedia',
    'Bachelor of Science in Information Technology major in Multimedia',
    'Technology',
  ),
  course('BSMLS', 'Bachelor of Science in Medical Laboratory Science', 'Health & Medical Science'),
  course('BSMT', 'Bachelor of Science in Midwifery', 'Health & Medical Science'),
  course('BSN', 'Bachelor of Science in Nursing', 'Health & Medical Science'),
  course(
    'BSNutrition',
    'Bachelor of Science in Nutrition and Dietetics',
    'Health & Medical Science',
  ),
  course('BSPE', 'Bachelor of Special Needs Education', 'Education'),
  course('BSED-MAPEH', 'Bachelor of Secondary Education major in MAPEH', 'Education'),
  course('BEED', 'Bachelor of Elementary Education', 'Education'),
  course('BSED-Math', 'Bachelor of Secondary Education major in Mathematics', 'Education'),
  course('BSCE', 'Bachelor of Science in Civil Engineering', 'Engineering'),
  course('BSEEcE', 'Bachelor of Science in Electronics Engineering', 'Engineering'),
  course('ABComm', 'Bachelor of Arts in Communication', 'Arts, Media, & Communication'),
  course('ABPsych', 'Bachelor of Arts in Psychology', 'Social Sciences'),
  course('ABInternational', 'Bachelor of Arts in International Studies', 'Social Sciences'),
  course('BSTourismMgt', 'Bachelor of Science in Tourism Management', 'Hospitality & Tourism'),
  course('BSA', 'Bachelor of Science in Accountancy', 'Business & Management'),
  course('BSBA', 'Bachelor of Science in Business Administration', 'Business & Management'),
];
const search = (typed: string) => searchCourses(courses, typed).map(({ code }) => code);

test.each([
  ['a code', 'bsn', ['BSN', 'BSNutrition', 'BSPE']],
  ['a code without the degree', 'IT', ['BSIT', 'BSIT-Multimedia']],
  ['a code with a space or dots', 'B.S. IT', ['BSIT', 'BSIT-Multimedia']],
  ['the start of words', 'civil eng', ['BSCE']],
  ['a full name', 'Bachelor of Science in Nursing', ['BSN']],
  ['another ending', 'accounting', ['BSA']],
  ['short forms', 'comsci', ['BSCS']],
  ['what a course used to be called', 'medical technology', ['BSMLS']],
  ['first letters', 'BSTM', ['BSTourismMgt']],
  ['the wrong degree', 'BS Psychology', ['ABPsych']],
  ['the wrong degree in a code', 'bspsych', ['ABPsych']],
  ['a field', 'educ', ['BSPE', 'BSED-MAPEH', 'BEED', 'BSED-Math']],
  ['the code of schools, not ours', 'bsece', ['BSEEcE']],
  ['a code that means something else in our data', 'BSMT', ['BSMLS']],
  ['another such code', 'bspe', ['BSED-MAPEH']],
  ['words, when our code is misleading', 'midwife', ['BSMT']],
])('finds a course by %s', (_how, typed, found) => {
  expect(search(typed)).toEqual(found);
});

test('the degree alone lists every course with that degree', () => {
  expect(search('bachelor of arts')).toEqual(['ABComm', 'ABPsych', 'ABInternational']);
});

test('"science" is about the course, not the degree', () => {
  expect(search('science')).not.toContain('BSBA');
});

test.each(['law', 'internet', 'nursing xyz', '...', ''])('finds nothing for "%s"', (typed) => {
  expect(search(typed)).toEqual([]);
});

test('shows only the codes that schools use', () => {
  expect(['BSN', 'BSPE', 'BSMT', 'ABPsych'].map(knownCode)).toEqual(['BSN', 'BSNEd', undefined, undefined]);
});

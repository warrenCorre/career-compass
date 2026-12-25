import { closedOn } from '../aid-program';
import { regionParts, schoolName, schoolPlace } from '../names';

test.each([
  ['STI EDUCATION SERVICES GROUP, INC - STI COLLEGE CEBU', 'STI Education Services Group, Inc - STI College Cebu'],
  ["ST. MARY'S COLLEGE OF BORONGAN, INC.", "St. Mary's College of Borongan, Inc."],
  ['STO. NIÑO COLLEGE OF ORMOC, INC.', 'Sto. Niño College of Ormoc, Inc.'],
  ['COLEGIO DE LAS NAVAS', 'Colegio de Las Navas'],
  // Not in capitals as a whole, so the capitals are there for a reason.
  ['AMA University', 'AMA University'],
  ['FEU Diliman (Formerly: FEU-FERN College)', 'FEU Diliman (Formerly: FEU-FERN College)'],
  ['iACADEMY, Inc.', 'iACADEMY, Inc.'],
  ['De La Salle University', 'De La Salle University'],
])('%s is shown as %s', (name, shown) => {
  expect(schoolName(name)).toBe(shown);
});

test('a place is named once, without the street', () => {
  const place = (address: string) => schoolPlace({ address, region: 'Region III (Central Luzon)' });
  expect(place('Tarlac City, Tarlac')).toBe('Tarlac City');
  expect(place('San Ramon , Bontoc, Southern Leyte')).toBe('Bontoc, Southern Leyte');
  expect(place('City of Manila, Metro Manila')).toBe('City of Manila, Metro Manila');
  expect(place('')).toBe('Central Luzon');
});

test('regions go by the name people use', () => {
  expect(regionParts('Region III (Central Luzon)')).toEqual({ name: 'Central Luzon', rest: 'Region III' });
  expect(regionParts('Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)')).toEqual({ name: 'Bangsamoro', rest: 'BARMM' });
  expect(regionParts('MIMAROPA Region')).toEqual({ name: 'MIMAROPA' });
});

test('only a program that says when it closed counts as closed', () => {
  expect(closedOn({ timing: 'For 2026–2027, applications closed on June 30, 2026. Watch the page.' })).toBe('June 30, 2026');
  expect(closedOn({ timing: "Follow each school's admission dates." })).toBeUndefined();
});

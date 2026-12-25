/**
 * Who a pay average is about, in words that fit next to the number. Some of the survey's industries
 * leave out government work, which matters a lot for teachers and nurses.
 */
export function payIsAbout(industry?: string | null) {
  if (!industry) return 'Average in all industries.';
  const [name, leftOut] = industry.split(' except ');
  const except = leftOut ? ` Leaves out ${leftOut.toLowerCase()}.` : '';
  return `Average in ${name}.${except}`;
}

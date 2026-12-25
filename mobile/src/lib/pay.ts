type Industry = { name: string; leftOut?: string };

/** The survey's names for industries, in plain words that fit after "workers in". */
export const INDUSTRIES: Record<string, Industry> = {
  'Agriculture, Forestry, and Fishing': { name: 'farming, forestry and fishing' },
  'Mining and Quarrying': { name: 'mining' },
  Manufacturing: { name: 'factories' },
  'Electricity, Gas, Steam, and Air Conditioning Supply': { name: 'electricity and gas supply' },
  'Water Supply; Sewerage, Waste Management and Remediation Activities': {
    name: 'water supply and waste management',
  },
  Construction: { name: 'construction' },
  'Wholesale and Retail Trade; Repair of Motor Vehicles and Motorcycles': {
    name: 'stores, wholesale and vehicle repair',
  },
  'Transportation and Storage': { name: 'transport and storage' },
  'Accommodation and Food Service Activities': { name: 'hotels and restaurants' },
  'Information and Communications': { name: 'tech, telecoms and media' },
  'Financial and Insurance Activities': { name: 'banking, finance and insurance' },
  'Real Estate Activities': { name: 'real estate' },
  'Professional, Scientific, and Technical Activities': {
    name: 'professional services, such as law, accounting and research',
  },
  'Administrative and Support Service Activities': {
    name: 'support services, such as travel agencies, call centers and security',
  },
  'Education except Public Education': {
    name: 'private schools',
    leftOut: "Public schools aren't counted.",
  },
  'Human Health and Social Work Activities except Public Health Activities': {
    name: 'hospitals, clinics and social work',
    leftOut: "Government health work isn't counted.",
  },
  'Arts, Entertainment, and Recreation': { name: 'arts, entertainment and recreation' },
  'Other Service Activities except Activities of Membership Organizations': {
    name: 'other services, such as salons and repair shops',
    leftOut: "Membership organizations aren't counted.",
  },
};

/**
 * Who a pay average is about, in words that fit next to the number. Some of the survey's industries
 * leave out government work, which matters a lot for teachers and nurses.
 */
export function payIsAbout(industry?: string | null) {
  const { name, leftOut }: Industry = industry
    ? (INDUSTRIES[industry] ?? { name: industry })
    : { name: 'every industry' };
  return [`The average for full-time workers in ${name}.`, leftOut].filter(Boolean).join(' ');
}

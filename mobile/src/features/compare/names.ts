/** "BS Nursing" instead of "Bachelor of Science in Nursing", so that long names fit beside a fact. */
export const shortName = (name: string) =>
  name
    .replace(/^Bachelor of Science in /, 'BS ')
    .replace(/^Bachelor of Arts in /, 'BA ')
    .replace(' major in ', ': ');

import type { ImageSourcePropType } from 'react-native';

const photos: Record<string, ImageSourcePropType> = {
  Technology: require('@/assets/fields/technology.jpg'),
  'Health & Medical Science': require('@/assets/fields/healthmedicalscience.jpg'),
  Education: require('@/assets/fields/education.jpg'),
  Engineering: require('@/assets/fields/engineering.jpg'),
  'Arts, Media, & Communication': require('@/assets/fields/artsmediacommunication.jpg'),
  'Social Sciences': require('@/assets/fields/socialscience.jpg'),
  'Hospitality & Tourism': require('@/assets/fields/hospitalitytourism.jpg'),
  'Business & Management': require('@/assets/fields/businessmanagement.jpg'),
};

/** The photo of a field, or none for a field that was added later. */
export const photoOf = (field: string) => photos[field];

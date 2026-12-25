import { useWindowDimensions } from 'react-native';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { HEADER, type Phone } from '@/features/assessment/geometry';

export function usePhone(): Phone {
  const frame = useSafeAreaFrame();
  const { top, bottom } = useSafeAreaInsets();
  // Browsers have no frame. On a phone it is surer, because the window can leave out the phone's bars.
  const { width, height, fontScale } = useWindowDimensions();
  return {
    width: frame.width || width,
    space: (frame.height || height) - top - bottom - HEADER,
    scale: fontScale,
  };
}

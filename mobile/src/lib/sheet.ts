import { router } from 'expo-router';
import type { ReactNode } from 'react';

type Sheet = {
  title: string;
  /** Rows to choose from. They have their own state, because the screen below doesn't redraw them. */
  content: ReactNode;
  /** Opens at part of the height and can be pulled up. For lists that don't fit. */
  long?: boolean;
};

let current: Sheet | undefined;

export const getSheet = () => current;

/** Opens the phone's own bottom sheet, for one choice. Never from the assessment, which catches Back. */
export function openSheet(sheet: Sheet) {
  current = sheet;
  router.navigate({ pathname: '/sheet', params: sheet.long ? { long: '1' } : {} });
}

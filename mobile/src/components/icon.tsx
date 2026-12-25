import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/lib/theme';

const icons = {
  ComputerDesktopIcon: { ios: 'desktopcomputer', android: 'computer', web: 'computer' },
  HeartIcon: { ios: 'heart', android: 'favorite', web: 'favorite' },
  AcademicCapIcon: { ios: 'graduationcap', android: 'school', web: 'school' },
  WrenchScrewdriverIcon: {
    ios: 'wrench.and.screwdriver',
    android: 'construction',
    web: 'construction',
  },
  PaintBrushIcon: { ios: 'paintpalette', android: 'palette', web: 'palette' },
  UserGroupIcon: { ios: 'person.3', android: 'groups', web: 'groups' },
  BuildingOfficeIcon: { ios: 'building.2', android: 'hotel', web: 'hotel' },
  ChartBarIcon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  open: { ios: 'arrow.up.right.square', android: 'open_in_new', web: 'open_in_new' },
  school: { ios: 'building.columns', android: 'account_balance', web: 'account_balance' },
  money: { ios: 'banknote', android: 'payments', web: 'payments' },
  bookmark: { ios: 'bookmark', android: 'bookmark', web: 'bookmark' },
  home: { ios: 'house', android: 'home', web: 'home' },
  courses: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  results: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  trophy: { ios: 'trophy', android: 'trophy', web: 'trophy' },
  work: { ios: 'briefcase', android: 'work', web: 'work' },
  history: { ios: 'clock', android: 'schedule', web: 'schedule' },
  star: { ios: 'star', android: 'star', web: 'star' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  arrow: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  person: { ios: 'person', android: 'person', web: 'person' },
  back: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  up: { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' },
  show: { ios: 'eye', android: 'visibility', web: 'visibility' },
  hide: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  compare: { ios: 'rectangle.split.2x1', android: 'compare_arrows', web: 'compare_arrows' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  privacy: { ios: 'hand.raised', android: 'policy', web: 'policy' },
  place: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  exam: { ios: 'checkmark.seal', android: 'verified', web: 'verified' },
  offline: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
} satisfies Record<string, SymbolViewProps['name']>;

/** The solid ones, for what is on. The icon font on the phone only has outlines. */
const solid: Record<string, string> = {
  saved: 'M200-120v-640q0-33 23.500-56.500T280-840h400q33 0 56.500 23.500T760-760v640L480-240 200-120Z',
  homeOn: 'M160-120v-480l320-240 320 240v480H560v-280H400v280H160Z',
  coursesOn: 'M80-760q110-44 210-40 90 4 160 50v550q-70-46-160-50-100-4-210 40ZM880-760q-110-44-210-40-90 4-160 50v550q70-46 160-50 100-4 210 40Z',
  resultsOn: 'M640-160v-280h160v280H640Zm-240 0v-640h160v640H400Zm-240 0v-440h160v440H160Z',
  personOn:
    'M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-160v-112q0-34 17.500-62.500T224-378q62-31 126-46.500T480-440q66 0 130 15.500T736-378q29 15 46.500 43.500T800-272v112H160Z',
};

/** `name` is an icon name from the API, or one of the app's own. */
export function Icon({ name, size = 24, color = colors.ink }: { name: string; size?: number; color?: string }) {
  const symbol = icons[name as keyof typeof icons] ?? icons.AcademicCapIcon;
  // On Android an icon is text, which would outgrow its box when the phone's text size is larger.
  const { fontScale } = useWindowDimensions();
  if (solid[name]) {
    return (
      <Svg width={size} height={size} viewBox="0 -960 960 960" aria-hidden>
        <Path d={solid[name]} fill={color} />
      </Svg>
    );
  }
  const drawn = Platform.OS === 'android' ? size / fontScale : size;
  return <SymbolView name={symbol} size={drawn} tintColor={color} style={{ width: size, height: size }} />;
}

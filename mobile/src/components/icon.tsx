import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, useWindowDimensions } from 'react-native';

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
  dashboard: { ios: 'square.grid.2x2', android: 'dashboard', web: 'dashboard' },
  courses: { ios: 'book', android: 'menu_book', web: 'menu_book' },
  results: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  compass: { ios: 'safari', android: 'explore', web: 'explore' },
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
  saved: { ios: 'bookmark.fill', android: 'bookmark_added', web: 'bookmark_added' },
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

/** `name` is an icon name from the API, or one of the app's own. */
export function Icon({ name, size, color }: { name: string; size: number; color: string }) {
  const symbol = icons[name as keyof typeof icons] ?? icons.AcademicCapIcon;
  // On Android an icon is text, which would outgrow its box when the phone's text size is larger.
  const { fontScale } = useWindowDimensions();
  const drawn = Platform.OS === 'android' ? size / fontScale : size;
  return <SymbolView name={symbol} size={drawn} tintColor={color} style={{ width: size, height: size }} />;
}

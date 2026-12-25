import type { PropsWithChildren, ReactNode } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/button';
import { Logo } from '@/components/logo';
import { Text } from '@/components/text';
import { goBack } from '@/lib/links';
import { colors, edge, space } from '@/lib/theme';

type ScreenProps = PropsWithChildren<{
  /** In the green bar. Left out when `head` says what the screen is. */
  title?: string;
  /** One of the screens in the tab bar: a larger title and no way back. */
  tab?: boolean;
  /** Shows the cap and the name of the app in place of a title. */
  logo?: boolean;
  onBack?: () => void;
  /** Icon buttons at the end of the bar. On green, so give them `dark`. */
  actions?: ReactNode;
  /** The rest of the green header. It scrolls away with the page. */
  head?: ReactNode;
  /** Stays in place under the bar, on green, such as a search field or tabs. */
  top?: ReactNode;
  /**
   * Stays at the bottom, for the one main action. The keyboard covers it, so the button of a form
   * goes under its last field instead.
   */
  footer?: ReactNode;
  refresh?: { refreshing: boolean; refresh: () => void };
  /** Turn off for a screen with its own list. */
  scroll?: boolean;
}>;

/**
 * The frame of every screen: the green header, the keyboard and the edges of the phone. What is
 * inside starts at the side margin (`edge`). Rows, lines and photos reach past it on their own.
 */
export function Screen({
  title,
  tab,
  logo,
  onBack = goBack,
  actions,
  head,
  top,
  footer,
  refresh,
  scroll = true,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottom = tab ? 0 : insets.bottom;
  const name = logo ? 'CareerCompass' : title;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={[styles.bar, (tab || logo) && styles.tabBar]}>
          {!tab && !logo && <IconButton icon="back" label="Go back" dark onPress={onBack} />}
          {logo && <Logo size={38} color={colors.white} needle={colors.green} />}
          {name ? (
            <Text
              kind={logo || !tab ? 'heading' : 'display'}
              tone="white"
              numberOfLines={tab || logo ? 1 : 2}
              maxFontSizeMultiplier={1.3}
              style={styles.title}
            >
              {name}
            </Text>
          ) : (
            <View style={styles.title} />
          )}
          {actions}
        </View>
        {top && <View style={styles.top}>{top}</View>}
      </View>
      {scroll ? (
        <KeyboardAwareScrollView
          // Room for an error and the next field, so students see where they are.
          bottomOffset={96}
          contentContainerStyle={[styles.content, { paddingBottom: (footer ? 0 : bottom) + space.xxl }]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            refresh && (
              <RefreshControl
                refreshing={refresh.refreshing}
                onRefresh={refresh.refresh}
                colors={[colors.green]}
                tintColor={colors.green}
              />
            )
          }
        >
          {head && <View style={styles.head}>{head}</View>}
          {children}
        </KeyboardAwareScrollView>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          {children}
        </KeyboardAvoidingView>
      )}
      {footer && (
        <View style={[styles.footer, { paddingBottom: bottom + space.m }]}>{footer}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  fill: { flex: 1 },
  header: { backgroundColor: colors.green },
  bar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs },
  tabBar: { gap: space.m, paddingLeft: edge },
  title: { flex: 1 },
  top: { paddingHorizontal: edge },
  content: { flexGrow: 1, gap: space.xl, paddingHorizontal: edge, paddingTop: space.l },
  head: {
    marginTop: -space.l,
    marginHorizontal: -edge,
    paddingHorizontal: edge,
    paddingBottom: space.l,
    backgroundColor: colors.green,
  },
  footer: {
    gap: space.xs,
    paddingHorizontal: edge,
    paddingTop: space.m,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.white,
  },
});

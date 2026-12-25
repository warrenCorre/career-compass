import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Background } from '@/components/background';
import { IconButton } from '@/components/button';
import { Text } from '@/components/text';
import { goBack } from '@/lib/links';
import { colors, space } from '@/lib/theme';

type ScreenProps = PropsWithChildren<{
  title?: string;
  /** One of the screens in the tab bar: a larger title and no way back. */
  tab?: boolean;
  onBack?: () => void;
  /** Icon buttons at the end of the bar. */
  actions?: ReactNode;
  /** Shows the title only after this many pixels, when the page itself starts with it. */
  titleAfter?: number;
  /** Stays in place under the bar, such as a search field. */
  top?: ReactNode;
  /**
   * Stays at the bottom, for the one main action. The keyboard covers it, so the button of a form
   * goes under its last field instead.
   */
  footer?: ReactNode;
  refresh?: { refreshing: boolean; refresh: () => void };
  /** Turn off for a screen with its own list. */
  scroll?: boolean;
  /** The soft circles, for the first screens and the forms to log in. */
  circles?: boolean;
}>;

/** The frame of every screen: the bar on top, the margins, the keyboard and the edges of the phone. */
export function Screen({
  title,
  tab,
  onBack = goBack,
  actions,
  titleAfter = 0,
  top,
  footer,
  refresh,
  scroll = true,
  circles,
  children,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const [titleShown, setTitleShown] = useState(titleAfter === 0);
  const bottom = tab ? 0 : insets.bottom;

  return (
    <View style={styles.screen}>
      {circles && <Background />}
      <View style={[styles.head, { paddingTop: insets.top }, scrolled && styles.raised]}>
        <View style={[styles.bar, tab && styles.tabBar]}>
          {!tab && <IconButton icon="back" label="Go back" onPress={onBack} />}
          <Text
            kind={tab ? 'display' : 'heading'}
            numberOfLines={1}
            style={[styles.title, !titleShown && styles.hidden]}
            aria-hidden={!titleShown}
          >
            {title}
          </Text>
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
          scrollEventThrottle={32}
          onScroll={({ nativeEvent }) => {
            const y = nativeEvent.contentOffset.y;
            setScrolled(y > 4);
            setTitleShown(y >= titleAfter);
          }}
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
          {children}
        </KeyboardAwareScrollView>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          {children}
        </KeyboardAvoidingView>
      )}
      {footer && <View style={[styles.footer, { paddingBottom: bottom + space.m }]}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  fill: { flex: 1 },
  // The line is always there, so that showing it doesn't move the page.
  head: { borderBottomWidth: 1, borderBottomColor: 'transparent' },
  raised: { borderBottomColor: colors.line, backgroundColor: colors.page },
  bar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs },
  tabBar: { minHeight: 64, paddingLeft: space.l },
  title: { flex: 1 },
  hidden: { opacity: 0 },
  top: { gap: space.m, paddingHorizontal: space.l, paddingBottom: space.m },
  content: { flexGrow: 1, gap: space.xl, paddingHorizontal: space.l, paddingTop: space.s },
  footer: {
    gap: space.xs,
    paddingHorizontal: space.l,
    paddingTop: space.m,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.page,
  },
});

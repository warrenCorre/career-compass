import {
  Children,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
  type PropsWithChildren,
  type Ref,
} from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';

import { IconButton } from '@/components/button';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, corner, fonts, space } from '@/lib/theme';

/** One box with a cell for each field, like the form a school hands out. Each child is a line of it. */
export function Form({ children }: PropsWithChildren) {
  const lines = Children.toArray(children);
  return (
    <View style={styles.form}>
      {lines.map((line, i) => (
        <View key={i} style={i > 0 && styles.under}>
          {line}
        </View>
      ))}
    </View>
  );
}

/** Two fields next to each other. The first one can be narrower, for something short. */
export function Pair({ children, first = 1 }: PropsWithChildren<{ first?: number }>) {
  const cells = Children.toArray(children);
  return (
    <View style={styles.pair}>
      {cells.map((cell, i) => (
        <View key={i} style={[{ flex: i === 0 ? first : 1 }, i > 0 && styles.beside]}>
          {cell}
        </View>
      ))}
    </View>
  );
}

type FieldProps = Omit<ComponentProps<typeof TextInput>, 'ref'> & {
  /** To go to this field from another one. */
  ref?: Ref<Pick<TextInputInstance, 'focus'>>;
  label: string;
  /** A rule to know while typing, in a few words. It stays next to the label. */
  help?: string;
  error?: string;
  /** Good news about what they typed. */
  good?: string;
};

/** A cell of a `Form`. All of it can be tapped, and what was typed never hides what it is for. */
export function Field({ ref, label, help, error, good, secureTextEntry, style, ...props }: FieldProps) {
  const input = useRef<TextInputInstance>(null);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const note = error || good;
  return (
    <Pressable accessible={false} onPress={() => input.current?.focus()} style={styles.cell}>
      <View style={styles.text}>
        <View style={styles.label}>
          <Text kind="small" tone={focused ? 'ink' : 'muted'} style={styles.name}>
            {label}
          </Text>
          {help && !error && (
            <Text kind="small" tone="muted">
              {help}
            </Text>
          )}
        </View>
        <TextInput
          {...props}
          ref={input}
          accessibilityLabel={[label, error ?? help].filter(Boolean).join('. ')}
          secureTextEntry={secureTextEntry && hidden}
          selectionColor={colors.green}
          cursorColor={colors.green}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {note && (
          <Text kind="small" tone={error ? 'danger' : 'ink'} accessibilityLiveRegion="polite" style={styles.note}>
            {note}
          </Text>
        )}
      </View>
      {secureTextEntry && (
        <IconButton
          icon={hidden ? 'show' : 'hide'}
          label={hidden ? 'Show password' : 'Hide password'}
          onPress={() => setHidden(!hidden)}
        />
      )}
      {(focused || !!error) && <View style={[styles.frame, !!error && styles.wrong]} />}
    </Pressable>
  );
}

type SearchFieldProps = Omit<ComponentProps<typeof TextInput>, 'ref' | 'placeholder' | 'value' | 'onChangeText'> & {
  /** What can be searched. Also the text while it is empty. */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
};

/** A white field to search in, for the green header. */
export function SearchField({ label, value, onChangeText, ...props }: SearchFieldProps) {
  return (
    <View style={styles.search}>
      <Icon name="search" color={colors.muted} />
      <TextInput
        placeholder={label}
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        autoCorrect={false}
        returnKeyType="search"
        selectionColor={colors.green}
        cursorColor={colors.green}
        {...props}
        value={value}
        onChangeText={onChangeText}
        style={[styles.input, styles.searchInput]}
      />
      {!!value && <IconButton icon="close" label="Clear the search" onPress={() => onChangeText('')} />}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { borderWidth: 1, borderColor: colors.outline, borderRadius: corner, backgroundColor: colors.white },
  under: { borderTopWidth: 1, borderTopColor: colors.outline },
  pair: { flexDirection: 'row' },
  beside: { borderLeftWidth: 1, borderLeftColor: colors.outline },
  cell: { flexGrow: 1, minHeight: 68, flexDirection: 'row', alignItems: 'center', paddingRight: space.xs },
  // Stays at the top when the cell next to it grows for an error.
  text: { flex: 1, alignSelf: 'flex-start', paddingLeft: space.m + 2, paddingTop: space.s + 2, paddingBottom: space.xs },
  label: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.s, paddingRight: space.s },
  name: { fontFamily: fonts.semi },
  input: {
    // Android cuts off letters when the line height of an input is fixed.
    fontFamily: fonts.body,
    fontSize: 17,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: space.xs,
    color: colors.ink,
    outlineWidth: 0,
  },
  note: { paddingBottom: space.s, paddingRight: space.s },
  frame: {
    ...StyleSheet.absoluteFill,
    margin: -1,
    borderWidth: 3,
    borderColor: colors.green,
    borderRadius: corner,
    pointerEvents: 'none',
  },
  wrong: { borderColor: colors.danger },
  search: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingLeft: space.m,
    borderRadius: corner,
    backgroundColor: colors.white,
  },
  searchInput: { flex: 1, paddingVertical: space.m },
});

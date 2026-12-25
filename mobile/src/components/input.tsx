import { useState, type ComponentProps } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { colors, radius, space, type } from '@/lib/theme';

type FieldProps = ComponentProps<typeof TextInput> & {
  label: string;
  /** For a search field, where the placeholder says enough. Screen readers still get the label. */
  hideLabel?: boolean;
  error?: string;
  /** Something to know before typing. An error takes its place. */
  help?: string;
  /** Good news about what they typed. */
  good?: string;
  icon?: string;
};

export function Field({ label, hideLabel, help, error, good, icon, secureTextEntry, style, ...props }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View style={styles.field}>
      {!hideLabel && <Text kind="strong">{label}</Text>}
      <View style={[styles.box, focused && styles.focused, !!error && styles.wrong]}>
        {icon && <Icon name={icon} size={22} color={focused ? colors.green : colors.muted} />}
        <TextInput
          placeholderTextColor={colors.muted}
          {...props}
          accessibilityLabel={error ? `${label}. ${error}` : label}
          secureTextEntry={secureTextEntry && hidden}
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
        {secureTextEntry && (
          <Touch
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden(!hidden)}
            corners={radius.s}
            style={styles.show}
            outer={styles.showPlace}
          >
            <Text kind="strong" tone="green">
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Touch>
        )}
      </View>
      {(error || good || help) && (
        <Text
          kind="small"
          tone={error ? 'danger' : good ? 'green' : 'muted'}
          accessibilityLiveRegion={error || good ? 'polite' : 'none'}
        >
          {error || good || help}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s },
  box: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: space.m,
    borderRadius: radius.s,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  focused: { borderColor: colors.green },
  wrong: { borderColor: colors.danger },
  input: {
    ...type.body,
    flex: 1,
    minWidth: 0,
    // Android cuts off letters when the line height of an input is fixed.
    lineHeight: undefined,
    paddingVertical: space.m,
    color: colors.ink,
    outlineWidth: 0,
  },
  show: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.m },
  showPlace: { marginRight: -space.m },
});

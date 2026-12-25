import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Touch } from '@/components/touch';
import { goBack } from '@/lib/links';
import { openSheet } from '@/lib/sheet';
import { colors, edge, fonts, space } from '@/lib/theme';
import { regionName, regionParts } from './names';

const KEY = 'school-region';
const ALL = 'All regions';

// The region they chose, or an empty text for all regions. Null when they never chose, and undefined
// until the phone has looked. It isn't in the cache, because guests keep theirs too.
let chosen: string | null | undefined;
const listeners = new Set<() => void>();

function set(region: string | null) {
  chosen = region;
  listeners.forEach((listener) => listener());
}

AsyncStorage.getItem(KEY).then(
  (kept) => chosen === undefined && set(kept),
  () => chosen === undefined && set(null),
);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useRegion = () => useSyncExternalStore(subscribe, () => chosen, () => chosen);

export function chooseRegion(region: string) {
  set(region);
  // When it can't be kept, they are asked again next time.
  AsyncStorage.setItem(KEY, region).catch(() => {});
}

type RowsProps = { regions: string[]; value?: string; onPick: (region: string) => void };

export function RegionRows({ regions, value, onPick }: RowsProps) {
  return [...regions, ''].map((region, i) => {
    const { name, rest } = region ? regionParts(region) : { name: ALL };
    const on = region === value;
    return (
      <Touch
        key={region}
        accessibilityRole={value === undefined ? 'button' : 'radio'}
        aria-checked={value === undefined ? undefined : on}
        onPress={() => onPick(region)}
        style={[styles.choice, on && styles.on]}
      >
        <View style={[styles.words, i > 0 && styles.line]}>
          <Text kind="strong" style={styles.name}>
            {name}
          </Text>
          {rest && (
            <Text kind="small" tone="muted">
              {rest}
            </Text>
          )}
          {on && <Icon name="check" />}
        </View>
      </Touch>
    );
  });
}

type PickerProps = { regions?: string[]; value: string; onPick: (region: string) => void };

/** Says which region the list is about, in the green header. It opens the others. */
export function RegionPicker({ regions, value, onPick }: PickerProps) {
  const name = value ? regionName(value) : ALL;
  const open = () =>
    openSheet({
      title: 'Region',
      long: true,
      content: (
        <RegionRows
          regions={regions ?? []}
          value={value}
          onPick={(region) => {
            onPick(region);
            goBack();
          }}
        />
      ),
    });
  return (
    <Touch
      accessibilityLabel={`Region: ${name}`}
      accessibilityHint="Opens the list of regions"
      disabled={!regions}
      dark
      onPress={open}
      style={styles.picker}
      outer={styles.pickerPlace}
    >
      <Text tone="white" numberOfLines={1} style={styles.picked}>
        {name}
      </Text>
      <Icon name="down" color={colors.white} />
    </Touch>
  );
}

const styles = StyleSheet.create({
  choice: { paddingLeft: edge },
  on: { backgroundColor: colors.tint },
  words: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingRight: edge, paddingVertical: space.s },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  name: { flex: 1 },
  picker: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  pickerPlace: { alignSelf: 'flex-start', maxWidth: '100%' },
  picked: { flexShrink: 1, fontFamily: fonts.semi, fontSize: 17 },
});

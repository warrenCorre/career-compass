import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Chip, Option, Sheet } from '@/components/controls';
import { Field } from '@/components/input';
import type { SchoolQuery } from '@/lib/api';
import { colors, space } from '@/lib/theme';

const TYPES = [
  { value: 'state', title: 'State' },
  { value: 'local', title: 'Local' },
  { value: 'private', title: 'Private' },
] as const;

/** "Region III (Central Luzon)" is long for a chip, and "Central Luzon" says enough. */
const shortRegion = (region: string) => /\((.+)\)$/.exec(region)?.[1] ?? region;

type Props = {
  text: string;
  onText: (text: string) => void;
  query: SchoolQuery;
  onQuery: (change: Partial<SchoolQuery>) => void;
  /** Known once the first schools have arrived. */
  regions?: string[];
};

export function SchoolSearch({ text, onText, query, onQuery, regions }: Props) {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <View>
        <Field
          label="School or city"
          hideLabel
          placeholder="School or city"
          icon="search"
          value={text}
          onChangeText={onText}
          maxLength={100}
          autoCorrect={false}
          returnKeyType="search"
          style={styles.input}
        />
        {!!text && (
          <View style={styles.clear}>
            <IconButton icon="close" label="Clear the search" color={colors.muted} onPress={() => onText('')} />
          </View>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.strip}
        contentContainerStyle={styles.chips}
      >
        <Chip
          title={query.region ? shortRegion(query.region) : 'Region'}
          role="button"
          icon="down"
          on={!!query.region}
          onPress={() => regions && setPicking(true)}
        />
        {TYPES.map(({ value, title }) => (
          <Chip
            key={value}
            title={title}
            on={query.type === value}
            onPress={() => onQuery({ type: query.type === value ? undefined : value })}
          />
        ))}
      </ScrollView>
      <Sheet title="Region" visible={picking} onClose={() => setPicking(false)}>
        {['', ...(regions ?? [])].map((region) => (
          <Option
            key={region}
            title={region || 'All regions'}
            on={region === query.region}
            onPress={() => {
              onQuery({ region });
              setPicking(false);
            }}
          />
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  input: { paddingRight: space.xxl },
  clear: { position: 'absolute', right: 2, top: 2 },
  strip: { flexGrow: 0, marginHorizontal: -space.l },
  chips: { gap: space.s, paddingHorizontal: space.l, paddingVertical: space.xs },
});

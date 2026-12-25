import { Linking, StyleSheet, View } from 'react-native';

import { Link } from '@/components/button';
import { Text } from '@/components/text';
import type { School } from '@/lib/api';
import { notify } from '@/lib/notice';
import { colors, edge, fonts, space } from '@/lib/theme';
import { schoolName, schoolPlace } from './names';

const TYPES = { state: 'State school.', local: 'Local college.', private: 'Private school.' };

/** A school in the list. Only its website can be opened. */
export function SchoolRow({ school }: { school: School }) {
  const { type, website } = school;
  const name = schoolName(school.name);
  return (
    <View style={styles.row}>
      <View accessible style={styles.words}>
        <Text kind="strong">{name}</Text>
        <Text kind="small" tone="muted">
          {type && <Text kind="small" style={styles.type}>{`${TYPES[type]} `}</Text>}
          {schoolPlace(school)}
        </Text>
      </View>
      {website && (
        <View>
          <Link
            title="Website"
            label={`Website of ${name}`}
            onPress={() => Linking.openURL(website).catch(() => notify(`Couldn't open ${website}`))}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    marginLeft: edge,
    paddingRight: edge,
    paddingVertical: space.m,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  words: { flex: 1, gap: 2 },
  type: { fontFamily: fonts.semi },
});

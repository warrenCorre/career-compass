import { Linking, StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Text } from '@/components/text';
import type { School } from '@/lib/api';
import { notify } from '@/lib/notice';
import { colors, radius, space } from '@/lib/theme';

const KINDS = { state: 'State school', local: 'Local college', private: 'Private school' };

/** The city and province. CHED's addresses can start with a street, and some name the city twice. */
const placeOf = ({ address, region }: School) => address?.split(/\s*,\s*/).slice(-2).join(', ') || region;

/** A school in the list, which is one white block: the first and last row have its round corners. */
export function SchoolRow({ school, first, last }: { school: School; first: boolean; last: boolean }) {
  const { name, website } = school;
  const kind = school.type && KINDS[school.type];
  const free = school.free_tuition
    ? 'Free tuition if you qualify'
    : school.type === 'local' && 'Free tuition if CHED recognizes it';
  return (
    <View style={[styles.block, first && styles.first, last && styles.last]}>
      {!first && <View style={styles.divider} />}
      <View style={styles.row}>
        <View style={styles.words}>
          <Text kind="strong">{name}</Text>
          <Text kind="small" tone="muted">
            {[placeOf(school), kind].filter(Boolean).join(' · ')}
          </Text>
          {free && (
            <Text kind="caption" style={[styles.free, !school.free_tuition && styles.maybe]}>
              {free}
            </Text>
          )}
        </View>
        {website && (
          <IconButton
            icon="open"
            label={`Open the website of ${name}`}
            color={colors.green}
            onPress={() => Linking.openURL(website).catch(() => notify(`Couldn't open ${website}`))}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.white },
  first: { borderTopLeftRadius: radius.m, borderTopRightRadius: radius.m },
  last: { borderBottomLeftRadius: radius.m, borderBottomRightRadius: radius.m },
  divider: { height: 1, marginHorizontal: space.l, backgroundColor: colors.line },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingRight: space.xs },
  words: { flex: 1, gap: 2, paddingLeft: space.l, paddingRight: space.m, paddingVertical: space.m },
  free: {
    alignSelf: 'flex-start',
    marginTop: space.xs,
    paddingHorizontal: space.m,
    paddingVertical: space.xs,
    borderRadius: radius.s,
    overflow: 'hidden',
    color: colors.greenDark,
    backgroundColor: colors.greenSoft,
  },
  maybe: { color: colors.muted, backgroundColor: colors.page },
});

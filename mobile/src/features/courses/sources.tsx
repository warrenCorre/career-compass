import { StyleSheet, View } from 'react-native';

import { LinkOut } from '@/components/button';
import { Expandable } from '@/components/controls';
import { Group } from '@/components/list';
import { Text } from '@/components/text';
import type { CourseDetail } from '@/lib/api';
import { space } from '@/lib/theme';

/** Where the facts come from. The licence of O*NET asks for its name, and for what we changed. */
export function Sources({ jobs, pay, sources: [jobSource, paySource] }: CourseDetail) {
  return (
    <View style={styles.sources}>
      <Group>
        <Expandable
          title="Sources"
          detail={() => (
            <Text kind="small" tone="muted">
              {[jobs.length > 0 && 'O*NET (United States)', pay && 'PSA', 'PRC']
                .filter(Boolean)
                .join(', ')}
            </Text>
          )}
        >
          {jobs.length > 0 && (
            <>
              <Text kind="small">
                Jobs: {jobSource.name}, {jobSource.publisher}, CC BY 4.0, shortened. They describe
                work in the United States, so some details are different here.
              </Text>
              <LinkOut title="O*NET" url={jobSource.url} />
            </>
          )}
          {pay && (
            <Text kind="small">
              Pay: {paySource.name}, {paySource.publisher} (PSA).
            </Text>
          )}
          <Text kind="small">
            Board exam: exam schedule of the Professional Regulation Commission (PRC).
          </Text>
        </Expandable>
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  // The row has its own space above its text.
  sources: { marginTop: -space.m },
});

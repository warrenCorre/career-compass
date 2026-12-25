import { Group, Row, Section } from '@/components/list';
import { RowShapes } from '@/components/shapes';
import { Loading } from '@/components/state';
import { useCategories } from '@/lib/data';
import { openField } from '@/lib/links';

/** Every field by name, for a student who would rather look first. */
export function Fields() {
  const { data, error, retry } = useCategories();
  return (
    <Section title="Browse courses">
      {data ? (
        <Group>
          {data.map(({ id, name }) => (
            <Row key={id} title={name} onPress={() => openField(id)} />
          ))}
        </Group>
      ) : (
        <Loading error={error} retry={retry}>
          <RowShapes count={8} />
        </Loading>
      )}
    </Section>
  );
}

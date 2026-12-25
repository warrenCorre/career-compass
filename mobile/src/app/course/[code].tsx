import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fit } from '@/components/fit';
import { Bar, Shapes } from '@/components/shapes';
import { Body, Button, Heading, LinkOut, Loading, Point, Problem } from '@/components/ui';
import { getCourse, getSaved, setSaved, type CourseDetail } from '@/lib/api';
import { useLoad, useSession } from '@/lib/hooks';
import { instantSwitch } from '@/lib/instant';
import { colors, fonts } from '@/lib/theme';

const pesos = (amount: number) => `₱${String(amount).replace(/\B(?=(\d{3})+$)/g, ',')}`;

export default function CourseScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { bottom } = useSafeAreaInsets();
  const signedIn = useSession().status === 'signedIn';
  const { data, error, retry } = useLoad(
    useCallback(async () => {
      const [course, saved] = await Promise.all([getCourse(code), signedIn ? getSaved() : []]);
      return { course, saved: saved.some((c) => c.code === code) };
    }, [code, signedIn]),
  );
  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
      {data ? (
        <Course {...data} />
      ) : (
        <Loading error={error} retry={retry}>
          <Shapes>
            <Bar height={30} />
            <Bar width="65%" height={30} />
            <Bar width="35%" />
            <Bar height={54} round={27} />
            <Bar width="60%" height={24} style={styles.sectionShape} />
            <Bar />
            <Bar />
            <Bar width="80%" />
          </Shapes>
        </Loading>
      )}
    </ScrollView>
  );
}

function Course({ course, saved }: { course: CourseDetail; saved: boolean }) {
  const { status } = useSession();
  const { exam, guide, jobs, pay } = course;
  return (
    <>
      <View style={styles.intro}>
        <Heading>{course.name}</Heading>
        <Body>{course.field}</Body>
      </View>
      {guide && <Body style={styles.summary}>{guide.summary}</Body>}
      {status === 'signedIn' ? (
        <Save code={course.code} saved={saved} />
      ) : (
        <Fit field={course.field} />
      )}

      {jobs.length > 0 && (
        <View>
          <Heading style={styles.section}>Jobs it can lead to</Heading>
          {jobs.map((job) => (
            <Job
              key={job.code}
              title={job.title}
              text={guide?.jobs.find((j) => j.code === job.code)?.text ?? job.description}
              tasks={job.tasks}
            />
          ))}
        </View>
      )}

      {pay && (
        <View style={styles.pay}>
          <Text style={styles.payLabel}>Average monthly pay, {pay.year}</Text>
          <Text style={styles.amount}>{pesos(pay.monthly)}</Text>
          <Text style={styles.payText}>
            {pay.industry
              ? `${pay.industry}. The average for all industries is ${pesos(pay.monthly_all)}.`
              : 'All industries, because this course leads to many of them.'}
          </Text>
          <Text style={styles.payText}>
            This counts everyone in the industry, new and experienced, in workplaces with 10 or more
            people. It isn&apos;t a starting salary for the jobs above.
          </Text>
        </View>
      )}

      {guide && (
        <>
          <Points title="This could suit you if" lines={guide.good_fit} />
          <Points title="Think about" lines={guide.think_about} />
        </>
      )}

      {exam && (
        <View style={styles.points}>
          <Heading style={styles.section}>Board exam</Heading>
          <Body style={styles.ink}>
            After you graduate, you take the government&apos;s licensure exam for {exam.name}. The
            Professional Regulation Commission (PRC) holds it.
          </Body>
          <LinkOut title="See exam schedules at PRC" url={exam.url} />
        </View>
      )}

      <View style={styles.points}>
        <Heading style={styles.section}>Next steps</Heading>
        <Body>
          CHED lists schools whose courses have a high quality rating and can carry its merit
          scholarship.
        </Body>
        <LinkOut
          title="Search that list at CHED"
          url="https://bpms.ched.gov.ph/priority-lists"
        />
        <Button title="Find a school near you" kind="outline" onPress={() => router.push('/schools')} />
        <Button title="Ways to pay for college" kind="outline" onPress={() => router.push('/aid')} />
      </View>

      <View style={styles.sources}>
        <Text style={styles.source}>
          Jobs are from the {course.sources[0].name} by the {course.sources[0].publisher}, used
          under CC BY 4.0 and shortened. They describe work in the United States, so some details are
          different here.
        </Text>
        <Text style={styles.source}>
          Pay is from the {course.sources[1].name}, by the {course.sources[1].publisher}.
        </Text>
      </View>
    </>
  );
}

function Save({ code, saved: initial }: { code: string; saved: boolean }) {
  const [{ saved, problem }, setShown] = useState({ saved: initial, problem: '' });
  const [toggle] = useState(() =>
    instantSwitch(
      initial,
      (on) => setSaved(code, on),
      (on, message) => setShown({ saved: on, problem: message }),
    ),
  );

  return (
    <>
      <Button
        title={saved ? 'Saved. Tap to remove' : 'Save this course'}
        kind={saved ? 'outline' : 'primary'}
        onPress={toggle}
      />
      {!!problem && <Problem message={problem} />}
    </>
  );
}

function Job({ title, text, tasks }: { title: string; text: string; tasks: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.job}>
      <Text style={styles.jobTitle}>{title}</Text>
      <Body>{text}</Body>
      {open && tasks.map((task) => <Point key={task} text={task} />)}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${open ? 'Hide' : 'Show'} main tasks of ${title}`}
        hitSlop={8}
        onPress={() => setOpen(!open)}
        style={styles.toggle}
      >
        <Text style={styles.toggleText}>{open ? 'Hide main tasks' : 'Show main tasks'}</Text>
      </Pressable>
    </View>
  );
}

function Points({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={styles.points}>
      <Heading style={styles.section}>{title}</Heading>
      {lines.map((line) => (
        <Point key={line} text={line} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionShape: { marginTop: 24 },
  content: { paddingHorizontal: 24, paddingTop: 8, gap: 24 },
  intro: { gap: 6 },
  summary: { fontSize: 17, lineHeight: 26, color: colors.ink },
  section: { fontSize: 22, lineHeight: 28 },
  job: { gap: 6, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  jobTitle: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23, color: colors.ink },
  toggle: { alignSelf: 'flex-start', paddingVertical: 4 },
  toggleText: { fontFamily: fonts.bold, fontSize: 15, color: colors.green },
  pay: { gap: 6, padding: 20, borderRadius: 18, backgroundColor: colors.greenSoft },
  payLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
  amount: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 42, color: colors.greenDark },
  payText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink },
  points: { gap: 8 },
  ink: { color: colors.ink },
  sources: { gap: 8 },
  source: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.muted },
});

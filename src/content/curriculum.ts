import type { Lesson, Unit } from './types';
import { UNITS_A } from './lessonsA';
import { UNITS_B } from './lessonsB';

export const UNITS: Unit[] = [...UNITS_A, ...UNITS_B];

export const ALL_LESSONS: { lesson: Lesson; unit: Unit; index: number }[] = UNITS.flatMap((unit) =>
  unit.lessons.map((lesson) => ({ lesson, unit, index: 0 })),
).map((x, i) => ({ ...x, index: i }));

export function findLesson(id: string) {
  return ALL_LESSONS.find((x) => x.lesson.id === id);
}

/** De eerste les die nog niet af is (of de laatste als alles af is). */
export function nextLesson(done: Record<string, { done: boolean }>) {
  return ALL_LESSONS.find((x) => !done[x.lesson.id]?.done) ?? ALL_LESSONS[ALL_LESSONS.length - 1];
}

export function lessonAfter(id: string) {
  const i = ALL_LESSONS.findIndex((x) => x.lesson.id === id);
  return i >= 0 ? ALL_LESSONS[i + 1] : undefined;
}

export function unitProgress(unit: Unit, done: Record<string, { done: boolean }>) {
  const n = unit.lessons.filter((l) => done[l.id]?.done).length;
  return { n, total: unit.lessons.length };
}

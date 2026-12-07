import { get, set, del, keys } from 'idb-keyval';
import type { Score } from './model';
import { demoScores } from './demos';

const PREFIX = 'score:';

export async function listScores(): Promise<Score[]> {
  try {
    const ks = (await keys()).filter((k) => typeof k === 'string' && k.startsWith(PREFIX)) as string[];
    const list = await Promise.all(ks.map((k) => get<Score>(k)));
    return (list.filter(Boolean) as Score[]).sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function getScore(id: string): Promise<Score | undefined> {
  const demo = demoScores().find((d) => d.id === id);
  if (demo) return demo;
  return get<Score>(PREFIX + id);
}

export async function saveScore(s: Score) {
  await set(PREFIX + s.id, s);
}

export async function deleteScore(id: string) {
  await del(PREFIX + id);
}

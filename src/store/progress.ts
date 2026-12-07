import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SongDef } from '../theory/songs';
import type { VoicingStyle } from '../theory/voicing';

export type TaskId = 'warmup' | 'lesson' | 'reading' | 'play';

export interface DayLog {
  tasks: Partial<Record<TaskId, boolean>>;
  minutes: number;
}

export interface ReadingStat {
  seen: number;
  correct: number;
  totalMs: number;
}

export interface ReadingSession {
  date: string;
  level: number;
  correct: number;
  total: number;
  avgMs: number;
}

export interface Settings {
  labels: boolean;
  dailyMinutes: number;
  readingInput: 'keys' | 'letters';
  voicingStyle: VoicingStyle;
  volume: number;
}

interface State {
  lessons: Record<string, { done: boolean; at: number; score?: number }>;
  days: Record<string, DayLog>;
  reading: { level: number; stats: Record<string, ReadingStat>; sessions: ReadingSession[]; totalCorrect: number };
  settings: Settings;
  mySongs: SongDef[];
  milestones: Record<string, number>;
  flags: Record<string, boolean>;
  onboarded: boolean;

  completeLesson: (id: string, score?: number) => void;
  markTask: (t: TaskId, minutes?: number) => void;
  addMinutes: (m: number) => void;
  recordNote: (key: string, correct: boolean, ms: number) => void;
  finishReading: (s: Omit<ReadingSession, 'date'>) => void;
  setReadingLevel: (l: number) => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  saveSong: (s: SongDef) => void;
  deleteSong: (id: string) => void;
  setFlag: (k: string) => void;
  earn: (id: string) => void;
  setOnboarded: () => void;
  importData: (json: string) => boolean;
  resetAll: () => void;
}

export const todayKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const initial = {
  lessons: {},
  days: {},
  reading: { level: 1, stats: {}, sessions: [], totalCorrect: 0 },
  settings: { labels: true, dailyMinutes: 12, readingInput: 'keys' as const, voicingStyle: 'seventh' as VoicingStyle, volume: -4 },
  mySongs: [],
  milestones: {},
  flags: {},
  onboarded: false,
};

const TASK_MINUTES: Record<TaskId, number> = { warmup: 2, lesson: 5, reading: 3, play: 3 };

export const useProgress = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      completeLesson: (id, score) =>
        set((s) => ({ lessons: { ...s.lessons, [id]: { done: true, at: Date.now(), score } } })),
      markTask: (t, minutes) =>
        set((s) => {
          const k = todayKey();
          const day = s.days[k] ?? { tasks: {}, minutes: 0 };
          if (day.tasks[t]) return {};
          return { days: { ...s.days, [k]: { tasks: { ...day.tasks, [t]: true }, minutes: day.minutes + (minutes ?? TASK_MINUTES[t]) } } };
        }),
      addMinutes: (m) =>
        set((s) => {
          const k = todayKey();
          const day = s.days[k] ?? { tasks: {}, minutes: 0 };
          return { days: { ...s.days, [k]: { ...day, minutes: day.minutes + m } } };
        }),
      recordNote: (key, correct, ms) =>
        set((s) => {
          const st = s.reading.stats[key] ?? { seen: 0, correct: 0, totalMs: 0 };
          return {
            reading: {
              ...s.reading,
              totalCorrect: s.reading.totalCorrect + (correct ? 1 : 0),
              stats: { ...s.reading.stats, [key]: { seen: st.seen + 1, correct: st.correct + (correct ? 1 : 0), totalMs: st.totalMs + Math.min(ms, 15000) } },
            },
          };
        }),
      finishReading: (sess) =>
        set((s) => ({ reading: { ...s.reading, sessions: [...s.reading.sessions.slice(-199), { ...sess, date: todayKey() }] } })),
      setReadingLevel: (l) => set((s) => ({ reading: { ...s.reading, level: l } })),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      saveSong: (song) =>
        set((s) => {
          const others = s.mySongs.filter((x) => x.id !== song.id);
          return { mySongs: [...others, song] };
        }),
      deleteSong: (id) => set((s) => ({ mySongs: s.mySongs.filter((x) => x.id !== id) })),
      setFlag: (k) => set((s) => ({ flags: { ...s.flags, [k]: true } })),
      earn: (id) => {
        if (get().milestones[id]) return;
        set((s) => ({ milestones: { ...s.milestones, [id]: Date.now() } }));
      },
      setOnboarded: () => set({ onboarded: true }),
      importData: (json) => {
        try {
          const data = JSON.parse(json);
          const st = data.state ?? data;
          if (!st || typeof st !== 'object' || !('lessons' in st)) return false;
          set({ ...initial, ...st });
          return true;
        } catch {
          return false;
        }
      },
      resetAll: () => set({ ...initial }),
    }),
    { name: 'jazzkeys-progress', version: 1 },
  ),
);

// ---------- Afgeleide gegevens ----------

export function streakOf(days: Record<string, DayLog>): number {
  const practiced = (k: string) => {
    const d = days[k];
    return !!d && Object.values(d.tasks).some(Boolean);
  };
  let streak = 0;
  const d = new Date();
  // vandaag telt mee als er al geoefend is; anders begint de reeks gisteren
  if (!practiced(todayKey(d))) d.setDate(d.getDate() - 1);
  while (practiced(todayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function bestStreak(days: Record<string, DayLog>): number {
  const keys = Object.keys(days)
    .filter((k) => Object.values(days[k].tasks).some(Boolean))
    .sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of keys) {
    const d = new Date(k + 'T12:00:00');
    if (prev && Math.round((d.getTime() - prev.getTime()) / 86400000) === 1) run++;
    else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export function lastNDays(days: Record<string, DayLog>, n: number) {
  const out: { key: string; label: string; log?: DayLog }[] = [];
  const d = new Date();
  d.setDate(d.getDate() - (n - 1));
  for (let i = 0; i < n; i++) {
    const key = todayKey(d);
    out.push({ key, label: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()], log: days[key] });
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function exportProgress(): string {
  const raw = localStorage.getItem('jazzkeys-progress') ?? '{}';
  return raw;
}

// API-sleutel apart bewaren (wordt niet geëxporteerd)
const KEY_NAME = 'jazzkeys-anthropic-key';
export const apiKeyStore = {
  get: () => localStorage.getItem(KEY_NAME) ?? '',
  set: (k: string) => (k ? localStorage.setItem(KEY_NAME, k.trim()) : localStorage.removeItem(KEY_NAME)),
};

import type { VoicingStyle } from '../theory/voicing';

export type ShowStyle = VoicingStyle | 'close' | 'root';

export interface ShowSpec {
  chord?: string;
  notes?: number[];
  style?: ShowStyle;
  labels?: 'interval' | 'names' | 'none';
  range?: [number, number];
  mark?: 'rh' | 'lh' | 'hint';
}

export interface ListenItem {
  label: string;
  caption?: string;
  chord?: string;
  chords?: string[];
  notes?: number[];
  sequence?: number[][];
  style?: ShowStyle;
  arpeggio?: boolean;
  melody?: string;
  swing?: boolean;
  bpm?: number;
}

export interface TapAnswer {
  chord?: string;
  pcs?: number[];
  notes?: number[];
}

export type Step =
  | { kind: 'text'; title?: string; body: string; show?: ShowSpec }
  | { kind: 'listen'; title?: string; body?: string; items: ListenItem[] }
  | { kind: 'tap'; prompt: string; answer: TapAnswer; range?: [number, number]; hint?: string; explain?: string }
  | { kind: 'choice'; prompt: string; options: string[]; correct: number; explain: string; show?: ShowSpec; staff?: { notes: string[]; clef: 'treble' | 'bass' | 'grand'; chord?: boolean } }
  | { kind: 'play'; title: string; body?: string; chart?: string; songId?: string; level?: number; style: VoicingStyle; bpm: number; beatsPerBar?: number; key?: string }
  | { kind: 'melody'; title: string; body?: string; melody: string; bpm: number; hand?: 'L' | 'R'; chords?: string; beatsPerBar?: number }
  | { kind: 'staff'; prompt: string; notes: string[]; clef: 'treble' | 'bass'; explain?: string }
  | { kind: 'staffshow'; title?: string; body?: string; items: { notes: string[]; above?: string; below?: string }[]; clef: 'treble' | 'bass' | 'grand' }
  | { kind: 'jazzify'; title?: string; songId: string; levels: number[]; body?: string }
  | { kind: 'trio'; title: string; body?: string; songId: string; bpm?: number; piano?: boolean; bass?: boolean; drums?: boolean }
  | { kind: 'scale'; title?: string; body?: string; root: string; scale: string }
  | { kind: 'circle'; title?: string; body?: string }
  | { kind: 'link'; title: string; body: string; to: string; label: string };

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  minutes: number;
  steps: Step[];
}

export interface Unit {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  lessons: Lesson[];
}

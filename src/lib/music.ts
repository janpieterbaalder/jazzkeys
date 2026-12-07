import { chordSymbol, parseChord, type Chord } from '../theory/chords';
import { closeVoicing, rootPosition, voiceChord, type Voicing } from '../theory/voicing';
import type { ShowStyle } from '../content/types';
import { initAudio, playNotes, triggerNote, now, releaseAll } from '../audio/engine';
import { parseMelody, type MelodyNote } from '../theory/songs';

export const EMPTY_VOICING: Voicing = { lh: [], rh: [], labels: {} };

export function voicingOfChord(c: Chord, style: ShowStyle = 'seventh', prev?: Voicing): Voicing {
  if (style === 'root') {
    const r = rootPosition(c, 65);
    return { lh: [], rh: r.notes, labels: r.labels };
  }
  if (style === 'close') {
    const r = closeVoicing(c, 64);
    return { lh: [], rh: r.notes, labels: r.labels };
  }
  return voiceChord(c, style, prev);
}

export function voicingOf(sym: string, style: ShowStyle = 'seventh', prev?: Voicing): Voicing {
  const c = parseChord(sym);
  return c ? voicingOfChord(c, style, prev) : EMPTY_VOICING;
}

export function allNotes(v: Voicing) {
  return [...v.lh, ...v.rh];
}

export function playVoicing(v: Voicing, opts: { dur?: number; arpeggio?: boolean } = {}) {
  return playNotes(allNotes(v), { dur: opts.dur ?? 2.4, stagger: opts.arpeggio ? 0.22 : 0.012, velocity: 0.62 });
}

export function playChordSym(sym: string, style?: ShowStyle) {
  const c = parseChord(sym);
  if (!c) return;
  const st: ShowStyle = style ?? (c.type === 'maj' || c.type === 'm' ? 'triad' : 'twoHand');
  return playVoicing(voicingOfChord(c, st));
}

export function prettyChord(sym: string) {
  const c = parseChord(sym);
  return c ? chordSymbol(c) : sym;
}

/** Plan noten op de audioklok; geeft een stopfunctie terug. */
let activeTimers: number[] = [];
export function cancelScheduled() {
  activeTimers.forEach((t) => clearTimeout(t));
  activeTimers = [];
  releaseAll();
}

export async function playTimeline(
  steps: { notes: number[]; at: number; dur: number; vel?: number }[],
  bpm: number,
  onStep?: (i: number) => void,
): Promise<() => void> {
  await initAudio();
  cancelScheduled();
  const spb = 60 / bpm;
  const t0 = now() + 0.08;
  const timers: number[] = [];
  steps.forEach((s, i) => {
    s.notes.forEach((m) => triggerNote(m, s.dur * spb * 0.96, t0 + s.at * spb, s.vel ?? 0.7));
    if (onStep) timers.push(window.setTimeout(() => onStep(i), (s.at * spb + 0.08) * 1000));
  });
  const last = steps.reduce((mx, s) => Math.max(mx, s.at + s.dur), 0);
  if (onStep) timers.push(window.setTimeout(() => onStep(-1), (last * spb + 0.2) * 1000));
  activeTimers.push(...timers);
  return () => {
    timers.forEach((t) => clearTimeout(t));
    releaseAll();
  };
}

/** Swing: achtsten op de "en" schuiven naar 2/3 van de tel. */
export function swingTime(beat: number, on: boolean) {
  if (!on) return beat;
  const whole = Math.floor(beat + 1e-6);
  const frac = beat - whole;
  if (Math.abs(frac - 0.5) < 0.02) return whole + 2 / 3;
  return beat;
}

export function melodySteps(text: string, swing = false) {
  const notes = parseMelody(text, 0);
  return notes
    .filter((n): n is MelodyNote & { midi: number } => n.midi !== null)
    .map((n) => {
      const s = swingTime(n.start, swing);
      const e = swingTime(n.start + n.beats, swing);
      return { notes: [n.midi], at: s, dur: Math.max(0.2, e - s), vel: 0.78 };
    });
}

// Noten, spelling en toonsoorten. Internationale notennamen (C, C#, Db, ...).

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

export const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Een gespelde toonklasse: letter (0=C … 6=B) + verhoging/verlaging (-2..2). */
export interface Spelled {
  letter: number;
  acc: number;
}

/** Een gespelde toonhoogte met octaaf (wetenschappelijke notatie, C4 = centrale C). */
export interface Pitch extends Spelled {
  octave: number;
}

export const pcOf = (n: Spelled) => mod(LETTER_PC[n.letter] + n.acc, 12);
export const midiOf = (p: Pitch) => (p.octave + 1) * 12 + LETTER_PC[p.letter] + p.acc;

export function accText(acc: number, fancy = true): string {
  if (fancy) return ['𝄫', '♭', '', '♯', '𝄪'][acc + 2] ?? '';
  return ['bb', 'b', '', '#', '##'][acc + 2] ?? '';
}

export function noteName(n: Spelled, fancy = true): string {
  return LETTERS[n.letter] + accText(n.acc, fancy);
}

export function pitchName(p: Pitch, fancy = true): string {
  return noteName(p, fancy) + p.octave;
}

const NOTE_RE = /^([A-Ga-g])(𝄫|𝄪|bb|##|b|#|♭|♯|x)?/;

export function parseSpelled(s: string): { note: Spelled; rest: string } | null {
  const m = s.trim().match(NOTE_RE);
  if (!m) return null;
  const letter = LETTERS.indexOf(m[1].toUpperCase() as (typeof LETTERS)[number]);
  const a = m[2] ?? '';
  const acc =
    a === 'b' || a === '♭' ? -1 : a === '#' || a === '♯' ? 1 : a === 'bb' || a === '𝄫' ? -2 : a === '##' || a === 'x' || a === '𝄪' ? 2 : 0;
  return { note: { letter, acc }, rest: s.trim().slice(m[0].length) };
}

export function parsePitch(s: string): Pitch | null {
  const r = parseSpelled(s);
  if (!r) return null;
  const oct = parseInt(r.rest, 10);
  if (Number.isNaN(oct)) return null;
  return { ...r.note, octave: oct };
}

export function midiFromName(s: string): number {
  const p = parsePitch(s);
  if (!p) throw new Error('Onbekende noot: ' + s);
  return midiOf(p);
}

// ---------- Intervallen ----------

/** Interval als graad (1 = prime, 3 = terts, 9 = none …) + aantal halve tonen. */
export interface Interval {
  deg: number;
  semis: number;
  label: string;
}

const MAJOR_PERFECT: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12, 9: 14, 10: 16, 11: 17, 12: 19, 13: 21 };

/** '1', 'b3', '#5', 'bb7', '9', '#11', 'b13' → Interval */
export function iv(code: string): Interval {
  const m = code.match(/^(bb|b|##|#)?(\d+)$/);
  if (!m) throw new Error('Onbekend interval ' + code);
  const mod = m[1] === 'b' ? -1 : m[1] === 'bb' ? -2 : m[1] === '#' ? 1 : m[1] === '##' ? 2 : 0;
  const deg = parseInt(m[2], 10);
  return { deg, semis: MAJOR_PERFECT[deg] + mod, label: code };
}

export function transpose(root: Spelled, interval: Interval): Spelled {
  const letter = mod(root.letter + interval.deg - 1, 7);
  const target = pcOf(root) + interval.semis;
  const acc = mod(target - LETTER_PC[letter] + 6, 12) - 6;
  return { letter, acc };
}

/** Mooie weergave van een intervalcode: b7 → ♭7 */
export function ivText(code: string): string {
  return code.replace('bb', '𝄫').replace('b', '♭').replace('##', '𝄪').replace('#', '♯');
}

export const INTERVAL_NAMES: Record<number, string> = {
  0: 'prime',
  1: 'kleine secunde',
  2: 'grote secunde',
  3: 'kleine terts',
  4: 'grote terts',
  5: 'kwart',
  6: 'tritonus',
  7: 'kwint',
  8: 'kleine sext',
  9: 'grote sext',
  10: 'kleine septiem',
  11: 'grote septiem',
  12: 'octaaf',
};

// ---------- Toonsoorten ----------

export interface Key {
  tonic: Spelled;
  mode: 'major' | 'minor';
}

export const MAJOR_KEYS_BY_FIFTHS: Record<number, string> = {
  [-7]: 'Cb', [-6]: 'Gb', [-5]: 'Db', [-4]: 'Ab', [-3]: 'Eb', [-2]: 'Bb', [-1]: 'F',
  0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#',
};

export function keyFromName(name: string): Key {
  // 'G', 'Bb', 'Em', 'C#m'
  const r = parseSpelled(name);
  if (!r) throw new Error('Onbekende toonsoort ' + name);
  return { tonic: r.note, mode: r.rest.startsWith('m') ? 'minor' : 'major' };
}

export function keyName(k: Key, fancy = true): string {
  return noteName(k.tonic, fancy) + (k.mode === 'minor' ? 'm' : '');
}

export function keyLabelNl(k: Key): string {
  return noteName(k.tonic) + (k.mode === 'minor' ? ' mineur' : ' majeur');
}

/** Aantal kruizen (+) of mollen (-) van een toonsoort. */
export function keyFifths(k: Key): number {
  const majorTonic = k.mode === 'minor' ? transpose(k.tonic, iv('b3')) : k.tonic;
  for (const [f, n] of Object.entries(MAJOR_KEYS_BY_FIFTHS)) {
    const s = parseSpelled(n)!.note;
    if (s.letter === majorTonic.letter && s.acc === majorTonic.acc) return Number(f);
  }
  return 0;
}

export const MAJOR_SCALE = ['1', '2', '3', '4', '5', '6', '7'];
export const MINOR_SCALE = ['1', '2', 'b3', '4', '5', 'b6', 'b7'];

export function keyScale(k: Key): Spelled[] {
  return (k.mode === 'major' ? MAJOR_SCALE : MINOR_SCALE).map((c) => transpose(k.tonic, iv(c)));
}

/** Spel een MIDI-noot zo logisch mogelijk binnen een toonsoort. */
export function spellMidi(midi: number, key?: Key | null, preferFlats?: boolean): Pitch {
  const pc = mod(midi, 12);
  if (key) {
    const sc = keyScale(key);
    const hit = sc.find((n) => pcOf(n) === pc);
    if (hit) return withOctave(hit, midi);
    preferFlats = preferFlats ?? keyFifths(key) < 0;
  }
  const flats = preferFlats ?? false;
  const sharpNames = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const flatNames = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const letter = (flats ? flatNames : sharpNames)[pc];
  const acc = mod(pc - LETTER_PC[letter] + 6, 12) - 6;
  return withOctave({ letter, acc }, midi);
}

export function withOctave(n: Spelled, midi: number): Pitch {
  // octaaf zo kiezen dat midiOf(pitch) === midi (let op Cb/B#)
  const base = LETTER_PC[n.letter] + n.acc;
  const octave = Math.round((midi - base) / 12) - 1;
  return { ...n, octave };
}

export function isBlack(midi: number) {
  return [1, 3, 6, 8, 10].includes(mod(midi, 12));
}

export function midiLabel(midi: number, preferFlats = false): string {
  return pitchName(spellMidi(midi, null, preferFlats));
}

export function samePc(a: Spelled, b: Spelled) {
  return pcOf(a) === pcOf(b);
}

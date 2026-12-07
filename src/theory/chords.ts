import { iv, noteName, parseSpelled, pcOf, transpose, type Spelled, mod } from './notes';

export type ChordFamily = 'major' | 'minor' | 'dominant' | 'halfdim' | 'dim' | 'aug' | 'sus';

export interface ChordType {
  id: string;
  /** Achtervoegsel zoals het in een akkoordsymbool staat (internationaal). */
  suffix: string;
  /** Nederlandse omschrijving */
  name: string;
  intervals: string[];
  family: ChordFamily;
  /** Klankkleur in één zin */
  mood: string;
}

const T = (id: string, suffix: string, name: string, intervals: string[], family: ChordFamily, mood: string): ChordType => ({
  id, suffix, name, intervals, family, mood,
});

export const CHORD_TYPES: Record<string, ChordType> = {
  maj: T('maj', '', 'majeur drieklank', ['1', '3', '5'], 'major', 'helder en stabiel'),
  m: T('m', 'm', 'mineur drieklank', ['1', 'b3', '5'], 'minor', 'donker en zacht'),
  dim: T('dim', 'dim', 'verminderd', ['1', 'b3', 'b5'], 'dim', 'gespannen en onrustig'),
  aug: T('aug', 'aug', 'overmatig', ['1', '3', '#5'], 'aug', 'zwevend en dromerig'),
  sus4: T('sus4', 'sus4', 'sus4 (kwart in plaats van terts)', ['1', '4', '5'], 'sus', 'open, wil oplossen'),
  sus2: T('sus2', 'sus2', 'sus2 (secunde in plaats van terts)', ['1', '2', '5'], 'sus', 'open en luchtig'),
  add9: T('add9', 'add9', 'majeur met toegevoegde 9', ['1', '3', '5', '9'], 'major', 'helder met glans'),
  madd9: T('madd9', 'm(add9)', 'mineur met toegevoegde 9', ['1', 'b3', '5', '9'], 'minor', 'melancholiek en warm'),
  '6': T('6', '6', 'sextakkoord', ['1', '3', '5', '6'], 'major', 'zonnig, ouderwets-swingend'),
  m6: T('m6', 'm6', 'mineur sextakkoord', ['1', 'b3', '5', '6'], 'minor', 'mysterieus, filmisch'),
  '69': T('69', '6/9', 'zes-negen akkoord', ['1', '3', '5', '6', '9'], 'major', 'het klassieke jazz-slotakkoord'),
  maj7: T('maj7', 'maj7', 'groot septiemakkoord', ['1', '3', '5', '7'], 'major', 'dromerig en warm'),
  maj9: T('maj9', 'maj9', 'groot septiem met 9', ['1', '3', '5', '7', '9'], 'major', 'rijk en glanzend'),
  'maj7#11': T('maj7#11', 'maj7♯11', 'lydisch groot septiem', ['1', '3', '5', '7', '9', '#11'], 'major', 'ruimtelijk, modern'),
  '7': T('7', '7', 'dominant septiemakkoord', ['1', '3', '5', 'b7'], 'dominant', 'spanning: wil verder'),
  '9': T('9', '9', 'dominant met 9', ['1', '3', '5', 'b7', '9'], 'dominant', 'soulvol en bluesy'),
  '13': T('13', '13', 'dominant met 13', ['1', '3', '5', 'b7', '9', '13'], 'dominant', 'vol en swingend'),
  '7b9': T('7b9', '7♭9', 'dominant met kleine 9', ['1', '3', '5', 'b7', 'b9'], 'dominant', 'dramatisch, wil naar mineur'),
  '7#9': T('7#9', '7♯9', 'dominant met overmatige 9', ['1', '3', '5', 'b7', '#9'], 'dominant', 'rauw en funky'),
  '7#11': T('7#11', '7♯11', 'lydisch dominant', ['1', '3', '5', 'b7', '9', '#11'], 'dominant', 'helder en schuivend'),
  '7alt': T('7alt', '7alt', 'gealtereerd dominant', ['1', '3', 'b7', 'b9', '#9', 'b13'], 'dominant', 'maximale spanning'),
  '7sus4': T('7sus4', '7sus4', 'dominant sus4', ['1', '4', '5', 'b7'], 'sus', 'zwevend, modern'),
  '9sus4': T('9sus4', '9sus4', 'dominant sus4 met 9', ['1', '4', '5', 'b7', '9'], 'sus', 'soulvol en open'),
  m7: T('m7', 'm7', 'klein septiemakkoord', ['1', 'b3', '5', 'b7'], 'minor', 'zacht en warm'),
  m9: T('m9', 'm9', 'klein septiem met 9', ['1', 'b3', '5', 'b7', '9'], 'minor', 'fluweelzacht'),
  m11: T('m11', 'm11', 'klein septiem met 11', ['1', 'b3', '5', 'b7', '9', '11'], 'minor', 'open en modaal'),
  mMaj7: T('mMaj7', 'm(maj7)', 'mineur met grote septiem', ['1', 'b3', '5', '7'], 'minor', 'spannend, als in een detective'),
  m7b5: T('m7b5', 'm7♭5', 'halfverminderd', ['1', 'b3', 'b5', 'b7'], 'halfdim', 'weemoedig, leidt naar mineur'),
  dim7: T('dim7', 'dim7', 'verminderd septiem', ['1', 'b3', 'b5', 'bb7'], 'dim', 'spannend doorgangsakkoord'),
};

/** Alias → type-id. Langste eerst matchen. */
const ALIASES: [string, string][] = [
  ['maj7#11', 'maj7#11'], ['Δ#11', 'maj7#11'], ['∆#11', 'maj7#11'],
  ['m(maj7)', 'mMaj7'], ['mMaj7', 'mMaj7'], ['mmaj7', 'mMaj7'], ['-Δ7', 'mMaj7'], ['mM7', 'mMaj7'],
  ['m7b5', 'm7b5'], ['m7♭5', 'm7b5'], ['-7b5', 'm7b5'], ['ø7', 'm7b5'], ['ø', 'm7b5'],
  ['9sus4', '9sus4'], ['9sus', '9sus4'], ['7sus4', '7sus4'], ['7sus', '7sus4'],
  ['m(add9)', 'madd9'], ['madd9', 'madd9'], ['(add9)', 'add9'], ['add9', 'add9'], ['add2', 'add9'],
  ['maj13', 'maj9'], ['maj9', 'maj9'], ['Δ9', 'maj9'], ['∆9', 'maj9'], ['M9', 'maj9'],
  ['maj7', 'maj7'], ['Maj7', 'maj7'], ['ma7', 'maj7'], ['M7', 'maj7'], ['Δ7', 'maj7'], ['∆7', 'maj7'], ['Δ', 'maj7'], ['∆', 'maj7'],
  ['7alt', '7alt'], ['alt', '7alt'], ['7b9', '7b9'], ['7♭9', '7b9'], ['7#9', '7#9'], ['7♯9', '7#9'], ['7#11', '7#11'], ['7♯11', '7#11'],
  ['dim7', 'dim7'], ['°7', 'dim7'], ['o7', 'dim7'],
  ['6/9', '69'], ['69', '69'],
  ['m11', 'm11'], ['-11', 'm11'], ['m9', 'm9'], ['-9', 'm9'], ['min7', 'm7'], ['m7', 'm7'], ['-7', 'm7'],
  ['m6', 'm6'], ['-6', 'm6'],
  ['13', '13'], ['9', '9'], ['7', '7'], ['6', '6'],
  ['sus4', 'sus4'], ['sus2', 'sus2'], ['sus', 'sus4'], ['2', 'add9'],
  ['dim', 'dim'], ['°', 'dim'], ['o', 'dim'],
  ['aug', 'aug'], ['+', 'aug'],
  ['min', 'm'], ['m', 'm'], ['-', 'm'],
  ['maj', 'maj'], ['M', 'maj'],
  ['', 'maj'],
];

export interface Chord {
  root: Spelled;
  type: string;
  bass?: Spelled;
}

export function parseChord(input: string): Chord | null {
  let s = input.trim().replace(/\s+/g, '');
  if (!s) return null;
  const r = parseSpelled(s);
  if (!r) return null;
  let rest = r.rest;
  let bass: Spelled | undefined;
  const slash = rest.lastIndexOf('/');
  if (slash >= 0 && rest.slice(slash + 1).match(/^[A-Ga-g]/)) {
    const b = parseSpelled(rest.slice(slash + 1));
    if (b && b.rest === '') {
      bass = b.note;
      rest = rest.slice(0, slash);
    }
  }
  for (const [alias, id] of ALIASES) {
    if (rest === alias) return { root: r.note, type: id, bass };
  }
  return null;
}

export function chordSymbol(c: Chord, fancy = true): string {
  const t = CHORD_TYPES[c.type];
  let suf = t ? t.suffix : c.type;
  if (!fancy) suf = suf.replace('♭', 'b').replace('♯', '#');
  return noteName(c.root, fancy) + suf + (c.bass ? '/' + noteName(c.bass, fancy) : '');
}

export function chordTones(c: Chord): { note: Spelled; code: string }[] {
  const t = CHORD_TYPES[c.type] ?? CHORD_TYPES.maj;
  return t.intervals.map((code) => ({ note: transpose(c.root, iv(code)), code }));
}

export function chordPcs(c: Chord): number[] {
  return chordTones(c).map((x) => pcOf(x.note));
}

export function chordFamily(c: Chord): ChordFamily {
  return (CHORD_TYPES[c.type] ?? CHORD_TYPES.maj).family;
}

export function sameChord(a: Chord, b: Chord) {
  return pcOf(a.root) === pcOf(b.root) && a.type === b.type;
}

export function chordOf(root: string, type: string): Chord {
  const r = parseSpelled(root);
  if (!r) throw new Error('Onbekende grondtoon ' + root);
  return { root: r.note, type };
}

export function C(sym: string): Chord {
  const c = parseChord(sym);
  if (!c) throw new Error('Onbekend akkoord ' + sym);
  return c;
}

/** Halve-toonafstand van grondtoon a naar b (0..11) */
export function rootDistance(a: Chord, b: Chord) {
  return mod(pcOf(b.root) - pcOf(a.root), 12);
}

/** Basisdrieklank waar het akkoord op gebouwd is (voor beginnersweergave). */
export function triadOf(c: Chord): Chord {
  const fam = chordFamily(c);
  const map: Record<ChordFamily, string> = {
    major: 'maj', dominant: 'maj', minor: 'm', halfdim: 'dim', dim: 'dim', aug: 'aug', sus: 'sus4',
  };
  return { root: c.root, type: map[fam], bass: c.bass };
}

export const COMMON_TYPES_FOR_EXPLORER = ['maj', 'm', '6', 'maj7', '7', 'm7', 'm7b5', 'dim7', 'maj9', '9', 'm9', '13', '69', '7sus4', '7b9', '7alt', 'm6', 'aug', 'sus4', 'mMaj7'];

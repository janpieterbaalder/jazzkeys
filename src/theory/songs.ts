import { parseChord, type Chord } from './chords';
import { keyFromName, midiFromName, type Key } from './notes';

export type Feel = 'swing' | 'ballad' | 'bossa' | 'even' | 'waltz';

export interface TimedChord {
  chord: Chord;
  /** start in tellen (kwartnoten) vanaf maat 1 */
  start: number;
  beats: number;
}

export interface MelodyNote {
  midi: number | null;
  start: number;
  beats: number;
}

export interface SongDef {
  id: string;
  title: string;
  subtitle: string;
  category: 'psalm' | 'gezang' | 'patroon' | 'standard' | 'oefening' | 'eigen';
  key: string;
  meter: string;
  /** tellen (kwartnoten) per maat */
  beatsPerBar: number;
  tempo: number;
  feel: Feel;
  /** akkoordschema: maten gescheiden door |, akkoorden door spaties, optioneel :tellen */
  chart: string;
  /** melodie: noot:tellen, r = rust, ~ = overbinden naar volgende noot; | wordt genegeerd */
  melody?: string;
  pickupBeats?: number;
  note?: string;
}

export interface Song extends SongDef {
  keyObj: Key;
  chords: TimedChord[];
  melodyNotes: MelodyNote[];
  bars: number;
}

export function parseChart(chart: string, beatsPerBar: number): { chords: TimedChord[]; bars: number; errors: string[] } {
  const errors: string[] = [];
  const chords: TimedChord[] = [];
  const barTexts = chart
    .replace(/\n+/g, '|')
    .split('|')
    .map((b) => b.trim())
    .filter((b, i, arr) => b.length > 0 || (i > 0 && i < arr.length - 1 && false));
  let barIndex = 0;
  let prevBar: string | null = null;
  for (let raw of barTexts) {
    if (raw === '%' && prevBar) raw = prevBar;
    prevBar = raw;
    const tokens = raw.split(/\s+/).filter(Boolean);
    const parsed: { chord: Chord; beats?: number }[] = [];
    for (const tok of tokens) {
      const [sym, b] = tok.split(':');
      const c = parseChord(sym);
      if (!c) {
        errors.push(sym);
        continue;
      }
      parsed.push({ chord: c, beats: b ? parseFloat(b) : undefined });
    }
    if (!parsed.length) {
      barIndex++;
      continue;
    }
    const explicit = parsed.reduce((s, p) => s + (p.beats ?? 0), 0);
    const free = parsed.filter((p) => p.beats === undefined).length;
    const each = free ? Math.max(0.5, (beatsPerBar - explicit) / free) : 0;
    let t = barIndex * beatsPerBar;
    for (const p of parsed) {
      const beats = p.beats ?? each;
      chords.push({ chord: p.chord, start: t, beats });
      t += beats;
    }
    barIndex++;
  }
  return { chords, bars: barIndex, errors };
}

export function parseMelody(text: string, pickupBeats = 0): MelodyNote[] {
  const out: MelodyNote[] = [];
  let t = -pickupBeats;
  let tieNext = false;
  for (const tok of text.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) {
    const tie = tok.endsWith('~');
    const [n, d] = tok.replace('~', '').split(':');
    const beats = parseFloat(d ?? '1');
    const midi = n === 'r' ? null : midiFromName(n);
    const last = out[out.length - 1];
    if (tieNext && last && last.midi === midi) {
      last.beats += beats;
    } else {
      out.push({ midi, start: t, beats });
    }
    tieNext = tie;
    t += beats;
  }
  return out;
}

export function buildSong(def: SongDef): Song {
  const { chords, bars } = parseChart(def.chart, def.beatsPerBar);
  return {
    ...def,
    keyObj: keyFromName(def.key),
    chords,
    bars,
    melodyNotes: def.melody ? parseMelody(def.melody, def.pickupBeats ?? 0) : [],
  };
}

const DEFS: SongDef[] = [
  {
    id: 'psalm-134',
    title: 'Psalm 134',
    subtitle: 'Geneefse psalmmelodie (L. Bourgeois, 1551)',
    category: 'psalm',
    key: 'G',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 76,
    feel: 'ballad',
    chart: 'G:3 D:1 | C:1 G:3 | D:1 G:3 | G:2 Em:2 | D:1 Em:2 C:1 | G:1 D:3 | Em:2 D:1 G:1 | D:1 G:2 C:1 | D:1 G:3 | G | D:1 C:2 G:1 | D:1 G:3',
    melody:
      'G4:2 G4:1 F#4:1 | E4:1 D4:2 G4:1 | A4:1 B4:3 | B4:2 B4:1 B4:1 | A4:1 G4:2 C5:1 | B4:1 A4:3 | G4:2 A4:1 B4:1 | A4:1 G4:2 E4:1 | F#4:1 G4:3 | D5:2 B4:1 G4:1 | A4:1 C5:2 B4:1 | A4:1 G4:3',
    note: 'Ritmisch vereenvoudigd naar 4/4 zodat je er makkelijk akkoorden onder kunt spelen.',
  },
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    subtitle: 'Traditioneel (New Britain, 1829) — ook bekend als "Genade, zo oneindig groot"',
    category: 'gezang',
    key: 'G',
    meter: '3/4',
    beatsPerBar: 3,
    tempo: 84,
    feel: 'waltz',
    pickupBeats: 1,
    chart: 'G | G7 | C | G | G | Em | D | D7 | G | G7 | C | G | Em | D7 | G',
    melody:
      'D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | G4:2 E4:1 | D4:2 D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | D5:3~ | D5:2 B4:1 | D5:2 B4:0.5 G4:0.5 | B4:2 A4:1 | G4:2 E4:1 | D4:2 D4:1 | G4:2 B4:0.5 G4:0.5 | B4:2 A4:1 | G4:3',
  },
  {
    id: 'stille-nacht',
    title: 'Stille Nacht',
    subtitle: 'F. X. Gruber, 1818',
    category: 'gezang',
    key: 'C',
    meter: '6/8',
    beatsPerBar: 3,
    tempo: 66,
    feel: 'ballad',
    chart: 'C | C | C | C | G | G | C | C | F | C | C | C | F | C | C | C | G | G7 | C | C | C | G7 | C | C',
    melody:
      'G4:1.5 A4:0.5 G4:1 | E4:3 | G4:1.5 A4:0.5 G4:1 | E4:3 | D5:2 D5:1 | B4:3 | C5:2 C5:1 | G4:3 | A4:2 A4:1 | C5:1.5 B4:0.5 A4:1 | G4:1.5 A4:0.5 G4:1 | E4:3 | A4:2 A4:1 | C5:1.5 B4:0.5 A4:1 | G4:1.5 A4:0.5 G4:1 | E4:3 | D5:2 D5:1 | F5:1.5 D5:0.5 B4:1 | C5:3 | E5:3 | C5:1 G4:1 E4:1 | G4:1.5 F4:0.5 D4:1 | C4:3~ | C4:3',
    note: 'In 6/8; de tellen in de app zijn kwartnoten (3 per maat).',
  },
  {
    id: 'patroon-lofprijzing',
    title: 'Het lofprijzingspatroon',
    subtitle: 'I – V – vi – IV: de ruggengraat van talloze Opwekking- en Sela-liederen',
    category: 'patroon',
    key: 'G',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 72,
    feel: 'ballad',
    chart: 'G | D | Em | C | G | D | Em | C',
  },
  {
    id: 'patroon-dalende-bas',
    title: 'Dalende baslijn',
    subtitle: 'I – V/7 – vi – IV/6 …: de "trap naar beneden" uit veel aanbiddingsliederen',
    category: 'patroon',
    key: 'G',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 70,
    feel: 'ballad',
    chart: 'G | D/F# | Em | Em/D | C | G/B | Am | D',
  },
  {
    id: 'patroon-aanbidding',
    title: 'Aanbiddingsballad',
    subtitle: 'vi – IV – I – V: rustig en verlangend',
    category: 'patroon',
    key: 'G',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 66,
    feel: 'ballad',
    chart: 'Em | C | G | D | Em | C | G | D',
  },
  {
    id: 'patroon-hymne',
    title: 'Hymne-cadens',
    subtitle: 'I – IV – I – V – I: zoals onder veel psalmen en gezangen',
    category: 'patroon',
    key: 'G',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 72,
    feel: 'ballad',
    chart: 'G | C | G | D | G | C | D | G',
  },
  {
    id: 'oef-251-vier',
    title: 'ii – V – I door vier toonsoorten',
    subtitle: 'C, F, Bb en Eb: de motor van jazz',
    category: 'oefening',
    key: 'C',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 100,
    feel: 'swing',
    chart: 'Dm7 | G7 | Cmaj7 | Cmaj7 | Gm7 | C7 | Fmaj7 | Fmaj7 | Cm7 | F7 | Bbmaj7 | Bbmaj7 | Fm7 | Bb7 | Ebmaj7 | Ebmaj7',
  },
  {
    id: 'oef-251-mineur',
    title: 'Mineur ii – V – i',
    subtitle: 'Halfverminderd, dominant met ♭9, mineur-tonica',
    category: 'oefening',
    key: 'Cm',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 92,
    feel: 'swing',
    chart: 'Dm7b5 | G7b9 | Cm6 | Cm6 | Gm7b5 | C7b9 | Fm6 | Fm6',
  },
  {
    id: 'blues-f',
    title: 'Blues in F',
    subtitle: 'De 12-maten jazzblues',
    category: 'standard',
    key: 'F',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 112,
    feel: 'swing',
    chart: 'F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7',
  },
  {
    id: 'autumn-leaves',
    title: 'Autumn Leaves',
    subtitle: 'J. Kosma — akkoordschema (in G mineur)',
    category: 'standard',
    key: 'Gm',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 120,
    feel: 'swing',
    chart:
      'Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | Gm6 | Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm6 | Gm6 | Am7b5 | D7 | Gm6 | Gm6 | Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 | Am7b5 D7 | Gm6 | Gm6',
    note: 'Alleen het akkoordschema; de melodie zoek je zelf op in een songbook.',
  },
  {
    id: 'blue-bossa',
    title: 'Blue Bossa',
    subtitle: 'K. Dorham — akkoordschema (in C mineur)',
    category: 'standard',
    key: 'Cm',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 132,
    feel: 'bossa',
    chart: 'Cm7 | Cm7 | Fm7 | Fm7 | Dm7b5 | G7 | Cm7 | Cm7 | Ebm7 | Ab7 | Dbmaj7 | Dbmaj7 | Dm7b5 | G7 | Cm7 | Dm7b5 G7',
    note: 'Alleen het akkoordschema.',
  },
  {
    id: 'fly-me',
    title: 'Fly Me to the Moon',
    subtitle: 'B. Howard — akkoordschema (in C)',
    category: 'standard',
    key: 'C',
    meter: '4/4',
    beatsPerBar: 4,
    tempo: 116,
    feel: 'swing',
    chart:
      'Am7 | Dm7 | G7 | Cmaj7 C7 | Fmaj7 | Bm7b5 | E7 | Am7 A7 | Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Cmaj7 | Bm7b5 E7 | Am7 | Dm7 | G7 | Cmaj7 C7 | Fmaj7 | Bm7b5 | E7 | Am7 A7 | Dm7 | G7 | Em7 A7 | Dm7 G7 | Cmaj7 | Cmaj7 | Bm7b5 | E7',
    note: 'Alleen het akkoordschema.',
  },
];

export const SONGS: Song[] = DEFS.map(buildSong);

export function getSong(id: string): Song | undefined {
  return SONGS.find((s) => s.id === id);
}

export const CATEGORY_LABEL: Record<SongDef['category'], string> = {
  psalm: 'Psalm',
  gezang: 'Gezang',
  patroon: 'Lofprijzingspatroon',
  standard: 'Jazzstandard',
  oefening: 'Oefening',
  eigen: 'Mijn lied',
};

export const FEEL_LABEL: Record<Feel, string> = {
  swing: 'Swing',
  ballad: 'Ballad',
  bossa: 'Bossa nova',
  even: 'Recht',
  waltz: 'Wals',
};

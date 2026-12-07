// De Jazz-maker: maakt van eenvoudige akkoorden stap voor stap jazzakkoorden,
// met uitleg waarom het nog steeds bij het lied past.
import { CHORD_TYPES, chordFamily, chordPcs, chordSymbol, chordTones, triadOf, type Chord } from './chords';
import { iv, ivText, mod, noteName, pcOf, transpose, type Key } from './notes';
import type { MelodyNote, Song, TimedChord } from './songs';

export type RuleId = 'orig' | 'seventh' | 'sixth' | 'color' | 'ending' | 'secdom' | 'iiV' | 'tritone' | 'passdim' | 'minorPlagal';

export interface JazzChord extends TimedChord {
  rule: RuleId;
  /** het oorspronkelijke akkoord dat (deels) vervangen is */
  from?: Chord;
  why: string;
}

export const RULES: Record<RuleId, { name: string; color: string; level: number }> = {
  orig: { name: 'Origineel', color: 'var(--ink-4)', level: 0 },
  seventh: { name: 'Septiem', color: 'var(--rubric)', level: 1 },
  sixth: { name: 'Sext', color: 'var(--rubric)', level: 1 },
  color: { name: 'Kleur', color: 'var(--gold)', level: 2 },
  ending: { name: 'Slotakkoord', color: 'var(--gold)', level: 2 },
  secdom: { name: 'Dominant ervoor', color: 'var(--blue)', level: 3 },
  iiV: { name: 'ii–V', color: 'var(--blue)', level: 3 },
  tritone: { name: 'Tritonus', color: 'var(--green)', level: 4 },
  passdim: { name: 'Verminderd', color: 'var(--green)', level: 4 },
  minorPlagal: { name: 'Gospel-amen', color: 'var(--green)', level: 4 },
};

export const LEVELS = [
  { level: 0, name: 'Origineel', desc: 'De akkoorden zoals ze in de bundel staan.' },
  { level: 1, name: 'Septiemen', desc: 'Elk akkoord krijgt zijn septiem (of sext): meteen jazzglans.' },
  { level: 2, name: 'Kleur', desc: 'Negens en dertiens maken de klank vol en fluweelzacht.' },
  { level: 3, name: 'Verbindingen', desc: 'Dominanten en ii–V’s leiden van akkoord naar akkoord.' },
  { level: 4, name: 'Verrassing', desc: 'Tritonus-substitutie, verminderde doorgangen en het gospel-amen.' },
];

const deg = (c: Chord, key: Key) => mod(pcOf(c.root) - pcOf(key.tonic), 12);
const withType = (c: Chord, type: string): Chord => ({ root: c.root, type, bass: c.bass });
const sym = (c: Chord) => chordSymbol(c);

/** Melodienoten die (deels) binnen [start, end) klinken. */
export function melodyIn(melody: MelodyNote[], start: number, end: number): MelodyNote[] {
  return melody.filter((n) => n.midi !== null && n.start < end - 1e-6 && n.start + n.beats > start + 1e-6);
}

/** Belangrijke melodienoten: op een tel of minstens een tel lang. */
function significant(notes: MelodyNote[], start: number): number[] {
  return notes
    .filter((n) => n.beats >= 1 || Math.abs(n.start - Math.round(n.start)) < 1e-6 || n.start <= start + 1e-6)
    .map((n) => mod(n.midi!, 12));
}

/** Toegestane melodie-toonklassen boven een akkoord (akkoordtonen + bruikbare spanningen). */
function allowedPcs(c: Chord): Set<number> {
  const r = pcOf(c.root);
  const fam = chordFamily(c);
  const tones = chordPcs(c);
  const add = (codes: string[]) => codes.map((x) => mod(r + iv(x).semis, 12));
  let extra: number[] = [];
  if (fam === 'major') extra = add(['9', '#11', '13', '7']);
  if (fam === 'minor') extra = add(['9', '11', '13', 'b7']);
  if (fam === 'dominant') extra = add(['9', 'b9', '#9', '13', 'b13', '#11']);
  if (fam === 'halfdim') extra = add(['11', 'b13', '9']);
  if (fam === 'dim') extra = tones.map((p) => mod(p + 2, 12));
  if (fam === 'sus') extra = add(['9', '13', '3']);
  return new Set([...tones, ...extra]);
}

function fits(c: Chord, pcs: number[]): boolean {
  const ok = allowedPcs(c);
  return pcs.every((p) => ok.has(p));
}

/** Wat is de melodietoon t.o.v. dit akkoord? */
export function melodyRole(c: Chord, midi: number): string {
  const semis = mod(midi - pcOf(c.root), 12);
  const tone = chordTones(c).find((t) => mod(pcOf(t.note) - pcOf(c.root), 12) === semis);
  if (tone) return ivText(tone.code);
  const names: Record<number, string> = { 1: '♭9', 2: '9', 3: '♯9', 5: '11', 6: '♯11', 8: '♭13', 9: '13', 10: '♭7', 11: '7', 4: '3', 7: '5', 0: '1' };
  return names[semis] ?? '?';
}

const isDominant = (c: Chord) => chordFamily(c) === 'dominant';
const resolvesDownFifth = (a: Chord, b: Chord) => mod(pcOf(a.root) - pcOf(b.root), 12) === 7;

// ---------- Niveau 1: septiemen ----------

function seventhize(tc: TimedChord, key: Key, melody: MelodyNote[], next?: TimedChord): JazzChord {
  const c = tc.chord;
  const t = CHORD_TYPES[c.type];
  if (!t || t.intervals.length >= 4) return { ...tc, rule: 'orig', why: 'Dit akkoord is al een vierklank; dat laten we zo.' };
  const d = deg(c, key);
  const fam = chordFamily(c);
  const mel = melodyIn(melody, tc.start, tc.start + tc.beats);
  const melPcs = significant(mel, tc.start);
  const rootInMelody = melPcs.includes(pcOf(c.root));
  const out = (type: string, rule: RuleId, why: string): JazzChord => ({ ...tc, chord: withType(c, type), rule, from: c, why });
  const name = noteName(c.root);

  if (key.mode === 'major') {
    if (fam === 'major' && (d === 0 || d === 5)) {
      if (rootInMelody)
        return out('6', 'sixth', `De melodie zingt hier de grondtoon ${name}. Een grote septiem zou daar een halve toon onder schuren, dus kiezen we de sext: ${name}6 geeft dezelfde jazzglans zonder botsing.`);
      return out('maj7', 'seventh', `${d === 0 ? 'De I (tonica, "thuis")' : 'De IV (subdominant)'} wordt een groot septiemakkoord. De grote septiem ligt een halve toon onder de grondtoon en geeft die typische dromerige jazzglans.`);
    }
    if (fam === 'major' && d === 7) return out('7', 'seventh', `De V (dominant) krijgt een kleine septiem. In ${name}7 zit een tritonus (de "duivelse" afstand) die graag oplost naar de I: meer trek naar huis.`);
    if (fam === 'major' && d === 10) {
      const toTonic = next && deg(next.chord, key) === 0;
      return toTonic
        ? out('7', 'seventh', `${name} is een geleend akkoord (♭VII). Als ${name}7 werkt het als "achterdeur-dominant" naar de tonica: een warme, gospelachtige wending.`)
        : out('maj7', 'seventh', `${name} is geleend uit de mineurtoonsoort (♭VII); als maj7 klinkt het open en modern.`);
    }
    if (fam === 'major' && (d === 8 || d === 3)) return out('maj7', 'seventh', `${name} is geleend uit mineur; als maj7 behoudt het zijn zachte, verrassende kleur.`);
    if (fam === 'major') return out('7', 'seventh', `${name} hoort niet bij de toonsoort: het is een "geleende dominant" die naar het volgende akkoord trekt. Met een kleine septiem (${name}7) wordt die trek nog sterker.`);
    if (fam === 'minor' && d === 5) return out('m6', 'seventh', `Een mineur IV in majeur is geleend uit mineur. Als ${name}m6 klinkt hij weemoedig en filmisch.`);
    if (fam === 'minor')
      return out('m7', 'seventh', `${d === 2 ? 'De ii' : d === 4 ? 'De iii' : d === 9 ? 'De vi' : 'Dit mineurakkoord'} wordt een klein septiemakkoord (${name}m7): zachter en warmer dan de kale drieklank.`);
    if (fam === 'dim' && d === 11) return out('m7b5', 'seventh', `Het verminderde akkoord op de vii wordt halfverminderd (${name}m7♭5).`);
    if (fam === 'dim') return out('dim7', 'seventh', `Een verminderd septiemakkoord: symmetrisch en spannend, perfect als doorgang.`);
    if (fam === 'sus') return out('7sus4', 'seventh', `Sus-akkoorden worden in jazz vaak 7sus4: zwevend en modern.`);
    return { ...tc, rule: 'orig', why: 'Ongewijzigd.' };
  }
  // mineur
  if (fam === 'minor' && d === 0) return out('m7', 'seventh', `De mineur-tonica wordt ${name}m7: rustig en donker-warm.`);
  if (fam === 'minor' && d === 7) return out('7', 'seventh', `In mineur maken jazzmusici van de v bijna altijd een V7 (${name}7): dat geeft veel meer trek naar de tonica.`);
  if (fam === 'minor') return out('m7', 'seventh', `Het mineurakkoord krijgt een kleine septiem: ${name}m7.`);
  if (fam === 'major' && (d === 3 || d === 8)) return out('maj7', 'seventh', `${d === 3 ? 'De ♭III' : 'De ♭VI'} in mineur wordt een groot septiemakkoord: een lichtpuntje in het donker.`);
  if (fam === 'major') return out('7', 'seventh', `${name} wordt een dominant (${name}7) en trekt naar het volgende akkoord.`);
  if (fam === 'dim') return out('m7b5', 'seventh', `Het verminderde akkoord wordt halfverminderd (${name}m7♭5): de ii van mineur.`);
  if (fam === 'sus') return out('7sus4', 'seventh', `Sus-akkoorden worden in jazz vaak 7sus4.`);
  return { ...tc, rule: 'orig', why: 'Ongewijzigd.' };
}

// ---------- Niveau 2: kleur ----------

function colorize(jc: JazzChord, key: Key, melody: MelodyNote[], next: JazzChord | undefined, isLast: boolean): JazzChord {
  const c = jc.chord;
  const d = deg(c, key);
  const name = noteName(c.root);
  const melPcs = significant(melodyIn(melody, jc.start, jc.start + jc.beats), jc.start);
  const try_ = (type: string, why: string, rule: RuleId = 'color'): JazzChord | null => {
    const nc = withType(c, type);
    if (!fits(nc, melPcs)) return null;
    return { ...jc, chord: nc, rule, from: jc.from ?? c, why };
  };
  const fam = chordFamily(c);
  if (isLast && fam === 'major' && d === 0) return try_('69', `Het klassieke jazz-slotakkoord: ${name}6/9. Geen septiem die nog ergens heen wil, wel de glans van de 6 en de 9. Rust met een glimlach.`, 'ending') ?? jc;
  if (isLast && fam === 'minor' && d === 0) return try_('m6', `Een mineur-slot als ${name}m6: donker maar met een vleugje licht door de grote sext.`, 'ending') ?? jc;
  switch (c.type) {
    case 'maj7':
      return try_('maj9', `De 9 (een hele toon boven de grondtoon) maakt ${name}maj9 rijk en glanzend. Speel hem rechts bovenin: de grondtoon mag rechts zelfs weg.`) ?? jc;
    case '6':
      return try_('69', `${name}6/9: de sext én de none. Zo klinkt een jazzpianist die een lied versiert.`) ?? jc;
    case 'm7': {
      // de 9 van iii (in majeur) valt buiten de toonsoort
      if (key.mode === 'major' && d === 4) return jc;
      return try_('m9', `${name}m9: de 9 maakt het mineurakkoord fluweelzacht. Dit is dé klank van jazzballads.`) ?? jc;
    }
    case '7': {
      const toMinor = next && ['minor', 'halfdim'].includes(chordFamily(next.chord)) && resolvesDownFifth(c, next.chord);
      if (toMinor) return try_('7b9', `${name}7♭9: als een dominant naar een mineurakkoord gaat, kleurt de kleine none (♭9) hem extra dramatisch.`) ?? jc;
      return try_('13', `${name}13: de dertien (= de sext) bovenop het dominantakkoord is het swingende geluid van Count Basie en Oscar Peterson.`) ?? try_('9', `${name}9: soulvol en bluesy.`) ?? jc;
    }
    default:
      return jc;
  }
}

// ---------- Niveau 3: verbindingen ----------

function dominantOf(target: Chord, colorful: boolean): Chord {
  const root = transpose(target.root, iv('5'));
  const fam = chordFamily(target);
  const type = fam === 'minor' || fam === 'halfdim' ? '7b9' : colorful ? '9' : '7';
  return { root, type };
}

function twoOf(dom: Chord, targetMinor: boolean): Chord {
  return { root: transpose(dom.root, iv('5')), type: targetMinor ? 'm7b5' : 'm7' };
}

function addTwoBeforeFives(list: JazzChord[], melody: MelodyNote[]): JazzChord[] {
  const out: JazzChord[] = [];
  for (let i = 0; i < list.length; i++) {
    const jc = list[i];
    const next = list[i + 1];
    const prev = out[out.length - 1];
    if (next && isDominant(jc.chord) && resolvesDownFifth(jc.chord, next.chord) && jc.beats >= 2 && !(prev && resolvesDownFifth(prev.chord, jc.chord))) {
      const half = Math.floor(jc.beats / 2);
      const targetMinor = ['minor', 'halfdim'].includes(chordFamily(next.chord));
      const two = twoOf(jc.chord, targetMinor);
      const melPcs = significant(melodyIn(melody, jc.start, jc.start + half), jc.start);
      if (fits(two, melPcs)) {
        out.push({
          chord: two, start: jc.start, beats: half, rule: 'iiV', from: jc.from ?? jc.chord,
          why: `Voor ${sym(jc.chord)} komt zijn "ii": ${sym(two)}. Samen vormen ze een ii–V, de motor van bijna elk jazznummer. Het doel (${sym(next.chord)}) blijft gelijk, de weg ernaartoe wordt mooier.`,
        });
        out.push({ ...jc, start: jc.start + half, beats: jc.beats - half });
        continue;
      }
    }
    out.push(jc);
  }
  return out;
}

function addSecondaryDominants(list: JazzChord[], melody: MelodyNote[], key: Key): JazzChord[] {
  const out: JazzChord[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const b = list[i + 1];
    if (!b || a.beats < 2 || chordFamily(b.chord) === 'dim' || pcOf(a.chord.root) === pcOf(b.chord.root) || (isDominant(a.chord) && resolvesDownFifth(a.chord, b.chord)) || a.rule === 'iiV') {
      out.push(a);
      continue;
    }
    // bij een plagale wending IV→I laten we niveau 4 het gospel-amen doen
    if (key.mode === 'major' && deg(a.chord, key) === 5 && deg(b.chord, key) === 0 && chordFamily(a.chord) === 'major') {
      out.push(a);
      continue;
    }
    const dom = dominantOf(b.chord, true);
    const span = a.beats >= 4 ? 2 : 1;
    const startDom = a.start + a.beats - span;
    const melPcs = significant(melodyIn(melody, startDom, a.start + a.beats), startDom);
    if (!fits(dom, melPcs)) {
      out.push(a);
      continue;
    }
    const why = `${sym(dom)} is de dominant van ${sym(b.chord)} (een kwint hoger). Elk akkoord mag je laten "aankondigen" door zijn eigen dominant: dat geeft vaart. Het oorspronkelijke ${sym(a.chord)} klinkt eerst nog gewoon, dus het lied blijft herkenbaar.`;
    out.push({ ...a, beats: a.beats - span });
    if (span === 2) {
      const targetMinor = ['minor', 'halfdim'].includes(chordFamily(b.chord));
      const two = twoOf(dom, targetMinor);
      const pcs2 = significant(melodyIn(melody, startDom, startDom + 1), startDom);
      if (fits(two, pcs2)) {
        out.push({ chord: two, start: startDom, beats: 1, rule: 'iiV', from: a.from ?? a.chord, why: `${sym(two)} – ${sym(dom)} is een ii–V naar ${sym(b.chord)}: jazzmusici zetten zo'n "aanloopje" voor bijna elk belangrijk akkoord.` });
        out.push({ chord: dom, start: startDom + 1, beats: 1, rule: 'secdom', from: a.from ?? a.chord, why });
        continue;
      }
    }
    out.push({ chord: dom, start: startDom, beats: span, rule: 'secdom', from: a.from ?? a.chord, why });
  }
  return out;
}

// ---------- Niveau 4: verrassing ----------

function tritoneSubs(list: JazzChord[], melody: MelodyNote[]): JazzChord[] {
  let toggle = false;
  return list.map((jc, i) => {
    const next = list[i + 1];
    if (!next || !isDominant(jc.chord) || !resolvesDownFifth(jc.chord, next.chord) || jc.beats > 2) return jc;
    toggle = !toggle;
    if (!toggle) return jc;
    const sub: Chord = { root: transpose(jc.chord.root, iv('b5')), type: '7#11' };
    const pcs = significant(melodyIn(melody, jc.start, jc.start + jc.beats), jc.start);
    if (!fits(sub, pcs)) return jc;
    return {
      ...jc, chord: sub, rule: 'tritone', from: jc.from ?? jc.chord,
      why: `Tritonus-substitutie: ${sym(sub)} in plaats van ${sym(jc.chord)}. Beide akkoorden delen dezelfde spannende kern (de terts en septiem wisselen gewoon van plek), maar nu zakt de bas chromatisch naar ${noteName(next.chord.root)}. De oude grondtoon ${noteName(jc.chord.root)} zit er nog in als ♯11.`,
    };
  });
}

function passingDims(list: JazzChord[], melody: MelodyNote[]): JazzChord[] {
  const out: JazzChord[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const b = list[i + 1];
    if (b && a.beats >= 2 && !isDominant(a.chord) && mod(pcOf(b.chord.root) - pcOf(a.chord.root), 12) === 2) {
      const dim: Chord = { root: transpose(a.chord.root, iv('#1')), type: 'dim7' };
      const st = a.start + a.beats - 1;
      const pcs = significant(melodyIn(melody, st, st + 1), st);
      if (fits(dim, pcs)) {
        out.push({ ...a, beats: a.beats - 1 });
        out.push({
          chord: dim, start: st, beats: 1, rule: 'passdim', from: a.from ?? a.chord,
          why: `${sym(dim)} is een verminderd doorgangsakkoord: de bas loopt chromatisch omhoog (${noteName(a.chord.root)} → ${noteName(dim.root)} → ${noteName(b.chord.root)}). Een geliefde truc uit gospel en stride-piano.`,
        });
        continue;
      }
    }
    out.push(a);
  }
  return out;
}

function minorPlagal(list: JazzChord[], melody: MelodyNote[], key: Key): JazzChord[] {
  if (key.mode !== 'major') return list;
  const out: JazzChord[] = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const b = list[i + 1];
    if (b && a.beats >= 2 && deg(a.chord, key) === 5 && chordFamily(a.chord) === 'major' && deg(b.chord, key) === 0) {
      const half = Math.floor(a.beats / 2);
      const m6: Chord = { root: a.chord.root, type: 'm6' };
      const st = a.start + a.beats - half;
      const pcs = significant(melodyIn(melody, st, a.start + a.beats), st);
      if (fits(m6, pcs)) {
        out.push({ ...a, beats: a.beats - half });
        out.push({
          chord: m6, start: st, beats: half, rule: 'minorPlagal', from: a.from ?? a.chord,
          why: `Het gospel-"amen": de IV wordt even mineur (${sym(m6)}). Eén noot zakt een halve toon (${noteName(transpose(a.chord.root, iv('3')))} → ${noteName(transpose(a.chord.root, iv('b3')))}) en dat geeft een ontroerend verlangen naar huis.`,
        });
        continue;
      }
    }
    out.push(a);
  }
  return out;
}

export function jazzify(song: Pick<Song, 'chords' | 'melodyNotes' | 'keyObj'>, level: number): JazzChord[] {
  const key = song.keyObj;
  const melody = song.melodyNotes;
  let list: JazzChord[] = song.chords.map((tc) => ({ ...tc, rule: 'orig' as RuleId, why: 'Zoals het in de bundel staat.' }));
  if (level <= 0) return list;
  list = list.map((tc, i) => seventhize(tc, key, melody, song.chords[i + 1]));
  if (level >= 2) list = list.map((jc, i) => colorize(jc, key, melody, list[i + 1], i === list.length - 1));
  if (level >= 3) {
    list = addTwoBeforeFives(list, melody);
    list = addSecondaryDominants(list, melody, key);
  }
  if (level >= 4) {
    list = minorPlagal(list, melody, key);
    list = passingDims(list, melody);
    list = tritoneSubs(list, melody);
  }
  return list;
}

/** Uitleg waarom het nieuwe akkoord nog bij het lied past. */
export function fitExplanation(jc: JazzChord, melody: MelodyNote[]): string {
  const parts: string[] = [];
  if (jc.from && (jc.rule === 'seventh' || jc.rule === 'sixth' || jc.rule === 'color' || jc.rule === 'ending')) {
    const tri = triadOf(jc.from);
    const names = chordTones(tri).map((t) => noteName(t.note)).join('–');
    parts.push(`Het oorspronkelijke ${sym(jc.from)} (${names}) zit er nog helemaal in; de nieuwe tonen zijn alleen kleur erbovenop.`);
  }
  const mel = melodyIn(melody, jc.start, jc.start + jc.beats);
  const first = mel.find((n) => n.start >= jc.start - 1e-6) ?? mel[0];
  if (first && first.midi !== null) {
    parts.push(`De melodietoon ${noteName(transposePc(first.midi))} is hier de ${melodyRole(jc.chord, first.midi)} van ${sym(jc.chord)}.`);
  }
  return parts.join(' ');
}

function transposePc(midi: number) {
  // eenvoudige spelling met kruizen/mollen voor uitleg
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const n = names[mod(midi, 12)];
  const letter = 'CDEFGAB'.indexOf(n[0]);
  return { letter, acc: n.length > 1 ? (n[1] === '#' ? 1 : -1) : 0 };
}

/** Groepeer akkoorden per maat voor weergave. */
export function byBar<T extends TimedChord>(list: T[], beatsPerBar: number, bars: number): T[][] {
  const out: T[][] = Array.from({ length: bars }, () => []);
  for (const c of list) {
    const b = Math.floor(c.start / beatsPerBar + 1e-6);
    if (out[b]) out[b].push(c);
  }
  return out;
}

/** Raad de toonsoort bij een rijtje akkoorden. */
export function detectKey(chords: Chord[]): Key {
  let best: Key = { tonic: { letter: 0, acc: 0 }, mode: 'major' };
  let bestScore = -Infinity;
  const tonics = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  for (const tn of tonics) {
    for (const mode of ['major', 'minor'] as const) {
      const letter = 'CDEFGAB'.indexOf(tn[0]);
      const acc = tn.length > 1 ? (tn[1] === '#' ? 1 : -1) : 0;
      const key: Key = { tonic: { letter, acc }, mode };
      const scale = (mode === 'major' ? ['1', '2', '3', '4', '5', '6', '7'] : ['1', '2', 'b3', '4', '5', 'b6', 'b7']).map((x) => mod(pcOf(key.tonic) + iv(x).semis, 12));
      let score = 0;
      chords.forEach((c, i) => {
        const pcs = chordPcs(triadOf(c));
        const inside = pcs.filter((p) => scale.includes(p)).length;
        score += inside === pcs.length ? 2 : inside - pcs.length;
        if ((i === 0 || i === chords.length - 1) && pcOf(c.root) === pcOf(key.tonic)) {
          const fam = chordFamily(c);
          if ((mode === 'major' && fam !== 'minor') || (mode === 'minor' && fam === 'minor')) score += 3;
        }
      });
      if (mode === 'minor') score -= 0.5;
      if (score > bestScore) {
        bestScore = score;
        best = key;
      }
    }
  }
  return best;
}

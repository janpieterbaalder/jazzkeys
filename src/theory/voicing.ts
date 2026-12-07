import { CHORD_TYPES, chordFamily, triadOf, type Chord } from './chords';
import { iv, mod, pcOf, transpose } from './notes';

export type VoicingStyle = 'triad' | 'seventh' | 'shell' | 'twoHand' | 'rootless';

export const VOICING_STYLES: { id: VoicingStyle; name: string; desc: string }[] = [
  { id: 'triad', name: 'Drieklank', desc: 'Links de grondtoon, rechts de drieklank: zoals je nu al speelt.' },
  { id: 'seventh', name: 'Septiem', desc: 'Links de grondtoon, rechts het volledige vierklank-akkoord.' },
  { id: 'shell', name: 'Shell', desc: 'Links grondtoon + septiem (of terts), rechts de overige kleurtonen.' },
  { id: 'twoHand', name: 'Twee handen', desc: 'Links 1-7, rechts 3-5-9 of 3-13-9: de volle jazzklank.' },
  { id: 'rootless', name: 'Rootless', desc: 'Zonder grondtoon (die speelt de bassist): 3-5-7-9 of 7-9-3-5.' },
];

export interface Voicing {
  lh: number[];
  rh: number[];
  /** midi → intervalcode (1, 3, b7, 9 …) voor labels op de toetsen */
  labels: Record<number, string>;
}

const allCodes = (c: Chord) => (CHORD_TYPES[c.type] ?? CHORD_TYPES.maj).intervals;

function has(c: Chord, code: string) {
  return allCodes(c).includes(code);
}

function seventhCode(c: Chord): string | null {
  const codes = allCodes(c);
  return codes.find((x) => x === '7' || x === 'b7' || x === 'bb7') ?? (codes.includes('6') ? '6' : null);
}

function thirdCode(c: Chord): string {
  const codes = allCodes(c);
  return codes.find((x) => x === '3' || x === 'b3') ?? codes.find((x) => x === '4' || x === '2') ?? '3';
}

function fifthCode(c: Chord): string {
  const codes = allCodes(c);
  return codes.find((x) => x === '5' || x === 'b5' || x === '#5') ?? '5';
}

/** Kleurtonen voor rootless/twee-handen voicings, per akkoordtype. */
function colorSet(c: Chord): string[] {
  const t = c.type;
  const fam = chordFamily(c);
  const third = thirdCode(c);
  const sev = seventhCode(c);
  if (t === 'maj' || t === 'm' || t === 'aug' || t === 'sus4' || t === 'sus2') return allCodes(c);
  if (t === 'dim') return ['1', 'b3', 'b5'];
  if (t === 'dim7') return ['1', 'b3', 'b5', 'bb7'];
  if (t === 'm7b5') return ['b3', 'b5', 'b7', '1'];
  if (t === '6' || t === '69') return ['3', '5', '6', '9'];
  if (t === 'm6') return ['b3', '5', '6', '9'];
  if (t === 'add9') return ['3', '5', '1', '9'];
  if (t === 'madd9') return ['b3', '5', '1', '9'];
  if (t === 'maj7#11') return ['3', '#11', '7', '9'];
  if (t === '7#11') return ['3', '#11', 'b7', '9'];
  if (t === '7b9') return ['3', '13', 'b7', 'b9'];
  if (t === '7#9' || t === '7alt') return ['3', 'b13', 'b7', '#9'];
  if (t === '7sus4' || t === '9sus4') return ['4', '5', 'b7', '9'];
  if (t === 'mMaj7') return ['b3', '5', '7', '9'];
  if (fam === 'dominant') return ['3', '13', 'b7', '9'];
  if (fam === 'minor') return ['b3', '5', 'b7', '9'];
  if (fam === 'major') return ['3', '5', '7', '9'];
  return [third, fifthCode(c), sev ?? '1'];
}

function upperStructure(c: Chord): string[] {
  const t = c.type;
  const fam = chordFamily(c);
  if (t === 'maj' || t === 'm' || t === 'aug' || t === 'sus4' || t === 'sus2' || t === 'dim') return allCodes(c);
  if (t === 'dim7') return ['b3', 'b5', '1'];
  if (t === 'm7b5') return ['b3', 'b5', '1'];
  if (t === '6' || t === '69') return ['3', '6', '9'];
  if (t === 'm6') return ['b3', '6', '9'];
  if (t === 'add9') return ['3', '5', '9'];
  if (t === 'madd9') return ['b3', '5', '9'];
  if (t === 'maj7#11') return ['3', '#11', '9'];
  if (t === '7#11') return ['3', '#11', '9'];
  if (t === '7b9') return ['3', '13', 'b9'];
  if (t === '7#9' || t === '7alt') return ['3', 'b13', '#9'];
  if (t === '7sus4' || t === '9sus4') return ['4', '9', '5'];
  if (t === 'mMaj7') return ['b3', '5', '9'];
  if (fam === 'dominant') return ['3', '13', '9'];
  if (fam === 'minor') return ['b3', '5', '9'];
  return ['3', '5', '9'];
}

const codePc = (c: Chord, code: string) => pcOf(transpose(c.root, iv(code)));

/** Alle plaatsingen (omkeringen × octaven) van een reeks toonklassen binnen een bereik. */
function placements(codes: string[], c: Chord, lo: number, hi: number, maxSpan: number, startCodes?: string[]): { notes: number[]; codes: string[] }[] {
  const out: { notes: number[]; codes: string[] }[] = [];
  const n = codes.length;
  for (let r = 0; r < n; r++) {
    const order = [...codes.slice(r), ...codes.slice(0, r)];
    if (startCodes && !startCodes.includes(order[0])) continue;
    for (let base = lo - 12; base <= hi; base++) {
      if (mod(base, 12) !== codePc(c, order[0])) continue;
      const notes = [base];
      for (let i = 1; i < n; i++) {
        const pc = codePc(c, order[i]);
        let m = notes[i - 1] + 1;
        while (mod(m, 12) !== pc) m++;
        notes.push(m);
      }
      if (notes[0] < lo || notes[n - 1] > hi) continue;
      if (notes[n - 1] - notes[0] > maxSpan) continue;
      out.push({ notes, codes: order });
    }
  }
  return out;
}

function distance(a: number[], b: number[]): number {
  if (!b.length) return 0;
  // som van afstanden tot de dichtstbijzijnde vorige noot + verschil in zwaartepunt
  const center = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
  let d = 0;
  for (const n of a) d += Math.min(...b.map((m) => Math.abs(m - n)));
  return d + Math.abs(center(a) - center(b)) * 0.5;
}

function pick(cands: { notes: number[]; codes: string[] }[], prev: number[] | undefined, target: number) {
  if (!cands.length) return null;
  let best = cands[0];
  let bestScore = Infinity;
  for (const c of cands) {
    const center = c.notes.reduce((s, v) => s + v, 0) / c.notes.length;
    const score = prev && prev.length ? distance(c.notes, prev) + Math.abs(center - target) * 0.15 : Math.abs(center - target);
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

function bassNote(c: Chord, prevBass: number | undefined, lo = 36, hi = 50, target = 43): number {
  const pc = c.bass ? pcOf(c.bass) : pcOf(c.root);
  const options: number[] = [];
  for (let m = lo; m <= hi; m++) if (mod(m, 12) === pc) options.push(m);
  if (!options.length) return lo + mod(pc - lo, 12);
  const ref = prevBass ?? target;
  return options.reduce((a, b) => (Math.abs(b - ref) < Math.abs(a - ref) ? b : a));
}

export function voiceChord(c: Chord, style: VoicingStyle, prev?: Voicing): Voicing {
  const labels: Record<number, string> = {};
  const prevBass = prev?.lh.length ? prev.lh[0] : undefined;
  const add = (notes: number[], codes: string[]) => notes.forEach((m, i) => (labels[m] = codes[i]));

  if (style === 'triad' || style === 'seventh') {
    const bass = bassNote(c, prevBass);
    labels[bass] = c.bass ? 'bas' : '1';
    const base = style === 'triad' ? triadOf(c) : c;
    let codes = allCodes(base).filter((x) => !['9', 'b9', '#9', '11', '#11', '13', 'b13'].includes(x));
    if (style === 'seventh' && codes.length > 4) codes = codes.slice(0, 4);
    const cand = pick(placements(codes, base, 55, 79, 12), prev?.rh, 65);
    const rh = cand?.notes ?? [];
    if (cand) add(cand.notes, cand.codes);
    return { lh: [bass], rh, labels };
  }

  if (style === 'shell') {
    const sev = seventhCode(c);
    const third = thirdCode(c);
    const bass = bassNote(c, prevBass, 38, 50, 44);
    const bassCode = c.bass ? 'bas' : '1';
    // kies 1-7 of 1-3, wat het dichtst bij de vorige shell ligt
    const opts: { lh: number[]; codes: string[]; rest: string[] }[] = [];
    if (sev) {
      const s = bass + (mod(codePc(c, sev) - bass, 12) || 12);
      opts.push({ lh: [bass, s], codes: [bassCode, sev], rest: [third, fifthCode(c)] });
    }
    const t3 = bass + (mod(codePc(c, third) - bass, 12) || 12);
    opts.push({ lh: [bass, t3], codes: [bassCode, third], rest: [sev ?? fifthCode(c), fifthCode(c)].filter((v, i, a) => a.indexOf(v) === i) });
    let choice = opts[0];
    if (prev && prev.lh.length > 1) {
      choice = opts.reduce((a, b) => (Math.abs(b.lh[1] - prev.lh[1]) < Math.abs(a.lh[1] - prev.lh[1]) ? b : a));
    }
    add(choice.lh, choice.codes);
    const rhCodes = choice.rest.length >= 2 ? choice.rest : [...choice.rest, '5'];
    const cand = pick(placements(rhCodes, c, 57, 79, 12), prev?.rh, 66);
    if (cand) add(cand.notes, cand.codes);
    return { lh: choice.lh, rh: cand?.notes ?? [], labels };
  }

  if (style === 'twoHand') {
    const sev = seventhCode(c);
    const bass = bassNote(c, prevBass, 36, 50, 43);
    const bassCode = c.bass ? 'bas' : '1';
    const fam = chordFamily(c);
    const lhCodes = sev && fam !== 'dim' ? [bassCode, sev] : [bassCode, fifthCode(c)];
    const second = bass + (mod(codePc(c, lhCodes[1]) - bass, 12) || 12);
    const lh = [bass, second];
    add(lh, lhCodes);
    const cand = pick(placements(upperStructure(c), c, 58, 81, 14), prev?.rh, 68);
    if (cand) add(cand.notes, cand.codes);
    return { lh, rh: cand?.notes ?? [], labels };
  }

  // rootless: linkerhand speelt een vierklank zonder grondtoon (de bassist speelt de grondtoon)
  const set = colorSet(c);
  const starts = set.length === 4 ? [set[0], set[2]] : undefined;
  const cand = pick(placements(set, c, 48, 72, 14, starts), prev?.lh, 58);
  if (cand) add(cand.notes, cand.codes);
  return { lh: cand?.notes ?? [], rh: [], labels };
}

export function voiceProgression(chords: Chord[], style: VoicingStyle): Voicing[] {
  const out: Voicing[] = [];
  let prev: Voicing | undefined;
  for (const c of chords) {
    const v = voiceChord(c, style, prev);
    out.push(v);
    prev = v;
  }
  return out;
}

/** Eenvoudige dichte ligging rond centrale C, voor tonen in uitleg. */
export function closeVoicing(c: Chord, center = 62): { notes: number[]; labels: Record<number, string> } {
  const codes = allCodes(c);
  const cand = pick(placements(codes, c, 48, 84, 16), undefined, center);
  const labels: Record<number, string> = {};
  cand?.notes.forEach((m, i) => (labels[m] = cand.codes[i]));
  return { notes: cand?.notes ?? [], labels };
}

/** Akkoord in grondligging vanaf een bepaalde grondtoon-midi (voor lessen). */
export function rootPosition(c: Chord, rootMidi = 60): { notes: number[]; labels: Record<number, string> } {
  const labels: Record<number, string> = {};
  const notes: number[] = [];
  const codes = allCodes(c);
  const rootPc = pcOf(c.root);
  const start = rootMidi - mod(rootMidi - rootPc, 12);
  for (const code of codes) {
    const m = start + iv(code).semis;
    notes.push(m);
    labels[m] = code;
  }
  return { notes, labels };
}

export { has as chordHas };

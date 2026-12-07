import { unzipSync, strFromU8 } from 'fflate';
import { finalizeScore, timeSigBeats, type Score, type ScoreNote } from './model';
import { LETTERS, mod } from '../theory/notes';

const STEP_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const num = (el: Element | null | undefined, sel: string, def = 0) => {
  const t = el?.querySelector(sel)?.textContent;
  const v = t != null ? parseFloat(t) : NaN;
  return Number.isFinite(v) ? v : def;
};

/** Lees (ongecomprimeerde) MusicXML in. */
export function parseMusicXML(xml: string, fallbackTitle = 'Bladmuziek'): Score {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Dit bestand is geen geldige MusicXML.');
  const root = doc.documentElement;
  if (root.nodeName === 'score-timewise') throw new Error('MusicXML "timewise" wordt niet ondersteund. Exporteer als "partwise" (de standaard).');

  const title =
    root.querySelector('work > work-title')?.textContent?.trim() ||
    root.querySelector('movement-title')?.textContent?.trim() ||
    root.querySelector('credit-words')?.textContent?.trim() ||
    fallbackTitle;
  const composer = root.querySelector('identification > creator[type="composer"]')?.textContent?.trim();

  const parts = Array.from(root.querySelectorAll(':scope > part'));
  if (!parts.length) throw new Error('Geen partijen gevonden in dit bestand.');

  const notes: Omit<ScoreNote, 'id'>[] = [];
  let bpm = 0;
  let timeSig = '4/4';
  let keyFifths = 0;
  let firstAttrsSeen = false;

  // bepaal per partij de gemiddelde toonhoogte (voor handverdeling bij losse partijen)
  const partHands: ('L' | 'R' | 'staff')[] = parts.map(() => 'R');
  const stavesOf = (p: Element) => Math.max(1, ...Array.from(p.querySelectorAll('attributes > staves')).map((s) => parseInt(s.textContent || '1')));
  if (parts.length > 1) {
    const avg = parts.map((p) => {
      const ps = Array.from(p.querySelectorAll('note > pitch')).map((pe) => (num(pe, 'octave') + 1) * 12 + STEP_PC[pe.querySelector('step')?.textContent ?? 'C'] + num(pe, 'alter'));
      return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 60;
    });
    parts.forEach((p, i) => (partHands[i] = stavesOf(p) > 1 ? 'staff' : avg[i] < 57 ? 'L' : 'R'));
  } else {
    partHands[0] = stavesOf(parts[0]) > 1 ? 'staff' : 'R';
  }

  parts.forEach((part, pi) => {
    let divisions = 1;
    let measureStart = 0;
    let beatsPerBar = 4;
    const open: Record<string, Omit<ScoreNote, 'id'>> = {};
    for (const measure of Array.from(part.querySelectorAll(':scope > measure'))) {
      let t = 0;
      let maxT = 0;
      let lastStart = 0;
      for (const el of Array.from(measure.children)) {
        switch (el.nodeName) {
          case 'attributes': {
            const d = el.querySelector('divisions');
            if (d) divisions = parseFloat(d.textContent || '1') || 1;
            const time = el.querySelector('time');
            if (time) {
              const ts = `${num(time, 'beats', 4)}/${num(time, 'beat-type', 4)}`;
              beatsPerBar = timeSigBeats(ts);
              if (!firstAttrsSeen || pi === 0) timeSig = ts;
            }
            const key = el.querySelector('key > fifths');
            if (key && pi === 0 && !firstAttrsSeen) keyFifths = parseInt(key.textContent || '0');
            firstAttrsSeen = true;
            break;
          }
          case 'direction': {
            const snd = el.querySelector('sound[tempo]');
            const metro = el.querySelector('metronome > per-minute');
            if (!bpm) {
              if (snd) bpm = parseFloat(snd.getAttribute('tempo') || '0');
              else if (metro) bpm = parseFloat(metro.textContent || '0');
            }
            break;
          }
          case 'sound': {
            if (!bpm && el.getAttribute('tempo')) bpm = parseFloat(el.getAttribute('tempo')!);
            break;
          }
          case 'backup':
            t -= num(el, 'duration') / divisions;
            break;
          case 'forward':
            t += num(el, 'duration') / divisions;
            maxT = Math.max(maxT, t);
            break;
          case 'note': {
            if (el.querySelector('grace')) break;
            const isChord = !!el.querySelector('chord');
            const dur = num(el, 'duration') / divisions;
            const start = isChord ? lastStart : t;
            if (!isChord) {
              lastStart = t;
              t += dur;
              maxT = Math.max(maxT, t);
            }
            const pitch = el.querySelector('pitch');
            if (!pitch || el.querySelector('rest')) break;
            const step = pitch.querySelector('step')?.textContent ?? 'C';
            const midi = (num(pitch, 'octave', 4) + 1) * 12 + STEP_PC[step] + Math.round(num(pitch, 'alter'));
            const staff = num(el, 'staff', 1);
            const hand: 'L' | 'R' = partHands[pi] === 'staff' ? (staff >= 2 ? 'L' : 'R') : (partHands[pi] as 'L' | 'R');
            const ties = Array.from(el.querySelectorAll(':scope > tie')).map((x) => x.getAttribute('type'));
            const k = `${midi}:${hand}`;
            const abs = measureStart + start;
            if (ties.includes('stop') && open[k] && Math.abs(open[k].start + open[k].dur - abs) < 0.05) {
              open[k].dur += dur;
              if (!ties.includes('start')) delete open[k];
              break;
            }
            const n = { midi, start: abs, dur, hand };
            notes.push(n);
            if (ties.includes('start')) open[k] = n;
            break;
          }
        }
      }
      measureStart += maxT > 0 ? maxT : beatsPerBar;
    }
  });

  return finalizeScore({
    id: 'xml-' + Date.now().toString(36),
    title,
    composer,
    source: 'musicxml',
    bpm: bpm || 90,
    beatsPerBar: timeSigBeats(timeSig),
    timeSig,
    keyFifths,
    notes,
    createdAt: Date.now(),
    musicxml: xml,
  });
}

/** .mxl (gecomprimeerde MusicXML) uitpakken. */
export function unzipMXL(buf: ArrayBuffer): string {
  const files = unzipSync(new Uint8Array(buf));
  const container = files['META-INF/container.xml'];
  if (container) {
    const doc = new DOMParser().parseFromString(strFromU8(container), 'application/xml');
    const path = doc.querySelector('rootfile')?.getAttribute('full-path');
    if (path && files[path]) return strFromU8(files[path]);
  }
  const name = Object.keys(files).find((f) => !f.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(f));
  if (!name) throw new Error('Geen MusicXML gevonden in dit .mxl-bestand.');
  return strFromU8(files[name]);
}

// ---------- Score → MusicXML (voor de weergave van niet-XML bronnen) ----------

const TYPES: [number, string, boolean][] = [
  [4, 'whole', false],
  [3, 'half', true],
  [2, 'half', false],
  [1.5, 'quarter', true],
  [1, 'quarter', false],
  [0.75, 'eighth', true],
  [0.5, 'eighth', false],
  [0.25, '16th', false],
];

function splitDur(d: number): number[] {
  const out: number[] = [];
  let rest = Math.round(d * 4) / 4;
  while (rest > 0.124) {
    const t = TYPES.find(([v]) => v <= rest + 1e-6) ?? TYPES[TYPES.length - 1];
    out.push(t[0]);
    rest = Math.round((rest - t[0]) * 4) / 4;
  }
  return out;
}

function pitchXml(midi: number, fifths: number) {
  const flats = fifths < 0;
  const pc = mod(midi, 12);
  const octave = Math.floor(midi / 12) - 1;
  const sharpNames: [number, number][] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
  const flatNames: [number, number][] = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
  const [l, a] = (flats ? flatNames : sharpNames)[pc];
  return `<pitch><step>${LETTERS[l]}</step>${a ? `<alter>${a}</alter>` : ''}<octave>${octave}</octave></pitch>`;
}

/** Bouw eenvoudige piano-MusicXML (twee balken) uit een Score. Gekwantiseerd op zestienden. */
export function scoreToMusicXML(s: Score): string {
  const DIV = 4; // per kwartnoot
  const bpb = s.beatsPerBar;
  const [tsN, tsD] = s.timeSig.split('/');
  const q = (x: number) => Math.round(x * 4) / 4;
  let body = '';
  for (let b = 0; b < s.bars; b++) {
    const m0 = b * bpb;
    const m1 = m0 + bpb;
    let mx = `<measure number="${b + 1}">`;
    if (b === 0) {
      mx += `<attributes><divisions>${DIV}</divisions><key><fifths>${s.keyFifths}</fifths></key><time><beats>${tsN}</beats><beat-type>${tsD}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>`;
      mx += `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(s.bpm)}</per-minute></metronome></direction-type><sound tempo="${Math.round(s.bpm)}"/></direction>`;
    }
    (['R', 'L'] as const).forEach((hand, hi) => {
      if (hi === 1) mx += `<backup><duration>${bpb * DIV}</duration></backup>`;
      const staff = hand === 'R' ? 1 : 2;
      const voice = hand === 'R' ? 1 : 5;
      const inBar = s.notes.filter((n) => n.hand === hand && q(n.start) >= m0 - 1e-6 && q(n.start) < m1 - 1e-6);
      // groepeer op starttijd (akkoorden), monofoon per hand
      const groups = new Map<number, number[]>();
      const durs = new Map<number, number>();
      for (const n of inBar) {
        const st = q(n.start);
        groups.set(st, [...(groups.get(st) ?? []), n.midi]);
        durs.set(st, Math.max(durs.get(st) ?? 0, q(n.dur)));
      }
      const starts = [...groups.keys()].sort((a, b) => a - b);
      let t = m0;
      const rest = (d: number) => {
        for (const part of splitDur(d)) {
          const tp = TYPES.find(([v]) => v === part)!;
          mx += `<note><rest/><duration>${part * DIV}</duration><voice>${voice}</voice><type>${tp[1]}</type>${tp[2] ? '<dot/>' : ''}<staff>${staff}</staff></note>`;
        }
      };
      starts.forEach((st, i) => {
        if (st > t + 1e-6) rest(st - t);
        const nextStart = starts[i + 1] ?? m1;
        const d = Math.max(0.25, Math.min(durs.get(st)!, nextStart - st, m1 - st));
        const pitches = [...new Set(groups.get(st)!)].sort((a, b) => a - b);
        const parts = splitDur(d);
        parts.forEach((part, pi) => {
          const tp = TYPES.find(([v]) => v === part)!;
          pitches.forEach((m, k) => {
            const tie = (pi > 0 ? '<tie type="stop"/>' : '') + (pi < parts.length - 1 ? '<tie type="start"/>' : '');
            const notations = (pi > 0 ? '<tied type="stop"/>' : '') + (pi < parts.length - 1 ? '<tied type="start"/>' : '');
            mx += `<note>${k > 0 ? '<chord/>' : ''}${pitchXml(m, s.keyFifths)}<duration>${part * DIV}</duration>${tie}<voice>${voice}</voice><type>${tp[1]}</type>${tp[2] ? '<dot/>' : ''}<staff>${staff}</staff>${notations ? `<notations>${notations}</notations>` : ''}</note>`;
          });
        });
        t = st + d;
      });
      if (t < m1 - 1e-6) rest(m1 - t);
    });
    mx += '</measure>';
    body += mx;
  }
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0"><work><work-title>${esc(s.title)}</work-title></work><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">${body}</part></score-partwise>`;
}

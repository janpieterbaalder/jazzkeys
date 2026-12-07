import { useEffect, useRef } from 'react';
import { Accidental, Annotation, Dot, Formatter, GhostNote, Renderer, Stave, StaveConnector, StaveNote, Voice } from 'vexflow';
import { LETTERS, midiOf, parsePitch, spellMidi, accText, type Key, keyName, keyFifths } from '../theory/notes';

export interface StaffItem {
  /** gespelde toonhoogtes, bv. 'F#4', 'Bb3', of midi-nummers */
  notes: (string | number)[];
  dur?: 'w' | 'h' | 'q' | '8' | 'hd' | 'qd';
  color?: string;
  /** tekst boven de noot (bv. akkoordsymbool) */
  above?: string;
  /** tekst onder de noot */
  below?: string;
}

interface Props {
  items: StaffItem[];
  clef?: 'treble' | 'bass' | 'grand';
  keySig?: Key | null;
  width?: number;
  timeSig?: string;
  /** split-punt voor grand staff (midi) */
  split?: number;
  className?: string;
  ariaLabel?: string;
}

const INK = '#2b2723';

function toPitchString(n: string | number, key?: Key | null): string {
  if (typeof n === 'number') {
    const p = spellMidi(n, key ?? null);
    return LETTERS[p.letter] + accText(p.acc, false) + p.octave;
  }
  return n;
}

function vfKey(p: string): { key: string; midi: number; letter: number; acc: number; octave: number } {
  const pp = parsePitch(p)!;
  return { key: LETTERS[pp.letter].toLowerCase() + accText(pp.acc, false) + '/' + pp.octave, midi: midiOf(pp), letter: pp.letter, acc: pp.acc, octave: pp.octave };
}

/** voortekening per letter (0=C..6=B) */
function keyAccs(key: Key | null): number[] {
  const accs = [0, 0, 0, 0, 0, 0, 0];
  if (!key) return accs;
  const f = keyFifths(key);
  const sharps = [3, 0, 4, 1, 5, 2, 6];
  const flats = [6, 2, 5, 1, 4, 0, 3];
  if (f > 0) sharps.slice(0, f).forEach((l) => (accs[l] = 1));
  if (f < 0) flats.slice(0, -f).forEach((l) => (accs[l] = -1));
  return accs;
}

const ACC_SYM: Record<number, string> = { [-2]: 'bb', [-1]: 'b', 0: 'n', 1: '#', 2: '##' };

const BEATS: Record<string, number> = { w: 4, h: 2, q: 1, '8': 0.5, hd: 3, qd: 1.5 };

export function Staff({ items, clef = 'treble', keySig = null, width = 320, timeSig, split = 60, className, ariaLabel }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const sig = JSON.stringify({ items, clef, keySig, width, timeSig, split });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = '';
    const grand = clef === 'grand';
    const height = grand ? 250 : 140;
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(width, height);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);

    const x = 8;
    const w = width - 16;
    const keySpec = keySig ? keyName(keySig, false) : 'C';
    const topY = grand ? 18 : 22;
    const treble = new Stave(x, topY, w);
    if (clef !== 'bass') treble.addClef('treble');
    else treble.addClef('bass');
    if (keySig) treble.addKeySignature(keySpec);
    if (timeSig) treble.addTimeSignature(timeSig);
    treble.setContext(ctx).draw();

    let bass: Stave | null = null;
    if (grand) {
      bass = new Stave(x, topY + 110, w);
      bass.addClef('bass');
      if (keySig) bass.addKeySignature(keySpec);
      if (timeSig) bass.addTimeSignature(timeSig);
      bass.setContext(ctx).draw();
      new StaveConnector(treble, bass).setType('brace').setContext(ctx).draw();
      new StaveConnector(treble, bass).setType('singleLeft').setContext(ctx).draw();
      new StaveConnector(treble, bass).setType('singleRight').setContext(ctx).draw();
    }

    const sigAccs = keyAccs(keySig);
    const makeNotes = (target: 'treble' | 'bass', staffClef: 'treble' | 'bass') => {
      const memory: Record<string, number> = {};
      return items.map((it) => {
        const dur = it.dur ?? 'w';
        const all = it.notes.map((n) => vfKey(toPitchString(n, keySig)));
        const mine = grand ? all.filter((k) => (target === 'treble' ? k.midi >= split : k.midi < split)) : all;
        if (!mine.length) return new GhostNote({ duration: dur });
        mine.sort((a, b) => a.midi - b.midi);
        const sn = new StaveNote({ clef: staffClef, keys: mine.map((k) => k.key), duration: dur, auto_stem: true });
        mine.forEach((k, i) => {
          const slot = k.letter + ':' + k.octave;
          const cur = memory[slot] ?? sigAccs[k.letter];
          if (cur !== k.acc) {
            sn.addModifier(new Accidental(ACC_SYM[k.acc]), i);
            memory[slot] = k.acc;
          }
        });
        if (dur.endsWith('d')) Dot.buildAndAttach([sn], { all: true });
        if (it.color) sn.setStyle({ fillStyle: it.color, strokeStyle: it.color });
        const showAbove = target === 'treble' && it.above;
        const showBelow = (grand ? target === 'bass' : true) && it.below;
        if (showAbove) {
          const a = new Annotation(it.above!).setFont('Instrument Sans Variable, sans-serif', 13, 'bold').setVerticalJustification(Annotation.VerticalJustify.TOP);
          sn.addModifier(a, 0);
        }
        if (showBelow) {
          const b = new Annotation(it.below!).setFont('Instrument Sans Variable, sans-serif', 12, 'normal').setVerticalJustification(Annotation.VerticalJustify.BOTTOM);
          sn.addModifier(b, 0);
        }
        return sn;
      });
    };

    const totalBeats = items.reduce((s, it) => s + (BEATS[it.dur ?? 'w'] ?? 4), 0);
    const mkVoice = (notes: (StaveNote | GhostNote)[]) => {
      const v = new Voice({ num_beats: Math.max(1, totalBeats), beat_value: 4 });
      v.setMode(Voice.Mode.SOFT);
      v.addTickables(notes);
      return v;
    };

    const vT = mkVoice(makeNotes('treble', clef === 'bass' ? 'bass' : 'treble'));
    const voices = [vT];
    let vB: Voice | null = null;
    if (grand && bass) {
      vB = mkVoice(makeNotes('bass', 'bass'));
      voices.push(vB);
    }
    const fmt = new Formatter();
    voices.forEach((v) => fmt.joinVoices([v]));
    const startX = Math.max(treble.getNoteStartX(), bass ? bass.getNoteStartX() : 0);
    fmt.format(voices, Math.max(40, x + w - startX - 16));
    vT.draw(ctx, treble);
    if (vB && bass) vB.draw(ctx, bass);

    const svg = el.querySelector('svg');
    if (svg) {
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('width', '100%');
      svg.removeAttribute('height');
      svg.style.maxWidth = width * 1.6 + 'px';
      if (ariaLabel) svg.setAttribute('aria-label', ariaLabel);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  return <div className={'staff-box ' + (className ?? '')} ref={ref} />;
}

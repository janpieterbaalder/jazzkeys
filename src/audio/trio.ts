import * as Tone from 'tone';
import { chordFamily, chordTones, type Chord } from '../theory/chords';
import { mod, pcOf } from '../theory/notes';
import type { Feel, TimedChord } from '../theory/songs';
import { voiceProgression, type VoicingStyle } from '../theory/voicing';
import { getMaster, getReverb, midiToFreqName, triggerNote } from './engine';
import type { BeatEvent } from './player';

// ---------- Instrumenten (lui aangemaakt) ----------

let kit: {
  bass: Tone.MonoSynth;
  ride: Tone.MetalSynth;
  hat: Tone.MetalSynth;
  kick: Tone.MembraneSynth;
  rim: Tone.NoiseSynth;
  brush: Tone.NoiseSynth;
  click: Tone.Synth;
} | null = null;

function getKit() {
  if (kit) return kit;
  const master = getMaster();
  const bass = new Tone.MonoSynth({
    oscillator: { type: 'triangle' },
    filter: { Q: 1.2, type: 'lowpass', rolloff: -24 },
    envelope: { attack: 0.004, decay: 0.42, sustain: 0.28, release: 0.22 },
    filterEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.25, release: 0.3, baseFrequency: 160, octaves: 2.8 },
    volume: -4,
  }).connect(master);
  const cymbalBus = new Tone.Filter(3200, 'highpass').connect(getReverb());
  const ride = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 1.3, release: 0.3 },
    harmonicity: 5.1,
    modulationIndex: 26,
    resonance: 5600,
    octaves: 1.1,
    volume: -31,
  }).connect(cymbalBus);
  const hat = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.05, release: 0.02 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 7000,
    octaves: 1.5,
    volume: -36,
  }).connect(cymbalBus);
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.03,
    octaves: 4,
    envelope: { attack: 0.001, decay: 0.32, sustain: 0, release: 0.1 },
    volume: -20,
  }).connect(master);
  const rimFilter = new Tone.Filter(1900, 'bandpass').connect(master);
  const rim = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.045, sustain: 0 }, volume: -20 }).connect(rimFilter);
  const brushFilter = new Tone.Filter(4200, 'bandpass').connect(master);
  const brush = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.03, decay: 0.22, sustain: 0 }, volume: -30 }).connect(brushFilter);
  const click = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 }, volume: -14 }).connect(master);
  kit = { bass, ride, hat, kick, rim, brush, click };
  return kit;
}

/** Speel een trio- of piano-event af. */
export function playTrioEvent(ev: BeatEvent, time: number, spb: number) {
  const k = getKit();
  const vel = ev.vel ?? 0.8;
  try {
    switch (ev.kind) {
      case 'bass':
        k.bass.triggerAttackRelease(midiToFreqName(ev.midi!), ev.dur * spb * 0.92, time, vel);
        break;
      case 'piano':
        triggerNote(ev.midi!, ev.dur * spb, time, vel);
        break;
      case 'ride':
        k.ride.triggerAttackRelease(310, 0.6, time, vel);
        break;
      case 'hat':
        k.hat.triggerAttackRelease(420, 0.05, time, vel);
        break;
      case 'kick':
        k.kick.triggerAttackRelease('C1', 0.2, time, vel);
        break;
      case 'rim':
        k.rim.triggerAttackRelease(0.04, time, vel);
        break;
      case 'brush':
        k.brush.triggerAttackRelease(0.18, time, vel);
        break;
      case 'click':
        k.click.triggerAttackRelease(ev.midi === 1 ? 'C6' : 'G5', 0.05, time, vel);
        break;
    }
  } catch {
    // Monofone synths weigeren twee aanslagen op exact hetzelfde moment; dat negeren we.
  }
}

// ---------- Arrangement ----------

export interface TrioOptions {
  feel: Feel;
  beatsPerBar: number;
  bass: boolean;
  drums: boolean;
  piano: boolean;
  pianoStyle: VoicingStyle;
  countIn?: boolean;
}

function nearest(pc: number, ref: number, lo = 31, hi = 50) {
  let best = -1;
  for (let m = lo; m <= hi; m++) {
    if (mod(m, 12) !== pc) continue;
    if (best < 0 || Math.abs(m - ref) < Math.abs(best - ref)) best = m;
  }
  return best < 0 ? lo + mod(pc - lo, 12) : best;
}

function tonePc(c: Chord, code: string) {
  const t = chordTones(c).find((x) => x.code === code);
  return t ? pcOf(t.note) : null;
}

function walkingBass(chords: TimedChord[], total: number): BeatEvent[] {
  const out: BeatEvent[] = [];
  let prev = 40;
  let variant = 0;
  chords.forEach((tc, i) => {
    const c = tc.chord;
    const bassPc = c.bass ? pcOf(c.bass) : pcOf(c.root);
    const next = chords[i + 1] ?? chords[0];
    const nextPc = next.chord.bass ? pcOf(next.chord.bass) : pcOf(next.chord.root);
    const beats = Math.max(1, Math.round(tc.beats));
    const third = tonePc(c, '3') ?? tonePc(c, 'b3') ?? tonePc(c, '4') ?? bassPc;
    const fifth = tonePc(c, '5') ?? tonePc(c, 'b5') ?? tonePc(c, '#5') ?? bassPc;
    const seventh = tonePc(c, 'b7') ?? tonePc(c, '7') ?? tonePc(c, '6') ?? tonePc(c, 'bb7');
    const root = nearest(bassPc, prev);
    const line: number[] = [root];
    variant = (variant + 1) % 3;
    for (let b = 1; b < beats; b++) {
      const isLast = b === beats - 1;
      if (isLast) {
        // chromatische nadering naar de volgende grondtoon
        const target = nearest(nextPc, line[line.length - 1]);
        const from = line[line.length - 1];
        line.push(target > from ? target - 1 : target + 1);
      } else {
        const options = variant === 0 ? [third, fifth, seventh ?? fifth] : variant === 1 ? [fifth, seventh ?? third, third] : [mod(bassPc + 2, 12), third, fifth];
        const pc = options[(b - 1) % options.length]!;
        line.push(nearest(pc, line[line.length - 1]));
      }
    }
    line.forEach((m, b) => out.push({ beat: tc.start + b, dur: 0.95, kind: 'bass', midi: m, vel: b === 0 ? 0.95 : 0.82 }));
    prev = line[line.length - 1];
  });
  return out.filter((e) => e.beat < total);
}

function twoFeelBass(chords: TimedChord[], beatsPerBar: number, feel: Feel): BeatEvent[] {
  const out: BeatEvent[] = [];
  let prev = 40;
  for (const tc of chords) {
    const c = tc.chord;
    const rootPc = c.bass ? pcOf(c.bass) : pcOf(c.root);
    const fifthPc = tonePc(c, '5') ?? tonePc(c, 'b5') ?? rootPc;
    const root = nearest(rootPc, prev);
    if (feel === 'bossa') {
      const fifth = nearest(fifthPc, root - 5 > 30 ? root - 5 : root + 7);
      for (let b = 0; b < tc.beats - 0.01; b += 4) {
        const left = tc.beats - b;
        out.push({ beat: tc.start + b, dur: 1.4, kind: 'bass', midi: root, vel: 0.9 });
        if (left > 1.5) out.push({ beat: tc.start + b + 1.5, dur: 0.45, kind: 'bass', midi: fifth, vel: 0.7 });
        if (left > 2) out.push({ beat: tc.start + b + 2, dur: 1.4, kind: 'bass', midi: fifth, vel: 0.85 });
        if (left > 3.5) out.push({ beat: tc.start + b + 3.5, dur: 0.45, kind: 'bass', midi: root, vel: 0.7 });
      }
    } else if (feel === 'waltz' || beatsPerBar === 3) {
      for (let b = 0; b < tc.beats - 0.01; b += 3) {
        out.push({ beat: tc.start + b, dur: 1.9, kind: 'bass', midi: root, vel: 0.9 });
        if (tc.beats - b > 2) out.push({ beat: tc.start + b + 2, dur: 0.9, kind: 'bass', midi: nearest(fifthPc, root), vel: 0.75 });
      }
    } else {
      // ballad: halve noten grondtoon – kwint
      for (let b = 0; b < tc.beats - 0.01; b += 2) {
        const pc = Math.round(b) % 4 === 0 ? rootPc : fifthPc;
        out.push({ beat: tc.start + b, dur: Math.min(2, tc.beats - b) * 0.95, kind: 'bass', midi: nearest(pc, root), vel: 0.85 });
      }
    }
    prev = root;
  }
  return out;
}

function drums(total: number, beatsPerBar: number, feel: Feel): BeatEvent[] {
  const out: BeatEvent[] = [];
  const bars = Math.ceil(total / beatsPerBar);
  for (let bar = 0; bar < bars; bar++) {
    const s = bar * beatsPerBar;
    if (feel === 'swing') {
      for (let b = 0; b < beatsPerBar; b++) {
        out.push({ beat: s + b, dur: 0.5, kind: 'ride', vel: b % 2 ? 0.9 : 0.75 });
        if (b % 2 === 1) out.push({ beat: s + b + 2 / 3, dur: 0.3, kind: 'ride', vel: 0.55 });
        if (b % 2 === 1) out.push({ beat: s + b, dur: 0.1, kind: 'hat', vel: 0.8 });
        out.push({ beat: s + b, dur: 0.1, kind: 'kick', vel: 0.35 });
      }
    } else if (feel === 'bossa') {
      for (let e = 0; e < beatsPerBar * 2; e++) out.push({ beat: s + e / 2, dur: 0.1, kind: 'hat', vel: e % 2 ? 0.5 : 0.75 });
      const rimPattern = bar % 2 === 0 ? [0, 1.5, 3] : [1, 2.5];
      rimPattern.forEach((r) => out.push({ beat: s + r, dur: 0.1, kind: 'rim', vel: 0.8 }));
      [0, 1.5, 2, 3.5].forEach((k) => out.push({ beat: s + k, dur: 0.1, kind: 'kick', vel: k % 2 === 0 ? 0.7 : 0.45 }));
    } else if (feel === 'waltz' || beatsPerBar === 3) {
      for (let b = 0; b < beatsPerBar; b++) {
        out.push({ beat: s + b, dur: 0.5, kind: 'ride', vel: b === 0 ? 0.85 : 0.65 });
        if (b === 1) out.push({ beat: s + b + 2 / 3, dur: 0.3, kind: 'ride', vel: 0.5 });
        if (b > 0) out.push({ beat: s + b, dur: 0.1, kind: 'hat', vel: 0.6 });
      }
      out.push({ beat: s, dur: 0.1, kind: 'kick', vel: 0.4 });
    } else {
      // ballad met brushes
      for (let b = 0; b < beatsPerBar; b++) {
        out.push({ beat: s + b, dur: 0.2, kind: 'brush', vel: b % 2 ? 0.9 : 0.7 });
        if (b % 2 === 1) out.push({ beat: s + b, dur: 0.1, kind: 'hat', vel: 0.55 });
      }
      out.push({ beat: s, dur: 0.1, kind: 'kick', vel: 0.3 });
    }
  }
  return out.filter((e) => e.beat < total);
}

function comping(chords: TimedChord[], feel: Feel, style: VoicingStyle): BeatEvent[] {
  const out: BeatEvent[] = [];
  const voicings = voiceProgression(
    chords.map((c) => c.chord),
    style,
  );
  chords.forEach((tc, i) => {
    const v = voicings[i];
    const notes = style === 'rootless' ? v.lh : [...v.rh, ...(style === 'shell' ? v.lh.slice(1) : [])];
    const hits: { at: number; dur: number; vel: number }[] = [];
    if (feel === 'swing') {
      for (let b = 0; b < tc.beats - 0.01; b += 4) {
        const left = tc.beats - b;
        hits.push({ at: b, dur: 0.6, vel: 0.6 });
        if (left > 1.7) hits.push({ at: b + 1 + 2 / 3, dur: Math.min(1.2, left - 1.7), vel: 0.52 });
      }
    } else if (feel === 'bossa') {
      for (let b = 0; b < tc.beats - 0.01; b += 4) {
        const left = tc.beats - b;
        hits.push({ at: b, dur: 1.2, vel: 0.55 });
        if (left > 1.5) hits.push({ at: b + 1.5, dur: 0.4, vel: 0.45 });
        if (left > 3) hits.push({ at: b + 3, dur: 0.9, vel: 0.5 });
      }
    } else {
      hits.push({ at: 0, dur: tc.beats * 0.97, vel: 0.5 });
    }
    hits.forEach((h) => notes.forEach((m) => out.push({ beat: tc.start + h.at, dur: h.dur, kind: 'piano', midi: m, vel: h.vel })));
  });
  return out;
}

export function arrangeTrio(chords: TimedChord[], totalBeats: number, opts: TrioOptions): BeatEvent[] {
  let ev: BeatEvent[] = [];
  if (opts.bass) ev = ev.concat(opts.feel === 'swing' ? walkingBass(chords, totalBeats) : twoFeelBass(chords, opts.beatsPerBar, opts.feel));
  if (opts.drums) ev = ev.concat(drums(totalBeats, opts.beatsPerBar, opts.feel));
  if (opts.piano) ev = ev.concat(comping(chords, opts.feel, opts.pianoStyle));
  return ev;
}

export function countInEvents(beatsPerBar: number): BeatEvent[] {
  return Array.from({ length: beatsPerBar }, (_, i) => ({ beat: i, dur: 0.1, kind: 'click', midi: i === 0 ? 1 : 0, vel: 0.9 }));
}

export { chordFamily };

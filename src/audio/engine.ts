import * as Tone from 'tone';

// Salamander Grand Piano (CC-BY 3.0, Alexander Holm), gehost door Tone.js
const SALAMANDER = 'https://tonejs.github.io/audio/salamander/';
const URLS: Record<string, string> = {};
['A0', 'C1', 'D#1', 'F#1', 'A1', 'C2', 'D#2', 'F#2', 'A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6', 'D#6', 'F#6', 'A6', 'C7', 'D#7', 'F#7', 'A7', 'C8'].forEach(
  (n) => (URLS[n] = n.replace('#', 's') + '.mp3'),
);

type Listener = (state: AudioState) => void;
export type AudioState = 'idle' | 'loading' | 'ready' | 'fallback';

let state: AudioState = 'idle';
const listeners = new Set<Listener>();
let piano: Tone.Sampler | Tone.PolySynth | null = null;
let master: Tone.Volume | null = null;
let reverb: Tone.Reverb | null = null;
let loading: Promise<void> | null = null;

function setState(s: AudioState) {
  state = s;
  listeners.forEach((l) => l(s));
}

export function onAudioState(l: Listener) {
  listeners.add(l);
  l(state);
  return () => {
    listeners.delete(l);
  };
}

export function getAudioState() {
  return state;
}

export function getMaster(): Tone.Volume {
  if (!master) {
    master = new Tone.Volume(-4).toDestination();
    reverb = new Tone.Reverb({ decay: 2.6, wet: 0.17 });
    reverb.connect(master);
  }
  return master;
}

export function getReverb(): Tone.Reverb {
  getMaster();
  return reverb!;
}

function makeFallback() {
  const synth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle8' },
    envelope: { attack: 0.005, decay: 1.2, sustain: 0.15, release: 1.4 },
    volume: -10,
  });
  synth.connect(getReverb());
  return synth;
}

/** Start de audio (moet na een tik/klik van de gebruiker) en laad de vleugel. */
export function initAudio(): Promise<void> {
  if (loading) {
    void Tone.start();
    return loading;
  }
  setState('loading');
  loading = (async () => {
    await Tone.start();
    getMaster();
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = (ok: boolean, sampler?: Tone.Sampler) => {
        if (done) return;
        done = true;
        if (ok && sampler) {
          piano = sampler;
          setState('ready');
        } else {
          piano = makeFallback();
          setState('fallback');
        }
        resolve();
      };
      try {
        const sampler = new Tone.Sampler({
          urls: URLS,
          baseUrl: SALAMANDER,
          release: 1.1,
          onload: () => finish(true, sampler),
          onerror: () => finish(false),
        });
        sampler.connect(getReverb());
        setTimeout(() => finish(false), 15000);
      } catch {
        finish(false);
      }
    });
  })();
  return loading;
}

export const now = () => Tone.now();

export function midiToFreqName(m: number) {
  return Tone.Frequency(m, 'midi').toNote();
}

/** Speel noten (MIDI) tegelijk of gebroken. */
export async function playNotes(midis: number[], opts: { dur?: number; at?: number; velocity?: number; stagger?: number } = {}) {
  await initAudio();
  if (!piano) return;
  const t0 = opts.at ?? Tone.now() + 0.02;
  const dur = opts.dur ?? 1.6;
  const vel = opts.velocity ?? 0.72;
  const sorted = [...midis].sort((a, b) => a - b);
  sorted.forEach((m, i) => {
    piano!.triggerAttackRelease(midiToFreqName(m), dur, t0 + i * (opts.stagger ?? 0), vel);
  });
}

/** Directe aanslag zonder await (voor geplande events; audio moet al gestart zijn). */
export function triggerNote(midi: number, dur: number, time: number, velocity = 0.7) {
  if (!piano) return;
  piano.triggerAttackRelease(midiToFreqName(midi), Math.max(0.05, dur), time, velocity);
}

export function releaseAll() {
  if (piano && 'releaseAll' in piano) (piano as Tone.Sampler).releaseAll();
}

export function setMasterVolume(db: number) {
  getMaster().volume.value = db;
}

/** Speel een rijtje akkoorden achter elkaar. Geeft een stopfunctie terug. */
export async function playSequence(steps: { notes: number[]; beats: number }[], bpm: number, onStep?: (i: number) => void): Promise<() => void> {
  await initAudio();
  const spb = 60 / bpm;
  let t = Tone.now() + 0.08;
  const timers: number[] = [];
  const startWall = performance.now();
  const startAudio = t;
  steps.forEach((s, i) => {
    s.notes.forEach((m) => triggerNote(m, s.beats * spb * 0.98, t, 0.66));
    const delayMs = (t - startAudio) * 1000;
    timers.push(window.setTimeout(() => onStep?.(i), delayMs + 60));
    t += s.beats * spb;
  });
  timers.push(window.setTimeout(() => onStep?.(-1), (t - startAudio) * 1000 + 80));
  void startWall;
  return () => {
    timers.forEach((x) => clearTimeout(x));
    releaseAll();
    onStep?.(-1);
  };
}

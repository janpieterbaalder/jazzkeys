import * as Tone from 'tone';
import { initAudio, releaseAll } from './engine';

export interface BeatEvent {
  /** start in tellen (kwartnoten) in de muziek */
  beat: number;
  /** duur in tellen */
  dur: number;
  kind: string;
  midi?: number;
  vel?: number;
  hand?: 'L' | 'R';
  id?: number;
}

export type SoundFn = (ev: BeatEvent, time: number, secPerBeat: number) => void;

const LOOKAHEAD = 0.25; // seconden

/**
 * Een eenvoudige, nauwkeurige planner: speelt BeatEvents af op de AudioContext-klok,
 * met tempo-aanpassing, lussen en een afspeelpositie voor animaties.
 */
export class BeatPlayer {
  private events: BeatEvent[] = [];
  private length = 0;
  private bpm = 100;
  private playing = false;
  private timer: number | null = null;
  private anchorTime = 0; // audiotijd waarop transport-tel 0 begon
  private anchorP = 0; // transport-tel op anchorTime
  private scheduledUntil = 0; // transport-tel
  private from = 0; // muziektel bij start
  private loopRange: [number, number] | null = null;
  private pausedAt = 0;
  onEnd?: () => void;

  constructor(private sound: SoundFn) {}

  setTimeline(events: BeatEvent[], lengthBeats: number) {
    this.events = [...events].sort((a, b) => a.beat - b.beat);
    this.length = lengthBeats;
  }

  setLoop(range: [number, number] | null) {
    const pos = this.position();
    this.loopRange = range && range[1] - range[0] > 0.01 ? range : null;
    if (this.playing) this.restartAt(pos);
  }

  getLoop() {
    return this.loopRange;
  }

  setBpm(bpm: number) {
    if (this.playing) {
      const p = this.transportBeat();
      this.anchorTime = Tone.now();
      this.anchorP = p;
    }
    this.bpm = bpm;
  }

  getBpm() {
    return this.bpm;
  }

  isPlaying() {
    return this.playing;
  }

  private transportBeat() {
    if (!this.playing) return 0;
    return this.anchorP + ((Tone.now() - this.anchorTime) * this.bpm) / 60;
  }

  /** huidige positie in de muziek (tellen) */
  position(): number {
    if (!this.playing) return this.pausedAt;
    const p = Math.max(0, this.transportBeat());
    if (this.loopRange) {
      const [a, b] = this.loopRange;
      const len = b - a;
      const off = this.from - a;
      return a + (((off + p) % len) + len) % len;
    }
    return this.from + p;
  }

  async start(fromBeat = 0) {
    await initAudio();
    this.stopTimer();
    this.from = fromBeat;
    if (this.loopRange && (fromBeat < this.loopRange[0] || fromBeat >= this.loopRange[1])) this.from = this.loopRange[0];
    this.anchorTime = Tone.now() + 0.12;
    this.anchorP = 0;
    this.scheduledUntil = 0;
    this.playing = true;
    this.timer = window.setInterval(() => this.tick(), 25);
    this.tick();
  }

  private restartAt(pos: number) {
    void this.start(pos);
  }

  pause() {
    this.pausedAt = this.position();
    this.playing = false;
    this.stopTimer();
    releaseAll();
  }

  stop() {
    this.playing = false;
    this.pausedAt = 0;
    this.stopTimer();
    releaseAll();
  }

  seek(beat: number) {
    if (this.playing) this.restartAt(beat);
    else this.pausedAt = beat;
  }

  private stopTimer() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private schedule(p0: number, p1: number) {
    const spb = 60 / this.bpm;
    const timeOf = (p: number) => this.anchorTime + (p - this.anchorP) * spb;
    if (this.loopRange) {
      const [a, b] = this.loopRange;
      const len = b - a;
      const off = this.from - a; // transport p=0 komt overeen met muziektel a+off
      for (const ev of this.events) {
        if (ev.beat < a || ev.beat >= b) continue;
        const rel = ev.beat - a; // 0..len
        // p = rel - off + k*len
        const kMin = Math.ceil((p0 - (rel - off)) / len - 1e-9);
        for (let k = kMin; ; k++) {
          const p = rel - off + k * len;
          if (p >= p1) break;
          if (p >= p0) this.sound(ev, timeOf(p), spb);
        }
      }
    } else {
      const s0 = this.from + p0;
      const s1 = this.from + p1;
      for (const ev of this.events) {
        if (ev.beat >= s1) break;
        if (ev.beat >= s0) this.sound(ev, timeOf(ev.beat - this.from), spb);
      }
    }
  }

  private tick() {
    if (!this.playing) return;
    const horizon = this.transportBeat() + (LOOKAHEAD * this.bpm) / 60;
    if (horizon > this.scheduledUntil) {
      this.schedule(this.scheduledUntil, horizon);
      this.scheduledUntil = horizon;
    }
    if (!this.loopRange && this.position() > this.length + 0.25) {
      this.playing = false;
      this.pausedAt = 0;
      this.stopTimer();
      this.onEnd?.();
    }
  }
}

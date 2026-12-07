import { Midi } from '@tonejs/midi';
import { finalizeScore, timeSigBeats, type Score, type ScoreNote } from './model';

export function parseMidiFile(buf: ArrayBuffer, name = 'MIDI-bestand'): Score {
  const midi = new Midi(buf);
  const ppq = midi.header.ppq || 480;
  const bpm = midi.header.tempos[0]?.bpm ?? 100;
  const ts = midi.header.timeSignatures[0]?.timeSignature ?? [4, 4];
  const timeSig = `${ts[0]}/${ts[1]}`;
  const keyFifths = (() => {
    const k = midi.header.keySignatures[0];
    if (!k) return 0;
    const order = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
    const i = order.indexOf(k.key);
    return i >= 0 ? i - 7 : 0;
  })();

  const tracks = midi.tracks.filter((t) => t.notes.length > 0 && t.channel !== 9);
  if (!tracks.length) throw new Error('Dit MIDI-bestand bevat geen pianonoten.');
  const avg = tracks.map((t) => t.notes.reduce((s, n) => s + n.midi, 0) / t.notes.length);
  const notes: Omit<ScoreNote, 'id'>[] = [];
  tracks.forEach((t, ti) => {
    const single = tracks.length === 1;
    const trackHand: 'L' | 'R' = avg[ti] >= 58 ? 'R' : 'L';
    for (const n of t.notes) {
      const hand: 'L' | 'R' = single ? (n.midi < 60 ? 'L' : 'R') : trackHand;
      notes.push({ midi: n.midi, start: n.ticks / ppq, dur: Math.max(0.1, n.durationTicks / ppq), hand });
    }
  });

  return finalizeScore({
    id: 'midi-' + Date.now().toString(36),
    title: midi.name?.trim() || name.replace(/\.(mid|midi)$/i, ''),
    source: 'midi',
    bpm: Math.round(bpm),
    beatsPerBar: timeSigBeats(timeSig),
    timeSig,
    keyFifths,
    notes,
    createdAt: Date.now(),
  });
}

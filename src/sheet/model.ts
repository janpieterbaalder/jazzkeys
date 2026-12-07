export interface ScoreNote {
  id: number;
  midi: number;
  /** start in kwartnoten vanaf het begin */
  start: number;
  /** duur in kwartnoten */
  dur: number;
  hand: 'L' | 'R';
}

export interface Score {
  id: string;
  title: string;
  composer?: string;
  source: 'demo' | 'musicxml' | 'midi' | 'pdf';
  bpm: number;
  /** kwartnoten per maat */
  beatsPerBar: number;
  timeSig: string;
  keyFifths: number;
  notes: ScoreNote[];
  bars: number;
  chords?: { start: number; symbol: string }[];
  createdAt: number;
  /** originele of gegenereerde MusicXML (voor de bladmuziekweergave) */
  musicxml?: string;
  note?: string;
}

export function finalizeScore(s: Omit<Score, 'bars' | 'notes'> & { notes: Omit<ScoreNote, 'id'>[] }): Score {
  const notes = s.notes
    .filter((n) => n.dur > 0.01 && n.midi >= 21 && n.midi <= 108)
    .sort((a, b) => a.start - b.start || a.midi - b.midi)
    .map((n, i) => ({ ...n, id: i }));
  const end = notes.reduce((m, n) => Math.max(m, n.start + n.dur), 0);
  const bars = Math.max(1, Math.ceil(end / s.beatsPerBar - 1e-6));
  return { ...s, notes, bars };
}

export function timeSigBeats(ts: string) {
  const [a, b] = ts.split('/').map(Number);
  if (!a || !b) return 4;
  return (a * 4) / b;
}

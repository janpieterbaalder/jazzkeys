import { useMemo } from 'react';
import type { Voicing } from '../theory/voicing';
import { Keyboard, rangeFor, type KeyMark } from './Keyboard';
import { midiLabel } from '../theory/notes';
import { Staff } from './Staff';
import type { Key } from '../theory/notes';

export function voicingMarks(v: Voicing, labels: 'interval' | 'names' | 'none', preferFlats = false, extra?: Record<number, KeyMark>) {
  const marks: Record<number, KeyMark> = {};
  const lab = (m: number) => (labels === 'interval' ? v.labels[m] : labels === 'names' ? midiLabel(m, preferFlats).replace(/-?\d+$/, '') : undefined);
  v.lh.forEach((m) => (marks[m] = { mark: 'lh', label: lab(m) }));
  v.rh.forEach((m) => (marks[m] = { mark: 'rh', label: lab(m) }));
  if (extra) Object.assign(marks, extra);
  return marks;
}

interface Props {
  voicing: Voicing;
  labels?: 'interval' | 'names' | 'none';
  range?: [number, number];
  staff?: boolean;
  keySig?: Key | null;
  height?: number;
  preferFlats?: boolean;
  onPress?: (m: number) => void;
  title?: string;
}

/** Toetsenbord (en optioneel notenbalk) met een voicing: links blauw, rechts rood. */
export function ChordView({ voicing, labels = 'interval', range, staff, keySig, height = 140, preferFlats, onPress, title }: Props) {
  const notes = [...voicing.lh, ...voicing.rh];
  const [lo, hi] = range ?? rangeFor(notes, 24, 3);
  const marks = useMemo(() => voicingMarks(voicing, labels, preferFlats), [voicing, labels, preferFlats]);
  return (
    <div className="chord-view">
      {title && <div className="chord-view-title">{title}</div>}
      <Keyboard from={lo} to={hi} marks={marks} labels="given" height={height} onPress={onPress} preferFlats={preferFlats} />
      {staff && notes.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <Staff items={[{ notes }]} clef={voicing.lh.length || notes.some((n) => n < 57) ? 'grand' : 'treble'} keySig={keySig ?? null} width={260} />
        </div>
      )}
    </div>
  );
}

export function HandLegend() {
  return (
    <div className="hand-legend ui tiny">
      <span><i className="dot lh" /> linkerhand</span>
      <span><i className="dot rh" /> rechterhand</span>
    </div>
  );
}

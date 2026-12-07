import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { iv, keyFromName, noteName, transpose, midiLabel } from '../theory/notes';
import { parseChart } from '../theory/songs';
import { scaleMidis } from '../theory/scales';
import { ChartPlayer } from '../components/ChartPlayer';
import { Keyboard, type KeyMark } from '../components/Keyboard';
import { playTimeline, prettyChord } from '../lib/music';
import { useProgress, todayKey } from '../store/progress';
import { IconBack, IconPlay } from '../components/Icons';

const KEYS = ['C', 'F', 'G', 'Bb', 'D', 'Eb', 'A', 'Ab', 'E', 'Db', 'B', 'Gb'];

export function Warmup() {
  const markTask = useProgress((s) => s.markTask);
  const done = useProgress((s) => !!s.days[todayKey()]?.tasks.warmup);
  const dayIdx = Math.floor(Date.now() / 86400000) % KEYS.length;
  const [k, setK] = useState(dayIdx);
  const key = KEYS[k];
  const tonic = keyFromName(key).tonic;
  const flats = key.includes('b') || key === 'F';
  const scale = useMemo(() => {
    const up = scaleMidis(tonic, 'major', 60);
    return [...up, up[0] + 12];
  }, [tonic]);
  const [cur, setCur] = useState(-1);
  const ii = noteName(transpose(tonic, iv('2')), false) + 'm7';
  const v = noteName(transpose(tonic, iv('5')), false) + '7';
  const I = noteName(tonic, false) + 'maj7';
  const chart = useMemo(() => parseChart(`${ii} | ${v} | ${I} | ${I}`, 4), [ii, v, I]);

  const playScale = () => {
    const seq = [...scale, ...scale.slice(0, -1).reverse()];
    void playTimeline(
      seq.map((n, i) => ({ notes: [n], at: i * 0.5, dur: 0.55 })),
      96,
      (i) => setCur(i >= 0 ? seq[i] : -1),
    );
  };

  const marks: Record<number, KeyMark> = {};
  scale.forEach((m) => (marks[m] = { mark: m === cur ? 'gold' : 'rh', label: midiLabel(m, flats).replace(/-?\d+$/, '') }));

  return (
    <div className="page">
      <Link to="/" className="back">
        <IconBack size={16} /> Vandaag
      </Link>
      <div className="eyebrow" style={{ marginTop: 8 }}>
        Opwarmen · 2 minuten
      </div>
      <h1 style={{ margin: '6px 0 4px' }}>Toonsoort van de dag: {prettyChord(key)}</h1>
      <div className="chips" style={{ margin: '10px 0 14px' }}>
        {KEYS.map((kk, i) => (
          <button key={kk} className={'chip' + (i === k ? ' on' : '')} onClick={() => setK(i)}>
            {prettyChord(kk)}
          </button>
        ))}
      </div>

      <section className="card">
        <h3>1. De toonladder</h3>
        <p className="small muted">Speel {prettyChord(key)}-majeur twee keer op en neer met je rechterhand, rustig en gelijkmatig.</p>
        <Keyboard from={scale[0] - 2} to={scale[scale.length - 1] + 2} marks={marks} labels="given" height={130} preferFlats={flats} />
        <button className="btn small soft" style={{ marginTop: 10 }} onClick={playScale}>
          <IconPlay size={16} /> Luister
        </button>
      </section>

      <section className="card">
        <h3>2. De ii – V – I</h3>
        <p className="small muted">
          Speel {prettyChord(ii)} → {prettyChord(v)} → {prettyChord(I)} met shells. Let op de gidstonen die maar een halve toon bewegen.
        </p>
        <ChartPlayer chords={chart.chords} beatsPerBar={4} bars={chart.bars} bpm={72} style="shell" preferFlats={flats} />
      </section>

      <div className="sticky-actions">
        <button className={'btn block ' + (done ? 'soft' : 'rubric')} onClick={() => markTask('warmup')} disabled={done}>
          {done ? 'Opwarmen gedaan ✓' : 'Klaar met opwarmen'}
        </button>
      </div>
    </div>
  );
}

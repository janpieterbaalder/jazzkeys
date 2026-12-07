import { useState } from 'react';
import { iv, keyFromName, noteName, transpose } from '../theory/notes';
import { parseChord } from '../theory/chords';
import { voiceProgression } from '../theory/voicing';
import { playTimeline, prettyChord } from '../lib/music';
import { ChordChip } from './Rich';

const MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
const MINORS = ['Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'Ebm', 'Bbm', 'Fm', 'Cm', 'Gm', 'Dm'];
const SIGS = ['geen voortekens', '1 ♯', '2 ♯', '3 ♯', '4 ♯', '5 ♯', '6 ♯ (of 6 ♭)', '5 ♭', '4 ♭', '3 ♭', '2 ♭', '1 ♭'];

function twoFiveOne(major: string): string[] {
  const t = keyFromName(major).tonic;
  const ii = noteName(transpose(t, iv('2')), false) + 'm7';
  const v = noteName(transpose(t, iv('5')), false) + '7';
  return [ii, v, noteName(t, false) + 'maj7'];
}

export function CircleOfFifths() {
  const [sel, setSel] = useState(0);
  const size = 300;
  const c = size / 2;
  const rOut = 128;
  const rIn = 84;

  const play = (i: number) => {
    setSel(i);
    const syms = twoFiveOne(MAJORS[i]);
    const chords = syms.map((s) => parseChord(s)!);
    const vs = voiceProgression(chords, 'twoHand');
    void playTimeline(
      vs.map((v, k) => ({ notes: [...v.lh, ...v.rh], at: k * 2, dur: k === 2 ? 4 : 2, vel: 0.6 })),
      84,
    );
  };

  return (
    <div className="circle5">
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 340, display: 'block', margin: '0 auto' }}>
        <circle cx={c} cy={c} r={rOut + 22} fill="var(--card)" stroke="var(--line)" />
        <circle cx={c} cy={c} r={rIn + 20} fill="none" stroke="var(--line)" strokeDasharray="2 4" />
        <circle cx={c} cy={c} r={rIn - 22} fill="var(--paper)" stroke="var(--line)" />
        {MAJORS.map((k, i) => {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const x = c + Math.cos(a) * rOut;
          const y = c + Math.sin(a) * rOut;
          const xi = c + Math.cos(a) * rIn;
          const yi = c + Math.sin(a) * rIn;
          const on = i === sel;
          return (
            <g key={k} onClick={() => play(i)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={19} fill={on ? 'var(--rubric)' : 'transparent'} />
              <text x={x} y={y + 6} textAnchor="middle" fontFamily="var(--font-display)" fontSize={20} fontWeight={600} fill={on ? '#fff' : 'var(--ink)'}>
                {prettyChord(k)}
              </text>
              <text x={xi} y={yi + 4} textAnchor="middle" fontFamily="var(--font-ui)" fontSize={11} fill={on ? 'var(--rubric)' : 'var(--ink-3)'}>
                {prettyChord(MINORS[i])}
              </text>
            </g>
          );
        })}
        <text x={c} y={c - 4} textAnchor="middle" fontFamily="var(--font-display)" fontStyle="italic" fontSize={15} fill="var(--ink-3)">
          kwinten
        </text>
        <text x={c} y={c + 14} textAnchor="middle" fontFamily="var(--font-ui)" fontSize={9} fill="var(--ink-4)">
          ↻ ♯ · ↺ ♭
        </text>
      </svg>
      <div className="circle-info">
        <div className="row between">
          <strong className="ui">
            {prettyChord(MAJORS[sel])}-majeur · {prettyChord(MINORS[sel])}
          </strong>
          <span className="badge">{SIGS[sel]}</span>
        </div>
        <div className="row wrap" style={{ marginTop: 8, gap: 8 }}>
          <span className="tiny muted ui">ii – V – I:</span>
          {twoFiveOne(MAJORS[sel]).map((s) => (
            <ChordChip key={s} sym={s} />
          ))}
          <button className="btn small soft" onClick={() => play(sel)}>
            ▶ Speel
          </button>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHORD_TYPES, COMMON_TYPES_FOR_EXPLORER, chordSymbol, chordTones, parseChord } from '../theory/chords';
import { ivText, noteName, midiLabel } from '../theory/notes';
import { VOICING_STYLES } from '../theory/voicing';
import { SCALES, scaleMidis } from '../theory/scales';
import { ChordView, HandLegend } from '../components/ChordView';
import { Keyboard, type KeyMark } from '../components/Keyboard';
import { CircleOfFifths } from '../components/CircleOfFifths';
import { playTimeline, playVoicing, voicingOfChord } from '../lib/music';
import type { ShowStyle } from '../content/types';
import { IconBack, IconPlay } from '../components/Icons';

const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function Chords() {
  const [root, setRoot] = useState('C');
  const [type, setType] = useState('maj7');
  const [style, setStyle] = useState<ShowStyle>('root');
  const [scale, setScale] = useState('dorian');
  const [scaleRoot, setScaleRoot] = useState('D');
  const [cur, setCur] = useState(-1);

  const sym = root + (type === 'maj' ? '' : type);
  const chord = useMemo(() => parseChord(root + (type === 'maj' ? '' : type === 'mMaj7' ? 'm(maj7)' : type)) ?? parseChord(root)!, [root, type]);
  const t = CHORD_TYPES[chord.type];
  const voicing = useMemo(() => voicingOfChord(chord, style), [chord, style]);
  const tones = chordTones(chord);
  const flats = root.includes('b') || root === 'F';

  const scaleNotes = useMemo(() => {
    const r = parseChord(scaleRoot)!.root;
    const up = scaleMidis(r, scale, 60);
    return [...up, up[0] + 12];
  }, [scaleRoot, scale]);

  const playScale = () => {
    const seq = [...scaleNotes, ...scaleNotes.slice(0, -1).reverse()];
    void playTimeline(
      seq.map((n, i) => ({ notes: [n], at: i * 0.5, dur: 0.55 })),
      104,
      (i) => setCur(i >= 0 ? seq[i] : -1),
    );
  };
  const sFlats = scaleRoot.includes('b') || scaleRoot === 'F';
  const smarks: Record<number, KeyMark> = {};
  scaleNotes.forEach((m) => (smarks[m] = { mark: m === cur ? 'gold' : 'rh', label: midiLabel(m, sFlats).replace(/-?\d+$/, '') }));

  return (
    <div className="page">
      <Link to="/oefenen" className="back">
        <IconBack size={16} /> Oefenen
      </Link>
      <div className="eyebrow" style={{ marginTop: 8 }}>
        Naslag
      </div>
      <h1 style={{ margin: '6px 0 12px' }}>Akkoorden & toonladders</h1>

      <section className="card">
        <div className="chips">
          {ROOTS.map((r) => (
            <button key={r} className={'chip' + (r === root ? ' on' : '')} onClick={() => setRoot(r)}>
              {r.replace('b', '♭').replace('#', '♯')}
            </button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          {COMMON_TYPES_FOR_EXPLORER.map((tp) => (
            <button key={tp} className={'chip rubric' + (tp === type ? ' on' : '')} onClick={() => setType(tp)}>
              {tp === 'maj' ? 'majeur' : CHORD_TYPES[tp]?.suffix || tp}
            </button>
          ))}
        </div>

        <div className="explorer-head">
          <div>
            <div className="explorer-sym">{chordSymbol(chord)}</div>
            <div className="small muted">
              {t?.name} · <span className="italic">{t?.mood}</span>
            </div>
          </div>
          <button className="icon-btn big primary" onClick={() => void playVoicing(voicing)} aria-label="Speel akkoord">
            <IconPlay />
          </button>
        </div>
        <div className="tone-row ui">
          {tones.map((tn) => (
            <span key={tn.code} className="tone">
              <strong>{noteName(tn.note)}</strong>
              <span>{ivText(tn.code)}</span>
            </span>
          ))}
        </div>
        <div className="chips" style={{ margin: '10px 0' }}>
          <button className={'chip' + (style === 'root' ? ' on' : '')} onClick={() => setStyle('root')}>
            Grondligging
          </button>
          {VOICING_STYLES.map((s) => (
            <button key={s.id} className={'chip' + (style === s.id ? ' on' : '')} onClick={() => setStyle(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
        <ChordView voicing={voicing} staff preferFlats={flats} />
        <div className="row between" style={{ marginTop: 8 }}>
          {voicing.lh.length ? <HandLegend /> : <span />}
          <button className="btn small soft" onClick={() => void playVoicing(voicing, { arpeggio: true })}>
            Gebroken
          </button>
        </div>
        <p className="tiny muted ui" style={{ marginTop: 8 }}>
          {style === 'root' ? 'Alle akkoordtonen netjes op elkaar gestapeld.' : VOICING_STYLES.find((s) => s.id === style)?.desc} Symbool in je bundel: <code>{sym}</code>
        </p>
      </section>

      <section className="card">
        <h2>Toonladders</h2>
        <div className="chips" style={{ marginTop: 10 }}>
          {ROOTS.map((r) => (
            <button key={r} className={'chip' + (r === scaleRoot ? ' on' : '')} onClick={() => setScaleRoot(r)}>
              {r.replace('b', '♭').replace('#', '♯')}
            </button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          {Object.values(SCALES).map((s) => (
            <button key={s.id} className={'chip rubric' + (s.id === scale ? ' on' : '')} onClick={() => setScale(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
        <p className="small" style={{ margin: '10px 0' }}>
          <strong>{SCALES[scale].name}</strong>: <span className="muted">{SCALES[scale].use}</span>
        </p>
        <Keyboard from={scaleNotes[0] - 2} to={scaleNotes[scaleNotes.length - 1] + 2} marks={smarks} labels="given" height={130} preferFlats={sFlats} />
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn small rubric" onClick={playScale}>
            <IconPlay size={16} /> Op en neer
          </button>
          <span className="tiny muted ui">{SCALES[scale].codes.map(ivText).join(' · ')}</span>
        </div>
      </section>

      <section className="card">
        <h2>Kwintencirkel</h2>
        <p className="small muted">Tik een toonsoort: je hoort de ii – V – I.</p>
        <CircleOfFifths />
      </section>
    </div>
  );
}

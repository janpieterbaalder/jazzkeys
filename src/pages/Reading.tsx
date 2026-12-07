import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Staff } from '../components/Staff';
import { Keyboard, type KeyMark } from '../components/Keyboard';
import { useProgress } from '../store/progress';
import { midiFromName, midiLabel, mod, isBlack, parsePitch, LETTERS, accText } from '../theory/notes';
import { parseChord, chordSymbol } from '../theory/chords';
import { rootPosition } from '../theory/voicing';
import { playNotes } from '../audio/engine';
import { IconBack } from '../components/Icons';

type Clef = 'treble' | 'bass' | 'grand';
interface Item {
  clef: Clef;
  pitch?: string;
  chord?: string;
}
interface Level {
  name: string;
  desc: string;
  items: Item[];
}

const whites = (from: string, to: string) => {
  const out: string[] = [];
  for (let m = midiFromName(from); m <= midiFromName(to); m++) if (!isBlack(m)) out.push(midiLabel(m));
  return out;
};
const T = (ps: string[]): Item[] => ps.map((p) => ({ clef: 'treble' as const, pitch: p }));
const B = (ps: string[]): Item[] => ps.map((p) => ({ clef: 'bass' as const, pitch: p }));

const LEVELS: Level[] = [
  { name: 'Ankers in de vioolsleutel', desc: 'C4, G4 en C5: de drie bakens.', items: T(['C4', 'G4', 'C5']) },
  { name: 'Rond de ankers', desc: 'Eén stapje naast elk anker.', items: T(['C4', 'D4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5']) },
  { name: 'Vioolsleutel compleet', desc: 'Alle witte noten van C4 tot G5.', items: T(whites('C4', 'G5')) },
  { name: 'Ankers in de bassleutel', desc: 'C3, F3 en C4.', items: B(['C3', 'F3', 'C4']) },
  { name: 'Bassleutel compleet', desc: 'Alle witte noten van F2 tot C4.', items: B(whites('F2', 'C4')) },
  { name: 'Hulplijnen', desc: 'Boven en onder de balk.', items: [...T(['A3', 'B3', 'C4', 'A5', 'B5', 'C6']), ...B(['C2', 'D2', 'E2', 'C4', 'D4', 'E4'])] },
  { name: 'Beide sleutels', desc: 'Afwisselend viool- en bassleutel.', items: [...T(whites('C4', 'A5')), ...B(whites('F2', 'B3'))] },
  {
    name: 'Voortekens',
    desc: 'Kruizen en mollen in beide sleutels.',
    items: [...T(['F#4', 'Bb4', 'Eb4', 'C#5', 'G#4', 'Ab4', 'Eb5', 'Db5']), ...B(['Bb2', 'F#3', 'Eb3', 'C#3', 'Ab2', 'G#2'])],
  },
  {
    name: 'Akkoorden lezen',
    desc: 'Herken drieklanken en septiemakkoorden.',
    items: ['C', 'F', 'G', 'D', 'Am', 'Dm', 'Em', 'Bb', 'Cmaj7', 'Fmaj7', 'Gmaj7', 'Dm7', 'Em7', 'Am7', 'G7', 'D7', 'C7', 'Bm7b5'].map((c) => ({ clef: 'treble' as const, chord: c })),
  },
];

const SESSION = 20;
const keyOf = (it: Item) => (it.chord ? 'chord:' + it.chord : it.clef + ':' + it.pitch);

function chordNotes(sym: string) {
  const c = parseChord(sym)!;
  return rootPosition(c, 71).notes;
}

export function Reading() {
  const reading = useProgress((s) => s.reading);
  const inputMode = useProgress((s) => s.settings.readingInput);
  const setSetting = useProgress((s) => s.setSetting);
  const setLevel = useProgress((s) => s.setReadingLevel);
  const recordNote = useProgress((s) => s.recordNote);
  const finishReading = useProgress((s) => s.finishReading);
  const markTask = useProgress((s) => s.markTask);
  const earn = useProgress((s) => s.earn);
  const levelIdx = Math.min(LEVELS.length, Math.max(1, reading.level)) - 1;
  const level = LEVELS[levelIdx];

  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro');
  const [n, setN] = useState(0);
  const [item, setItem] = useState<Item>(level.items[0]);
  const [feedback, setFeedback] = useState<{ ok: boolean; pressed?: number } | null>(null);
  const [acc, setAcc] = useState(0);
  const [results, setResults] = useState<{ key: string; ok: boolean; ms: number }[]>([]);
  const t0 = useRef(performance.now());
  const barRef = useRef<HTMLDivElement>(null);

  const pick = (prev?: Item): Item => {
    const stats = useProgress.getState().reading.stats;
    const pool = level.items.filter((it) => !prev || keyOf(it) !== keyOf(prev));
    const weights = pool.map((it) => {
      const st = stats[keyOf(it)];
      if (!st || st.seen === 0) return 2;
      const err = 1 - st.correct / st.seen;
      const slow = Math.min(2, st.totalMs / st.seen / 2500);
      return 0.6 + err * 4 + slow;
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  };

  const start = () => {
    setResults([]);
    setN(0);
    setFeedback(null);
    setItem(pick());
    setPhase('run');
    t0.current = performance.now();
  };

  // timerbalk
  useEffect(() => {
    if (phase !== 'run' || feedback) return;
    let raf = 0;
    const tick = () => {
      const f = Math.min(1, (performance.now() - t0.current) / 5000);
      if (barRef.current) barRef.current.style.width = `${(1 - f) * 100}%`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, feedback, item]);

  const midi = item.pitch ? midiFromName(item.pitch) : null;
  const allMidis = level.items.filter((i) => i.pitch).map((i) => midiFromName(i.pitch!));
  const lo = allMidis.length ? Math.min(...allMidis) : 60;
  const hi = allMidis.length ? Math.max(...allMidis) : 72;
  let whiteCount = 0;
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whiteCount++;
  const exact = whiteCount <= 17;
  const kbRange: [number, number] = exact ? [lo - 1, hi + 1] : [60, 72];

  const answer = (ok: boolean, pressed?: number) => {
    if (feedback) return;
    const ms = performance.now() - t0.current;
    recordNote(keyOf(item), ok, ms);
    setFeedback({ ok, pressed });
    if (item.pitch) void playNotes([midi!], { dur: 0.9 });
    if (item.chord) void playNotes(chordNotes(item.chord), { dur: 1.4, stagger: 0.02 });
    const res = [...results, { key: keyOf(item), ok, ms }];
    setResults(res);
    window.setTimeout(
      () => {
        if (res.length >= SESSION) {
          const correct = res.filter((r) => r.ok).length;
          const avg = res.reduce((s, r) => s + r.ms, 0) / res.length;
          finishReading({ level: levelIdx + 1, correct, total: res.length, avgMs: Math.round(avg) });
          markTask('reading');
          if (correct === res.length) earn('reading-perfect');
          if (useProgress.getState().reading.totalCorrect >= 500) earn('reading-500');
          setPhase('done');
        } else {
          setN(res.length);
          setFeedback(null);
          setAcc(0);
          setItem(pick(item));
          t0.current = performance.now();
        }
      },
      ok ? 650 : 1500,
    );
  };

  const pressKey = (m: number) => {
    if (!item.pitch || feedback) return;
    const ok = exact ? m === midi : mod(m, 12) === mod(midi!, 12);
    answer(ok, m);
  };

  const pressLetter = (letter: number) => {
    if (!item.pitch || feedback) return;
    const p = parsePitch(item.pitch)!;
    answer(p.letter === letter && p.acc === acc);
  };

  // akkoordopties
  const options = useMemo(() => {
    if (!item.chord) return [];
    const others = level.items.map((i) => i.chord!).filter((c) => c !== item.chord);
    const target = parseChord(item.chord)!;
    others.sort((a, b) => {
      const ca = parseChord(a)!;
      const cb = parseChord(b)!;
      const sa = (ca.root.letter === target.root.letter ? 2 : 0) + (ca.type === target.type ? 1 : 0) + Math.random();
      const sb = (cb.root.letter === target.root.letter ? 2 : 0) + (cb.type === target.type ? 1 : 0) + Math.random();
      return sb - sa;
    });
    const opts = [item.chord, ...others.slice(0, 3)];
    return opts.sort(() => Math.random() - 0.5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  if (phase === 'intro') {
    const sessions = reading.sessions.filter((s) => s.level === levelIdx + 1).slice(-5);
    return (
      <div className="page">
        <Link to="/oefenen" className="back">
          <IconBack size={16} /> Oefenen
        </Link>
        <div className="eyebrow" style={{ marginTop: 8 }}>
          Notenlezen
        </div>
        <h1 style={{ margin: '6px 0 4px' }}>Sneller lezen</h1>
        <p className="display-italic muted" style={{ fontSize: '1.15rem' }}>
          Twintig noten per ronde. De trainer onthoudt welke noten je lastig vindt en laat die vaker zien.
        </p>
        <div className="level-list">
          {LEVELS.map((l, i) => (
            <button key={i} className={'level-item' + (i === levelIdx ? ' on' : '')} onClick={() => setLevel(i + 1)}>
              <span className="level-no">{i + 1}</span>
              <span className="lesson-text">
                <strong>{l.name}</strong>
                <span className="small muted">{l.desc}</span>
              </span>
            </button>
          ))}
        </div>
        {levelIdx !== 8 && (
          <div className="row" style={{ margin: '14px 0' }}>
            <span className="ui small muted">Antwoorden met</span>
            <button className={'chip' + (inputMode === 'keys' ? ' on' : '')} onClick={() => setSetting('readingInput', 'keys')}>
              Pianotoetsen
            </button>
            <button className={'chip' + (inputMode === 'letters' ? ' on' : '')} onClick={() => setSetting('readingInput', 'letters')}>
              Letters
            </button>
          </div>
        )}
        {sessions.length > 0 && (
          <p className="small muted ui">
            Laatste rondes op dit niveau:{' '}
            {sessions.map((s) => `${s.correct}/${s.total} (${(s.avgMs / 1000).toFixed(1)}s)`).join(' · ')}
          </p>
        )}
        <div className="sticky-actions">
          <button className="btn rubric block" onClick={start}>
            Start ronde: {level.name}
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const correct = results.filter((r) => r.ok).length;
    const avg = results.reduce((s, r) => s + r.ms, 0) / results.length / 1000;
    const perKey: Record<string, { ok: number; n: number; ms: number }> = {};
    results.forEach((r) => {
      const p = (perKey[r.key] ??= { ok: 0, n: 0, ms: 0 });
      p.n++;
      p.ok += r.ok ? 1 : 0;
      p.ms += r.ms;
    });
    const hardest = Object.entries(perKey)
      .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n || b[1].ms / b[1].n - a[1].ms / a[1].n)
      .slice(0, 3);
    const great = correct / results.length >= 0.9 && avg < 3;
    return (
      <div className="page">
        <div className="lesson-done rise">
          <div className="fleuron">❦</div>
          <div className="eyebrow center">Ronde voltooid</div>
          <h1 className="center" style={{ margin: '8px 0' }}>
            {correct} / {results.length}
          </h1>
          <p className="center muted">
            Gemiddeld {avg.toFixed(1)} seconden per {levelIdx === 8 ? 'akkoord' : 'noot'} · {Math.round(60 / avg)} per minuut
          </p>
          <div className="card" style={{ marginTop: 16 }}>
            <div className="eyebrow">Om op te letten</div>
            <ul className="plain-list">
              {hardest.map(([k, v]) => (
                <li key={k}>
                  <strong>{k.startsWith('chord:') ? chordSymbol(parseChord(k.slice(6))!) : k.split(':')[1]}</strong>{' '}
                  <span className="muted small">
                    {k.startsWith('bass') ? 'bassleutel' : k.startsWith('treble') ? 'vioolsleutel' : ''} · {v.ok}/{v.n} goed · {(v.ms / v.n / 1000).toFixed(1)}s
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {great && levelIdx < LEVELS.length - 1 && (
            <div className="feedback ok" style={{ marginTop: 14 }}>
              Uitstekend! Je bent klaar voor het volgende niveau: <strong>{LEVELS[levelIdx + 1].name}</strong>.
              <div style={{ marginTop: 8 }}>
                <button
                  className="btn small"
                  onClick={() => {
                    setLevel(levelIdx + 2);
                    setPhase('intro');
                  }}
                >
                  Naar niveau {levelIdx + 2}
                </button>
              </div>
            </div>
          )}
          <div className="stack" style={{ marginTop: 18 }}>
            <button className="btn rubric block" onClick={start}>
              Nog een ronde
            </button>
            <button className="btn ghost block" onClick={() => setPhase('intro')}>
              Ander niveau
            </button>
            <Link className="btn soft block" to="/">
              Terug naar vandaag
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ---- ronde ----
  const marks: Record<number, KeyMark> = {};
  if (feedback && midi !== null) {
    const show = exact ? midi : 60 + mod(midi, 12);
    if (feedback.pressed !== undefined && !feedback.ok) marks[feedback.pressed] = { mark: 'bad', label: midiLabel(feedback.pressed).replace(/-?\d+$/, '') };
    marks[show] = { mark: 'ok', label: midiLabel(midi).replace(/-?\d+$/, '') };
  }
  const p = item.pitch ? parsePitch(item.pitch)! : null;
  const needsAcc = levelIdx === 7;

  return (
    <div className="page reading-page">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => setPhase('intro')} aria-label="Stoppen">
          <IconBack size={18} />
        </button>
        <div className="progress" style={{ flex: 1 }}>
          <div style={{ width: `${(n / SESSION) * 100}%` }} />
        </div>
        <span className="ui tiny muted">
          {n + 1}/{SESSION}
        </span>
      </div>
      <div className="timer-bar">
        <div ref={barRef} />
      </div>
      <div className={'reading-staff' + (feedback ? (feedback.ok ? ' ok' : ' bad shake') : '')}>
        {item.chord ? (
          <Staff items={[{ notes: chordNotes(item.chord) }]} clef="treble" width={200} />
        ) : (
          <Staff items={[{ notes: [item.pitch!] }]} clef={item.clef} width={200} />
        )}
      </div>
      <div className="reading-answer center ui">
        {feedback ? (
          feedback.ok ? (
            <span className="rubric-ok">Goed!</span>
          ) : (
            <span>
              Dat was <strong>{item.chord ? chordSymbol(parseChord(item.chord)!) : midiLabel(midi!)}</strong>
            </span>
          )
        ) : (
          <span className="muted">{item.chord ? 'Welk akkoord is dit?' : exact || inputMode === 'letters' ? 'Welke noot is dit?' : 'Welke noot is dit? (octaaf maakt niet uit)'}</span>
        )}
      </div>

      {item.chord ? (
        <div className="options">
          {options.map((o) => (
            <button
              key={o}
              className={'option' + (feedback && o === item.chord ? ' ok' : '')}
              onClick={() => answer(o === item.chord)}
            >
              {chordSymbol(parseChord(o)!)}
            </button>
          ))}
        </div>
      ) : inputMode === 'keys' ? (
        <Keyboard from={kbRange[0]} to={kbRange[1]} marks={marks} labels="given" onPress={pressKey} sound={false} height={150} showCs />
      ) : (
        <div>
          {needsAcc && (
            <div className="row" style={{ justifyContent: 'center', marginBottom: 10 }}>
              {[-1, 0, 1].map((a) => (
                <button key={a} className={'chip' + (acc === a ? ' on' : '')} onClick={() => setAcc(a)}>
                  {a === -1 ? '♭ mol' : a === 1 ? '♯ kruis' : '♮ geen'}
                </button>
              ))}
            </div>
          )}
          <div className="letter-pad">
            {LETTERS.map((L, li) => (
              <button
                key={L}
                className={'letter-btn' + (feedback && p && p.letter === li ? ' ok' : '')}
                onClick={() => pressLetter(li)}
              >
                {L}
                {needsAcc && acc !== 0 ? accText(acc) : ''}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

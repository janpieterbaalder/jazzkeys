import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ListenItem, Step } from '../../content/types';
import { Rich } from '../../components/Rich';
import { ChordView, HandLegend } from '../../components/ChordView';
import { Keyboard, rangeFor, type KeyMark } from '../../components/Keyboard';
import { Staff } from '../../components/Staff';
import { ChartPlayer } from '../../components/ChartPlayer';
import { JazzifyView } from '../../components/JazzifyView';
import { CircleOfFifths } from '../../components/CircleOfFifths';
import { EMPTY_VOICING, melodySteps, playTimeline, playVoicing, voicingOf } from '../../lib/music';
import { parseChord, chordPcs } from '../../theory/chords';
import { getSong, parseChart, parseMelody } from '../../theory/songs';
import { jazzify } from '../../theory/jazzify';
import { midiFromName, midiLabel, mod, parseSpelled, keyFifths } from '../../theory/notes';
import { scaleMidis, SCALES } from '../../theory/scales';
import { voiceChord, type Voicing } from '../../theory/voicing';
import { playNotes } from '../../audio/engine';
import { IconPlay } from '../../components/Icons';

export interface StepProps<S extends Step = Step> {
  step: S;
  /** meld dat de stap klaar is (bij vragen: met 'goed bij eerste poging') */
  onDone: (firstTry?: boolean) => void;
}

/* ------------------------------------------------------------------ */

export function TextStep({ step }: StepProps<Extract<Step, { kind: 'text' }>>) {
  const show = step.show;
  const v = useMemo<Voicing>(() => {
    if (!show) return EMPTY_VOICING;
    if (show.chord) return voicingOf(show.chord, show.style ?? 'root');
    if (show.notes) {
      const labels: Record<number, string> = {};
      return { lh: show.mark === 'lh' ? show.notes : [], rh: show.mark === 'lh' ? [] : show.notes, labels };
    }
    return EMPTY_VOICING;
  }, [show]);
  return (
    <div className="step rise">
      {step.title && <h2 className="step-title">{step.title}</h2>}
      <Rich text={step.body} />
      {show && (
        <div style={{ marginTop: 8 }}>
          {show.chord && <div className="show-chord-name">{show.chord}</div>}
          <ChordView voicing={v} labels={show.labels === 'none' ? 'none' : show.labels === 'names' ? 'names' : 'interval'} range={show.range} />
          <div className="row between" style={{ marginTop: 8 }}>
            {v.lh.length > 0 ? <HandLegend /> : <span />}
            <button className="btn small soft" onClick={() => void playVoicing(v, { arpeggio: !show.chord })}>
              <IconPlay size={16} /> Luister
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function listenVoicings(it: ListenItem): Voicing[] {
  if (it.chords) {
    let prev: Voicing | undefined;
    return it.chords.map((s) => {
      const v = voicingOf(s, it.style ?? 'seventh', prev);
      prev = v;
      return v;
    });
  }
  if (it.chord) return [voicingOf(it.chord, it.style ?? 'seventh')];
  if (it.sequence) return it.sequence.map((ns) => ({ lh: ns.filter((n) => n < 48), rh: ns.filter((n) => n >= 48), labels: {} }));
  if (it.notes) return [{ lh: it.notes.filter((n) => n < 48), rh: it.notes.filter((n) => n >= 48), labels: {} }];
  return [];
}

export function ListenStep({ step, onDone }: StepProps<Extract<Step, { kind: 'listen' }>>) {
  const [active, setActive] = useState<number | null>(null);
  const [frame, setFrame] = useState<Voicing>(EMPTY_VOICING);
  const [heard, setHeard] = useState<Set<number>>(new Set());
  const stopRef = useRef<(() => void) | null>(null);

  const allNotes = useMemo(
    () =>
      step.items.flatMap((it) => {
        if (it.melody) return parseMelody(it.melody).flatMap((n) => (n.midi === null ? [] : [n.midi]));
        return listenVoicings(it).flatMap((v) => [...v.lh, ...v.rh]);
      }),
    [step.items],
  );
  const range = rangeFor(allNotes, 24, 2);

  useEffect(() => () => stopRef.current?.(), []);
  useEffect(() => {
    if (heard.size >= Math.min(2, step.items.length)) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard]);

  const play = async (i: number) => {
    stopRef.current?.();
    const it = step.items[i];
    setActive(i);
    setHeard((h) => new Set(h).add(i));
    if (it.melody) {
      const steps = melodySteps(it.melody, !!it.swing);
      stopRef.current = await playTimeline(steps, it.bpm ?? 100, (k) => {
        if (k >= 0) setFrame({ lh: [], rh: steps[k].notes, labels: {} });
      });
      return;
    }
    const vs = listenVoicings(it);
    if (vs.length === 1) {
      setFrame(vs[0]);
      if (it.arpeggio) {
        const ns = [...vs[0].lh, ...vs[0].rh].sort((a, b) => a - b);
        stopRef.current = await playTimeline(
          ns.map((n, k) => ({ notes: [n], at: k * 0.5, dur: ns.length * 0.5 - k * 0.5 + 1, vel: 0.62 })),
          it.bpm ?? 92,
        );
      } else void playVoicing(vs[0]);
      return;
    }
    stopRef.current = await playTimeline(
      vs.map((v, k) => ({ notes: [...v.lh, ...v.rh], at: k * 2, dur: k === vs.length - 1 ? 4 : 2, vel: 0.6 })),
      it.bpm ?? 76,
      (k) => k >= 0 && setFrame(vs[k]),
    );
  };

  const showNames = frame.lh.length + frame.rh.length > 0 && Object.keys(frame.labels).length === 0;
  return (
    <div className="step rise">
      {step.title && <h2 className="step-title">{step.title}</h2>}
      {step.body && <Rich text={step.body} />}
      <div className="listen-grid">
        {step.items.map((it, i) => (
          <button key={i} className={'listen-btn' + (active === i ? ' on' : '')} onClick={() => void play(i)}>
            <span className="listen-label">{it.label}</span>
            {it.caption && <span className="listen-cap">{it.caption}</span>}
            <span className="listen-icon">
              <IconPlay size={14} />
            </span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 14 }}>
        <ChordView voicing={frame} labels={showNames ? 'names' : 'interval'} range={range} />
        {frame.lh.length > 0 && (
          <div style={{ marginTop: 6 }}>
            <HandLegend />
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function sameSet(a: number[], b: number[]) {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size !== B.size) return false;
  for (const x of A) if (!B.has(x)) return false;
  return true;
}

export function TapStep({ step, onDone }: StepProps<Extract<Step, { kind: 'tap' }>>) {
  const [sel, setSel] = useState<number[]>([]);
  const [state, setState] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [tries, setTries] = useState(0);
  const [shake, setShake] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const range = step.range ?? [55, 79];
  const ans = step.answer;

  const targetPcs = useMemo(() => {
    if (ans.chord) {
      const c = parseChord(ans.chord);
      return c ? chordPcs(c) : [];
    }
    if (ans.pcs) return ans.pcs;
    return [];
  }, [ans]);

  const answerNotes = useMemo(() => {
    if (ans.notes) return ans.notes;
    // laag mogelijke ligging binnen het bereik
    const out: number[] = [];
    for (const pc of targetPcs) {
      for (let m = range[0]; m <= range[1]; m++)
        if (mod(m, 12) === pc) {
          out.push(m);
          break;
        }
    }
    return out;
  }, [ans, targetPcs, range]);

  const check = () => {
    const ok = ans.notes ? sameSet(sel, ans.notes) : sameSet(sel.map((m) => mod(m, 12)), targetPcs);
    if (ok) {
      setState('ok');
      void playNotes(sel, { dur: 2, stagger: 0.02 });
      onDone(tries === 0);
    } else {
      setState('bad');
      setTries((t) => t + 1);
      setShake((s) => s + 1);
    }
  };

  const press = (m: number) => {
    if (state === 'ok') return;
    setState('idle');
    setSel((s) => (s.includes(m) ? s.filter((x) => x !== m) : [...s, m]));
  };

  const marks: Record<number, KeyMark> = {};
  const wanted = (m: number) => (ans.notes ? ans.notes.includes(m) : targetPcs.includes(mod(m, 12)));
  if (showAnswer) answerNotes.forEach((m) => (marks[m] = { mark: 'hint', label: midiLabel(m).replace(/-?\d+$/, '') }));
  sel.forEach((m) => (marks[m] = { mark: state === 'ok' ? 'ok' : state === 'bad' && !wanted(m) ? 'bad' : 'sel', label: midiLabel(m).replace(/-?\d+$/, '') }));

  return (
    <div className="step rise">
      <h2 className="step-title">{step.prompt}</h2>
      <p className="tiny muted ui">Tik de toetsen aan (nog eens tikken = loslaten) en controleer.</p>
      <div className={shake ? 'shake' : ''} key={shake}>
        <Keyboard from={range[0]} to={range[1]} marks={marks} labels="given" onPress={press} height={150} />
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn ghost small" onClick={() => { setSel([]); setState('idle'); }} disabled={state === 'ok' || !sel.length}>
          Wissen
        </button>
        <div className="spacer" />
        {state !== 'ok' && (
          <button className="btn rubric" onClick={check} disabled={!sel.length}>
            Controleer
          </button>
        )}
      </div>
      {state === 'ok' && <div className="feedback ok pop" style={{ marginTop: 12 }}>Goed zo! {step.explain ?? ''}</div>}
      {state === 'bad' && (
        <div className="feedback bad" style={{ marginTop: 12 }}>
          Nog niet helemaal. {tries >= 1 && step.hint ? <><br /><strong>Tip:</strong> {step.hint}</> : null}
          {tries >= 2 && !showAnswer && (
            <div style={{ marginTop: 8 }}>
              <button className="btn small ghost" onClick={() => setShowAnswer(true)}>
                Laat het antwoord zien
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function ChoiceStep({ step, onDone }: StepProps<Extract<Step, { kind: 'choice' }>>) {
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const done = picked === step.correct;
  const pick = (i: number) => {
    if (done) return;
    setPicked(i);
    if (i === step.correct) onDone(wrong.length === 0);
    else setWrong((w) => [...w, i]);
  };
  const st = step.staff;
  return (
    <div className="step rise">
      <h2 className="step-title">{step.prompt}</h2>
      {st && (
        <div style={{ margin: '10px 0' }}>
          <Staff items={[{ notes: st.notes }]} clef={st.clef} width={st.notes.length > 1 && !st.chord ? 260 : 200} />
          <div className="center" style={{ marginTop: 6 }}>
            <button className="btn small soft" onClick={() => void playNotes(st.notes.map(midiFromName), { dur: 1.8, stagger: st.chord ? 0.02 : 0.45 })}>
              <IconPlay size={16} /> Luister
            </button>
          </div>
        </div>
      )}
      <div className="options">
        {step.options.map((o, i) => (
          <button
            key={i}
            className={'option' + (done && i === step.correct ? ' ok' : '') + (wrong.includes(i) ? ' bad' : '')}
            onClick={() => pick(i)}
            disabled={wrong.includes(i)}
          >
            {o}
          </button>
        ))}
      </div>
      {done && <div className="feedback ok pop" style={{ marginTop: 12 }}>{step.explain}</div>}
      {picked !== null && !done && <div className="feedback bad" style={{ marginTop: 12 }}>Probeer het nog eens.</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function PlayStep({ step, onDone }: StepProps<Extract<Step, { kind: 'play' }>>) {
  const data = useMemo(() => {
    if (step.songId) {
      const song = getSong(step.songId)!;
      const chords = step.level !== undefined ? jazzify(song, step.level) : song.chords;
      return { chords, bars: song.bars, bpb: song.beatsPerBar, melody: song.melodyNotes, pickup: song.pickupBeats ?? 0, feel: song.feel, flats: keyFifths(song.keyObj) < 0 };
    }
    const bpb = step.beatsPerBar ?? 4;
    const p = parseChart(step.chart ?? '', bpb);
    return { chords: p.chords, bars: p.bars, bpb, melody: [], pickup: 0, feel: 'ballad' as const, flats: false };
  }, [step]);
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="step rise">
      <h2 className="step-title">{step.title}</h2>
      {step.body && <Rich text={step.body} />}
      <p className="tiny muted ui">Speel mee op je piano. Met ◀ ▶ ga je in je eigen tempo akkoord voor akkoord.</p>
      <ChartPlayer
        chords={data.chords}
        beatsPerBar={data.bpb}
        bars={data.bars}
        bpm={step.bpm}
        style={step.style}
        feel={data.feel}
        melody={data.melody}
        pickup={data.pickup}
        melodyDefault={false}
        preferFlats={data.flats}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function MelodyStep({ step, onDone }: StepProps<Extract<Step, { kind: 'melody' }>>) {
  const notes = useMemo(() => parseMelody(step.melody).filter((n) => n.midi !== null), [step.melody]);
  const steps = useMemo(() => melodySteps(step.melody, false), [step.melody]);
  const [cur, setCur] = useState(-1);
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);
  const chordLine = step.chords ? parseChart(step.chords, step.beatsPerBar ?? 4).chords : [];
  const range = rangeFor(notes.map((n) => n.midi!), 20, 3);

  const play = async () => {
    stopRef.current?.();
    let prev: Voicing | undefined;
    const accomp = chordLine.map((c) => {
      const v = voiceChord(c.chord, step.hand === 'L' ? 'rootless' : 'shell', prev);
      prev = v;
      const ns = step.hand === 'L' ? v.lh.map((m) => m + 12) : v.lh;
      return { notes: ns, at: c.start, dur: c.beats, vel: 0.34 };
    });
    stopRef.current = await playTimeline([...steps, ...accomp], step.bpm, (k) => {
      if (k === -1) {
        setCur(-1);
        onDone();
      } else if (k < steps.length) setCur(k);
    });
  };

  const marks: Record<number, KeyMark> = {};
  if (cur >= 0 && steps[cur]) steps[cur].notes.forEach((m) => (marks[m] = { mark: step.hand === 'L' ? 'lh' : 'rh', label: midiLabel(m).replace(/-?\d+$/, '') }));

  return (
    <div className="step rise">
      <h2 className="step-title">{step.title}</h2>
      {step.body && <Rich text={step.body} />}
      {chordLine.length > 0 && (
        <div className="tiny ui muted" style={{ marginBottom: 8 }}>
          Akkoorden: {step.chords}
        </div>
      )}
      <div className="note-pills">
        {steps.map((s, i) => (
          <span key={i} className={'note-pill' + (i === cur ? ' on' : '')}>
            {midiLabel(s.notes[0])}
          </span>
        ))}
      </div>
      <Keyboard from={range[0]} to={range[1]} marks={marks} labels="given" height={130} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn rubric" onClick={() => void play()}>
          <IconPlay size={16} /> Speel voor
        </button>
        <span className="tiny muted ui">Tempo {step.bpm} · {step.hand === 'L' ? 'linkerhand' : 'rechterhand'}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function StaffStep({ step, onDone }: StepProps<Extract<Step, { kind: 'staff' }>>) {
  const target = useMemo(() => step.notes.map(midiFromName), [step.notes]);
  const [state, setState] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [last, setLast] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const range: [number, number] = [Math.min(...target) - 10, Math.max(...target) + 10];
  const press = (m: number) => {
    if (state === 'ok') return;
    setLast(m);
    if (target.includes(m)) {
      setState('ok');
      onDone(tries === 0);
    } else {
      setState('bad');
      setTries((t) => t + 1);
    }
  };
  const marks: Record<number, KeyMark> = {};
  if (last !== null) marks[last] = { mark: state === 'ok' ? 'ok' : 'bad', label: midiLabel(last) };
  if (state === 'bad' && tries >= 3) target.forEach((m) => (marks[m] = { mark: 'hint', label: '?' }));
  return (
    <div className="step rise">
      <h2 className="step-title">{step.prompt}</h2>
      <Staff items={[{ notes: step.notes }]} clef={step.clef} width={200} />
      <div style={{ marginTop: 12 }}>
        <Keyboard from={range[0]} to={range[1]} marks={marks} labels="given" onPress={press} height={140} showCs />
      </div>
      {state === 'ok' && <div className="feedback ok pop" style={{ marginTop: 12 }}>Precies! {step.explain}</div>}
      {state === 'bad' && <div className="feedback bad" style={{ marginTop: 12 }}>Dat is {last !== null ? midiLabel(last) : ''}. Kijk nog eens naar het anker.</div>}
    </div>
  );
}

export function StaffShowStep({ step, onDone }: StepProps<Extract<Step, { kind: 'staffshow' }>>) {
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const play = () =>
    void playTimeline(
      step.items.map((it, i) => ({ notes: it.notes.map(midiFromName), at: i * 1.5, dur: 1.4, vel: 0.65 })),
      80,
    );
  return (
    <div className="step rise">
      {step.title && <h2 className="step-title">{step.title}</h2>}
      {step.body && <Rich text={step.body} />}
      <Staff items={step.items.map((it) => ({ notes: it.notes, above: it.above, below: it.below }))} clef={step.clef} width={Math.max(260, step.items.length * 92)} />
      <div className="center" style={{ marginTop: 8 }}>
        <button className="btn small soft" onClick={play}>
          <IconPlay size={16} /> Luister
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function JazzifyStep({ step, onDone }: StepProps<Extract<Step, { kind: 'jazzify' }>>) {
  const song = getSong(step.songId)!;
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="step rise">
      <h2 className="step-title">{step.title ?? song.title}</h2>
      {step.body && <Rich text={step.body} />}
      <JazzifyView song={song} levels={step.levels} initialLevel={step.levels[0]} />
    </div>
  );
}

export function TrioStep({ step, onDone }: StepProps<Extract<Step, { kind: 'trio' }>>) {
  const song = getSong(step.songId)!;
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="step rise">
      <h2 className="step-title">{step.title}</h2>
      {step.body && <Rich text={step.body} />}
      <ChartPlayer
        chords={song.chords}
        beatsPerBar={song.beatsPerBar}
        bars={song.bars}
        bpm={step.bpm ?? song.tempo}
        style={'shell'}
        feel={song.feel}
        mode="trio"
        parts={{ bass: step.bass ?? true, drums: step.drums ?? true, piano: step.piano ?? false }}
        preferFlats={keyFifths(song.keyObj) < 0}
      />
    </div>
  );
}

export function ScaleStep({ step, onDone }: StepProps<Extract<Step, { kind: 'scale' }>>) {
  const root = parseSpelled(step.root)!.note;
  const up = scaleMidis(root, step.scale, 60);
  const notes = [...up, up[0] + 12];
  const [cur, setCur] = useState(-1);
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const play = () => {
    const seq = [...notes, ...notes.slice(0, -1).reverse()];
    void playTimeline(
      seq.map((n, i) => ({ notes: [n], at: i * 0.5, dur: 0.55, vel: 0.65 })),
      100,
      (k) => setCur(k >= 0 ? seq[k] : -1),
    );
  };
  const marks: Record<number, KeyMark> = {};
  notes.forEach((m) => (marks[m] = { mark: m === cur ? 'gold' : 'rh', label: midiLabel(m, step.root.includes('b') || step.root === 'F').replace(/-?\d+$/, '') }));
  return (
    <div className="step rise">
      {step.title && <h2 className="step-title">{step.title}</h2>}
      {step.body && <Rich text={step.body} />}
      <p className="small muted">{SCALES[step.scale]?.name}: {SCALES[step.scale]?.use}</p>
      <Keyboard from={notes[0] - 2} to={notes[notes.length - 1] + 2} marks={marks} labels="given" height={140} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn rubric" onClick={play}>
          <IconPlay size={16} /> Op en neer
        </button>
      </div>
    </div>
  );
}

export function CircleStep({ step, onDone }: StepProps<Extract<Step, { kind: 'circle' }>>) {
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="step rise">
      {step.title && <h2 className="step-title">{step.title}</h2>}
      {step.body && <Rich text={step.body} />}
      <CircleOfFifths />
    </div>
  );
}

export function LinkStep({ step, onDone }: StepProps<Extract<Step, { kind: 'link' }>>) {
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="step rise">
      <div className="card card-ornament link-card">
        <h2 className="step-title">{step.title}</h2>
        <Rich text={step.body} />
        <Link className="btn ghost" to={step.to}>
          {step.label} →
        </Link>
      </div>
    </div>
  );
}

export function StepView(props: StepProps) {
  const s = props.step;
  switch (s.kind) {
    case 'text':
      return <TextStep step={s} onDone={props.onDone} />;
    case 'listen':
      return <ListenStep step={s} onDone={props.onDone} />;
    case 'tap':
      return <TapStep step={s} onDone={props.onDone} />;
    case 'choice':
      return <ChoiceStep step={s} onDone={props.onDone} />;
    case 'play':
      return <PlayStep step={s} onDone={props.onDone} />;
    case 'melody':
      return <MelodyStep step={s} onDone={props.onDone} />;
    case 'staff':
      return <StaffStep step={s} onDone={props.onDone} />;
    case 'staffshow':
      return <StaffShowStep step={s} onDone={props.onDone} />;
    case 'jazzify':
      return <JazzifyStep step={s} onDone={props.onDone} />;
    case 'trio':
      return <TrioStep step={s} onDone={props.onDone} />;
    case 'scale':
      return <ScaleStep step={s} onDone={props.onDone} />;
    case 'circle':
      return <CircleStep step={s} onDone={props.onDone} />;
    case 'link':
      return <LinkStep step={s} onDone={props.onDone} />;
  }
}

export const GATED: Step['kind'][] = ['tap', 'choice', 'staff'];

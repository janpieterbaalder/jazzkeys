import { useEffect, useMemo, useRef, useState } from 'react';
import { BeatPlayer, type BeatEvent } from '../audio/player';
import { arrangeTrio, countInEvents, playTrioEvent } from '../audio/trio';
import { voiceProgression, VOICING_STYLES, type VoicingStyle } from '../theory/voicing';
import type { Feel, MelodyNote, TimedChord } from '../theory/songs';
import { chordSymbol } from '../theory/chords';
import { Keyboard, rangeFor, type KeyMark } from './Keyboard';
import { voicingMarks } from './ChordView';
import { playVoicing, swingTime } from '../lib/music';
import { IconLoop, IconNext, IconPause, IconPlay, IconRestart, IconBack } from './Icons';
import { useProgress } from '../store/progress';
import { useAudioState } from './AudioStatus';

export interface Parts {
  bass: boolean;
  drums: boolean;
  piano: boolean;
}

interface Props {
  chords: TimedChord[];
  beatsPerBar: number;
  bars: number;
  bpm: number;
  style: VoicingStyle;
  feel?: Feel;
  melody?: MelodyNote[];
  pickup?: number;
  mode?: 'piano' | 'trio';
  parts?: Parts;
  allowStyle?: boolean;
  allowFeel?: boolean;
  colorOf?: (i: number) => string | undefined;
  onSelect?: (i: number) => void;
  selected?: number | null;
  onFinish?: () => void;
  preferFlats?: boolean;
  melodyDefault?: boolean;
}

const FEELS: { id: Feel; name: string }[] = [
  { id: 'swing', name: 'Swing' },
  { id: 'ballad', name: 'Ballad' },
  { id: 'bossa', name: 'Bossa' },
  { id: 'waltz', name: 'Wals' },
  { id: 'even', name: 'Recht' },
];

export function ChartPlayer({
  chords,
  beatsPerBar,
  bars,
  bpm: bpm0,
  style: style0,
  feel: feel0 = 'ballad',
  melody,
  pickup = 0,
  mode = 'piano',
  parts: parts0 = { bass: true, drums: true, piano: true },
  allowStyle = true,
  allowFeel = false,
  colorOf,
  onSelect,
  selected,
  onFinish,
  preferFlats,
  melodyDefault = true,
}: Props) {
  const labelsSetting = useProgress((s) => s.settings.labels);
  const [style, setStyle] = useState<VoicingStyle>(style0);
  const [bpm, setBpm] = useState(bpm0);
  const [feel, setFeel] = useState<Feel>(feel0);
  const [parts, setParts] = useState<Parts>(parts0);
  const [melodyOn, setMelodyOn] = useState(!!melody?.length && melodyDefault);
  const [repeat, setRepeat] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [idx, setIdx] = useState(0);
  const [melIdx, setMelIdx] = useState(-1);
  const [labels, setLabels] = useState<'interval' | 'names'>(labelsSetting ? 'interval' : 'names');
  const audio = useAudioState();

  useEffect(() => setStyle(style0), [style0]);
  useEffect(() => setBpm(bpm0), [bpm0]);

  const voicings = useMemo(() => voiceProgression(chords.map((c) => c.chord), style), [chords, style]);
  const total = bars * beatsPerBar;
  const countIn = mode === 'trio' ? beatsPerBar : 0;
  const base = countIn + pickup;
  const swing = feel === 'swing';

  const melodyTimed = useMemo(
    () =>
      (melody ?? [])
        .filter((n) => n.midi !== null)
        .map((n) => {
          const s = swingTime(n.start, swing);
          const e = swingTime(n.start + n.beats, swing);
          return { midi: n.midi as number, start: s, beats: e - s };
        }),
    [melody, swing],
  );

  const events = useMemo(() => {
    let ev: BeatEvent[] = [];
    const shift = (list: BeatEvent[], by: number) => list.map((e) => ({ ...e, beat: e.beat + by }));
    if (mode === 'trio') {
      ev = ev.concat(shift(countInEvents(beatsPerBar), 0));
      ev = ev.concat(shift(arrangeTrio(chords, total, { feel, beatsPerBar, bass: parts.bass, drums: parts.drums, piano: parts.piano, pianoStyle: style }), base));
    } else {
      chords.forEach((c, i) => {
        const v = voicings[i];
        const dur = Math.max(0.5, c.beats - 0.08);
        v.lh.forEach((m) => ev.push({ beat: base + c.start, dur, kind: 'piano', midi: m, vel: 0.5, hand: 'L' }));
        v.rh.forEach((m) => ev.push({ beat: base + c.start + 0.01, dur, kind: 'piano', midi: m, vel: 0.46, hand: 'R' }));
      });
    }
    if (melodyOn) melodyTimed.forEach((n) => ev.push({ beat: base + n.start, dur: Math.max(0.2, n.beats - 0.04), kind: 'piano', midi: n.midi, vel: 0.84, hand: 'R' }));
    return ev;
  }, [mode, chords, voicings, total, feel, beatsPerBar, parts, style, base, melodyOn, melodyTimed]);

  const playerRef = useRef<BeatPlayer | null>(null);
  if (!playerRef.current) playerRef.current = new BeatPlayer(playTrioEvent);
  const player = playerRef.current;
  const headRef = useRef<HTMLDivElement>(null);
  const idxRef = useRef(0);
  const melRef = useRef(-1);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  useEffect(() => {
    player.setTimeline(events, base + total);
    player.setBpm(bpm);
    player.setLoop(repeat ? [base, base + total] : null);
    if (player.isPlaying()) player.seek(player.position());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  useEffect(() => {
    player.setBpm(bpm);
  }, [bpm, player]);

  useEffect(() => {
    player.setLoop(repeat ? [base, base + total] : null);
  }, [repeat, base, total, player]);

  useEffect(() => {
    player.onEnd = () => {
      setPlaying(false);
      finishRef.current?.();
    };
    return () => player.stop();
  }, [player]);

  // animatie: huidige akkoord + speelkop
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const loop = () => {
      const p = player.position() - base;
      let i = chords.findIndex((c) => p >= c.start - 1e-6 && p < c.start + c.beats - 1e-6);
      if (i < 0) i = p < 0 ? 0 : chords.length - 1;
      if (i !== idxRef.current) {
        idxRef.current = i;
        setIdx(i);
      }
      const mi = melodyOn ? melodyTimed.findIndex((n) => p >= n.start && p < n.start + n.beats) : -1;
      if (mi !== melRef.current) {
        melRef.current = mi;
        setMelIdx(mi);
      }
      if (headRef.current) headRef.current.style.width = `${Math.max(0, Math.min(1, p / total)) * 100}%`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, player, base, chords, total, melodyOn, melodyTimed]);

  const toggle = async () => {
    if (player.isPlaying()) {
      player.pause();
      setPlaying(false);
    } else {
      const from = player.position() > 0.01 ? player.position() : 0;
      await player.start(from);
      setPlaying(true);
    }
  };

  const restart = () => {
    player.stop();
    setPlaying(false);
    idxRef.current = 0;
    setIdx(0);
    if (headRef.current) headRef.current.style.width = '0%';
  };

  const goTo = (i: number, sound = true) => {
    const j = Math.max(0, Math.min(chords.length - 1, i));
    idxRef.current = j;
    setIdx(j);
    onSelect?.(j);
    if (player.isPlaying()) player.seek(base + chords[j].start);
    else {
      player.seek(base + chords[j].start);
      if (sound) void playVoicing(voicings[j], { dur: 2 });
    }
    if (headRef.current) headRef.current.style.width = `${(chords[j].start / total) * 100}%`;
  };

  const allKeys = useMemo(() => {
    const ns = voicings.flatMap((v) => [...v.lh, ...v.rh]).concat(melodyOn ? melodyTimed.map((n) => n.midi) : []);
    return rangeFor(ns, 24, 2);
  }, [voicings, melodyOn, melodyTimed]);

  const cur = chords[idx];
  const next = chords[idx + 1];
  const v = voicings[idx];
  const extra: Record<number, KeyMark> = {};
  if (melIdx >= 0 && melodyTimed[melIdx]) extra[melodyTimed[melIdx].midi] = { mark: 'gold', label: '♪' };
  const marks = v ? voicingMarks(v, labels, preferFlats, extra) : extra;

  // maten opbouwen
  const barList: { i: number; c: TimedChord }[][] = Array.from({ length: bars }, () => []);
  chords.forEach((c, i) => {
    const b = Math.floor(c.start / beatsPerBar + 1e-6);
    if (barList[b]) barList[b].push({ i, c });
  });

  return (
    <div className="chart-player">
      <div className="now-playing">
        <div>
          <div className="eyebrow">Nu</div>
          <div className="now-chord" style={{ color: colorOf?.(idx) }}>
            {cur ? chordSymbol(cur.chord) : '–'}
          </div>
        </div>
        <div className="now-next">
          {next && (
            <>
              <span className="eyebrow">Daarna</span>
              <span className="next-chord">{chordSymbol(next.chord)}</span>
            </>
          )}
        </div>
      </div>

      <Keyboard from={allKeys[0]} to={allKeys[1]} marks={marks} labels="given" height={132} preferFlats={preferFlats} />

      <div className="bars-grid" style={{ ['--bpb' as string]: beatsPerBar }}>
        <div className="bars-head" ref={headRef} />
        {barList.map((bar, bi) => (
          <div className="bar-cell" key={bi}>
            <span className="bar-no">{bi + 1}</span>
            {bar.map(({ i, c }) => (
              <button
                key={i}
                type="button"
                className={'bar-chord' + (i === idx ? ' on' : '') + (selected === i ? ' sel' : '')}
                style={{ flex: c.beats, color: i === idx ? undefined : colorOf?.(i) }}
                onClick={() => goTo(i)}
              >
                {chordSymbol(c.chord)}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="transport">
        <button className="icon-btn" onClick={restart} aria-label="Naar het begin">
          <IconRestart size={18} />
        </button>
        <button className="icon-btn" onClick={() => goTo(idx - 1)} aria-label="Vorig akkoord">
          <IconBack size={18} />
        </button>
        <button className="icon-btn big primary" onClick={toggle} aria-label={playing ? 'Pauze' : 'Afspelen'}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <button className="icon-btn" onClick={() => goTo(idx + 1)} aria-label="Volgend akkoord">
          <IconNext size={18} />
        </button>
        <button className={'icon-btn' + (repeat ? ' active' : '')} onClick={() => setRepeat((r) => !r)} aria-label="Herhalen">
          <IconLoop size={18} />
        </button>
      </div>
      {audio === 'loading' && <div className="tiny muted center ui">Pianoklank laden…</div>}

      <div className="tempo-row">
        <span className="ui tiny muted">Tempo</span>
        <input type="range" min={40} max={200} value={bpm} onChange={(e) => setBpm(+e.target.value)} />
        <span className="ui small tempo-val">{bpm}</span>
      </div>

      <div className="chips" style={{ marginTop: 6 }}>
        {melody && melody.length > 0 && (
          <button className={'chip' + (melodyOn ? ' on' : '')} onClick={() => setMelodyOn((m) => !m)}>
            ♪ Melodie
          </button>
        )}
        <button className="chip" onClick={() => setLabels((l) => (l === 'interval' ? 'names' : 'interval'))}>
          {labels === 'interval' ? '1·3·5 → namen' : 'C·E·G → intervallen'}
        </button>
        {mode === 'trio' &&
          (['bass', 'drums', 'piano'] as const).map((p) => (
            <button key={p} className={'chip' + (parts[p] ? ' on' : '')} onClick={() => setParts((x) => ({ ...x, [p]: !x[p] }))}>
              {p === 'bass' ? 'Bas' : p === 'drums' ? 'Drums' : 'Piano'}
            </button>
          ))}
      </div>

      {allowFeel && (
        <div className="chips" style={{ marginTop: 8 }}>
          {FEELS.map((f) => (
            <button key={f.id} className={'chip' + (feel === f.id ? ' on' : '')} onClick={() => setFeel(f.id)}>
              {f.name}
            </button>
          ))}
        </div>
      )}

      {allowStyle && (
        <div className="chips" style={{ marginTop: 8 }}>
          {VOICING_STYLES.map((s) => (
            <button key={s.id} className={'chip rubric' + (style === s.id ? ' on' : '')} onClick={() => setStyle(s.id)} title={s.desc}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      {allowStyle && <p className="tiny muted ui" style={{ marginTop: 6 }}>{VOICING_STYLES.find((s) => s.id === style)?.desc}</p>}
    </div>
  );
}

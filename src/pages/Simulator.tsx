import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getScore, saveScore } from '../sheet/library';
import type { Score, ScoreNote } from '../sheet/model';
import { scoreToMusicXML } from '../sheet/musicxml';
import { BeatPlayer, type BeatEvent } from '../audio/player';
import { playTrioEvent } from '../audio/trio';
import { triggerNote, playNotes } from '../audio/engine';
import { Keyboard, snapRange, type KeyLayout, type KeyMark } from '../components/Keyboard';
import { midiLabel, isBlack } from '../theory/notes';
import { IconBack, IconLoop, IconNext, IconPause, IconPlay, IconRestart, IconEdit, IconTrash } from '../components/Icons';
import { useProgress } from '../store/progress';

export function Simulator() {
  const { id = '' } = useParams();
  const [score, setScore] = useState<Score | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    void getScore(id).then((s) => (s ? setScore(s) : setErr('Dit stuk is niet (meer) gevonden.')));
  }, [id]);
  if (err)
    return (
      <div className="page">
        <p>{err}</p>
        <Link to="/bladmuziek">Terug naar de bibliotheek</Link>
      </div>
    );
  if (!score)
    return (
      <div className="page">
        <p className="muted loading-dots">Laden</p>
      </div>
    );
  return <SimulatorView key={score.id} score={score} onChange={setScore} />;
}

type PlayMode = 'all' | 'R' | 'L' | 'none';
type Show = 'both' | 'R' | 'L';
const COLORS = {
  R: { fill: '#9e2b25', dark: '#6f1c17', text: '#fff' },
  L: { fill: '#2d4e73', dark: '#1c3450', text: '#fff' },
};

function SimulatorView({ score, onChange }: { score: Score; onChange: (s: Score) => void }) {
  const markTask = useProgress((s) => s.markTask);
  const [view, setView] = useState<'fall' | 'sheet'>('fall');
  const [playing, setPlaying] = useState(false);
  const [tempoPct, setTempoPct] = useState(80);
  const [playMode, setPlayMode] = useState<PlayMode>('all');
  const [show, setShow] = useState<Show>('both');
  const [metro, setMetro] = useState(false);
  const [loop, setLoop] = useState<[number, number] | null>(null);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [edit, setEdit] = useState(false);
  const [selId, setSelId] = useState<number | null>(null);
  const [lookahead, setLookahead] = useState(6);
  const [activeKey, setActiveKey] = useState('');
  const [barNow, setBarNow] = useState(0);
  const [dirty, setDirty] = useState(false);

  const total = score.bars * score.beatsPerBar;
  const visible = useMemo(() => score.notes.filter((n) => show === 'both' || n.hand === show), [score.notes, show]);

  // ---------- speler ----------
  const playerRef = useRef<BeatPlayer | null>(null);
  if (!playerRef.current)
    playerRef.current = new BeatPlayer((ev, time, spb) => {
      if (ev.kind === 'click') playTrioEvent(ev, time, spb);
      else triggerNote(ev.midi!, Math.max(0.08, ev.dur * spb * 0.97), time, ev.vel ?? 0.7);
    });
  const player = playerRef.current;
  const posRef = useRef(0);

  const events = useMemo(() => {
    const ev: BeatEvent[] = [];
    for (const n of score.notes) {
      if (playMode === 'none') break;
      if (playMode !== 'all' && n.hand !== playMode) continue;
      ev.push({ beat: n.start, dur: n.dur, kind: 'piano', midi: n.midi, vel: n.hand === 'R' ? 0.72 : 0.58 });
    }
    if (metro) for (let b = 0; b < total; b++) ev.push({ beat: b, dur: 0.1, kind: 'click', midi: b % score.beatsPerBar === 0 ? 1 : 0, vel: 0.8 });
    return ev;
  }, [score.notes, playMode, metro, total, score.beatsPerBar]);

  useEffect(() => {
    player.setTimeline(events, total);
    if (player.isPlaying()) player.seek(player.position());
  }, [events, total, player]);
  useEffect(() => player.setBpm((score.bpm * tempoPct) / 100), [tempoPct, score.bpm, player]);
  useEffect(() => player.setLoop(loop), [loop, player]);
  useEffect(() => {
    player.onEnd = () => {
      setPlaying(false);
      markTask('play');
    };
    return () => player.stop();
  }, [player, markTask]);

  // ---------- toetsenbord-layout ----------
  const [lo, hi] = useMemo(() => {
    const ms = score.notes.map((n) => n.midi);
    const a = ms.length ? Math.min(...ms) - 2 : 48;
    const b = ms.length ? Math.max(...ms) + 2 : 76;
    return snapRange(Math.max(21, Math.min(a, 48)), Math.min(108, Math.max(b, 72)));
  }, [score.notes]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(360);
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCw(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);
  let nWhite = 0;
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) nWhite++;
  const whiteW = Math.max(20, Math.min(44, (cw - 14) / nWhite));
  const keysRef = useRef<KeyLayout[]>([]);
  const [kbWidth, setKbWidth] = useState(0);
  const onLayout = useCallback((keys: KeyLayout[], width: number) => {
    keysRef.current = keys;
    setKbWidth(width);
  }, []);

  // ---------- tekenen ----------
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallH = Math.round(Math.min(420, Math.max(230, window.innerHeight * 0.42)));

  const draw = useCallback(
    (pos: number) => {
      const cv = canvasRef.current;
      if (!cv || !kbWidth) return;
      const dpr = window.devicePixelRatio || 1;
      const W = kbWidth;
      const H = fallH;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
        cv.style.width = W + 'px';
        cv.style.height = H + 'px';
      }
      const ctx = cv.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const ppb = H / lookahead;
      const yOf = (beat: number) => H - (beat - pos) * ppb;
      // achtergrond: zwarte-toetsbanen
      ctx.fillStyle = 'rgba(29,27,24,0.035)';
      for (const k of keysRef.current) if (k.black) ctx.fillRect(k.x, 0, k.w, H);
      // C-lijnen
      ctx.strokeStyle = 'rgba(29,27,24,0.06)';
      ctx.lineWidth = 1;
      for (const k of keysRef.current)
        if (k.midi % 12 === 0) {
          ctx.beginPath();
          ctx.moveTo(k.x + 0.5, 0);
          ctx.lineTo(k.x + 0.5, H);
          ctx.stroke();
        }
      // tellen en maatstrepen
      const b0 = Math.floor(pos);
      for (let b = b0; b <= pos + lookahead + 1; b++) {
        const y = yOf(b);
        if (y < 0 || y > H) continue;
        const bar = b % score.beatsPerBar === 0;
        ctx.strokeStyle = bar ? 'rgba(29,27,24,0.28)' : 'rgba(29,27,24,0.08)';
        ctx.lineWidth = bar ? 1.2 : 1;
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(W, Math.round(y) + 0.5);
        ctx.stroke();
        if (bar) {
          ctx.fillStyle = 'rgba(29,27,24,0.45)';
          ctx.font = '600 10px "Instrument Sans Variable", sans-serif';
          ctx.fillText(String(b / score.beatsPerBar + 1), 4, y - 4);
        }
      }
      // lus
      if (loop) {
        const ya = yOf(loop[0]);
        const yb = yOf(loop[1]);
        ctx.fillStyle = 'rgba(164,124,42,0.08)';
        ctx.fillRect(0, Math.max(0, yb), W, Math.min(H, ya) - Math.max(0, yb));
      }
      // akkoordsymbolen
      if (score.chords) {
        ctx.font = '600 12px "Instrument Sans Variable", sans-serif';
        ctx.fillStyle = 'rgba(164,124,42,0.95)';
        ctx.textAlign = 'right';
        for (const c of score.chords) {
          const y = yOf(c.start);
          if (y < 12 || y > H + 2) continue;
          ctx.fillText(c.symbol, W - 6, y - 3);
        }
        ctx.textAlign = 'left';
      }
      // noten
      const keyMap = new Map(keysRef.current.map((k) => [k.midi, k]));
      for (const n of visible) {
        if (n.start > pos + lookahead + 0.1 || n.start + n.dur < pos - 0.1) continue;
        const k = keyMap.get(n.midi);
        if (!k) continue;
        const yb = yOf(n.start);
        const yt = yOf(n.start + n.dur);
        const pad = k.black ? 1 : 2.5;
        const x = k.x + pad;
        const w = k.w - pad * 2;
        const h = Math.max(4, yb - yt - 1.5);
        const active = n.start <= pos + 1e-3 && pos < n.start + n.dur;
        const col = COLORS[n.hand];
        ctx.globalAlpha = active ? 1 : n.start < pos ? 0.45 : 0.92;
        ctx.fillStyle = k.black ? col.dark : col.fill;
        roundRect(ctx, x, yt, w, h, Math.min(6, w / 3));
        ctx.fill();
        if (n.id === selId) {
          ctx.strokeStyle = '#a47c2a';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        if (h > 16 && w > 13) {
          ctx.fillStyle = col.text;
          ctx.font = `650 ${Math.min(11, w * 0.42)}px "Instrument Sans Variable", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(midiLabel(n.midi, score.keyFifths < 0).replace(/-?\d+$/, ''), x + w / 2, yb - 5);
          ctx.textAlign = 'left';
        }
        ctx.globalAlpha = 1;
      }
      // aanslaglijn
      ctx.fillStyle = 'rgba(158,43,37,0.55)';
      ctx.fillRect(0, H - 2, W, 2);
    },
    [kbWidth, fallH, lookahead, visible, loop, score.chords, score.beatsPerBar, selId, score.keyFifths],
  );

  // actieve noten → toetsenbord
  const updateActive = useCallback(
    (pos: number) => {
      const act = visible.filter((n) => n.start <= pos + 1e-3 && pos < n.start + n.dur - 0.02);
      const key = act.map((n) => n.hand + n.midi).sort().join(',');
      setActiveKey((k) => (k === key ? k : key));
      const bar = Math.floor(pos / score.beatsPerBar);
      setBarNow((b) => (b === bar ? b : bar));
    },
    [visible, score.beatsPerBar],
  );

  // animatielus
  useEffect(() => {
    let raf = 0;
    const loopFn = () => {
      const pos = player.isPlaying() ? player.position() : posRef.current;
      posRef.current = pos;
      if (view === 'fall') draw(pos);
      updateActive(pos);
      // meescrollen
      const sc = scrollerRef.current;
      if (sc && player.isPlaying() && sc.scrollWidth > sc.clientWidth + 4) {
        const soon = visible.filter((n) => n.start >= pos - 0.5 && n.start < pos + 3);
        if (soon.length) {
          const km = new Map(keysRef.current.map((k) => [k.midi, k]));
          const xs = soon.map((n) => km.get(n.midi)).filter(Boolean).map((k) => k!.x + k!.w / 2);
          const lo2 = Math.min(...xs);
          const hi2 = Math.max(...xs);
          const left = sc.scrollLeft;
          const right = left + sc.clientWidth;
          if (lo2 < left + 20 || hi2 > right - 20) {
            const target = (lo2 + hi2) / 2 - sc.clientWidth / 2;
            sc.scrollLeft = left + (target - left) * 0.08;
          }
        }
      }
      if (player.isPlaying()) raf = requestAnimationFrame(loopFn);
    };
    raf = requestAnimationFrame(loopFn);
    return () => cancelAnimationFrame(raf);
  }, [playing, draw, updateActive, player, view, visible]);

  // eerste keer: scroll naar het midden van de noten
  useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc || !kbWidth) return;
    const first = visible.slice(0, 12);
    const km = new Map(keysRef.current.map((k) => [k.midi, k]));
    const xs = first.map((n) => km.get(n.midi)).filter(Boolean).map((k) => k!.x);
    if (xs.length) sc.scrollLeft = (Math.min(...xs) + Math.max(...xs)) / 2 - sc.clientWidth / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kbWidth]);

  // ---------- bediening ----------
  const toggle = async () => {
    if (player.isPlaying()) {
      player.pause();
      posRef.current = player.position();
      setPlaying(false);
    } else {
      setSelId(null);
      await player.start(posRef.current >= total - 0.01 ? 0 : posRef.current);
      setPlaying(true);
    }
  };
  const seek = (beat: number) => {
    const b = Math.max(0, Math.min(total, beat));
    posRef.current = b;
    player.seek(b);
    if (!player.isPlaying()) {
      draw(b);
      updateActive(b);
    }
  };
  const onsets = useMemo(() => Array.from(new Set(visible.map((n) => Math.round(n.start * 1000) / 1000))).sort((a, b) => a - b), [visible]);
  const step = (dir: 1 | -1) => {
    if (player.isPlaying()) {
      player.pause();
      setPlaying(false);
    }
    const p = posRef.current;
    const nxt = dir === 1 ? onsets.find((t) => t > p + 1e-3) : [...onsets].reverse().find((t) => t < p - 1e-3);
    if (nxt === undefined) return;
    seek(nxt);
    const ns = visible.filter((n) => Math.abs(n.start - nxt) < 1e-3).map((n) => n.midi);
    void playNotes(ns, { dur: 1.2 });
  };
  const restart = () => {
    player.stop();
    setPlaying(false);
    seek(loop ? loop[0] : 0);
  };
  const setA = () => {
    const a = Math.floor(posRef.current / score.beatsPerBar) * score.beatsPerBar;
    setLoopA(a);
    setLoop(null);
  };
  const setB = () => {
    if (loopA === null) return;
    const b = (Math.floor(posRef.current / score.beatsPerBar) + 1) * score.beatsPerBar;
    if (b > loopA) setLoop([loopA, b]);
    setLoopA(null);
  };

  // ---------- bewerken ----------
  const onCanvasTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!edit) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ppb = fallH / lookahead;
    const pos = posRef.current;
    const km = new Map(keysRef.current.map((k) => [k.midi, k]));
    let hit: ScoreNote | null = null;
    for (const n of visible) {
      const k = km.get(n.midi);
      if (!k) continue;
      const yb = fallH - (n.start - pos) * ppb;
      const yt = fallH - (n.start + n.dur - pos) * ppb;
      if (x >= k.x && x <= k.x + k.w && y >= yt - 3 && y <= yb + 3) {
        if (!hit || k.black) hit = n;
      }
    }
    setSelId(hit ? hit.id : null);
    if (hit) void playNotes([hit.midi], { dur: 0.8 });
  };
  const sel = selId !== null ? score.notes.find((n) => n.id === selId) : undefined;
  const changeNote = (fn: (n: ScoreNote) => ScoreNote | null) => {
    if (!sel) return;
    const notes = score.notes.flatMap((n) => {
      if (n.id !== sel.id) return [n];
      const r = fn(n);
      return r ? [r] : [];
    });
    const next = { ...score, notes };
    onChange(next);
    setDirty(true);
    const changed = notes.find((n) => n.id === sel.id);
    if (changed) void playNotes([changed.midi], { dur: 0.7 });
    else setSelId(null);
  };
  const save = async () => {
    const s = score.source === 'demo' ? { ...score, id: 'kopie-' + Date.now().toString(36), source: 'musicxml' as const, title: score.title + ' (bewerkt)', createdAt: Date.now() } : { ...score };
    s.musicxml = scoreToMusicXML(s);
    await saveScore(s);
    setDirty(false);
    if (s.id !== score.id) window.location.replace(`/bladmuziek/${s.id}`);
    else onChange(s);
  };

  // ---------- markeringen ----------
  const marks: Record<number, KeyMark> = {};
  if (activeKey)
    activeKey.split(',').forEach((k) => {
      const hand = k[0] as 'L' | 'R';
      const m = parseInt(k.slice(1));
      marks[m] = { mark: hand === 'R' ? 'rh' : 'lh', label: midiLabel(m, score.keyFifths < 0).replace(/-?\d+$/, '') };
    });

  return (
    <div className="page wide sim-page">
      <div className="row between">
        <Link to="/bladmuziek" className="back">
          <IconBack size={16} /> Bibliotheek
        </Link>
        <div className="seg">
          <button className={view === 'fall' ? 'on' : ''} onClick={() => setView('fall')}>
            Vallende noten
          </button>
          <button className={view === 'sheet' ? 'on' : ''} onClick={() => setView('sheet')}>
            Bladmuziek
          </button>
        </div>
      </div>
      <h2 style={{ margin: '8px 0 2px' }}>{score.title}</h2>
      <div className="tiny muted ui">
        {score.composer ? score.composer + ' · ' : ''}
        {score.timeSig} · {score.bars} maten · maat {Math.min(score.bars, barNow + 1)}
      </div>
      {score.note && <p className="tiny muted" style={{ margin: '6px 0 0' }}>{score.note}</p>}

      {view === 'fall' ? (
        <div className="sim-scroller" ref={scrollerRef}>
          <div className="sim-stack" style={{ width: kbWidth ? kbWidth + 12 : undefined }}>
            <div className="sim-fall" style={{ height: fallH }}>
              <canvas ref={canvasRef} onPointerDown={onCanvasTap} style={{ cursor: edit ? 'crosshair' : 'default' }} />
            </div>
            <Keyboard from={lo} to={hi} whiteWidth={whiteW} marks={marks} labels="given" height={118} onLayout={onLayout} className="sim-kbd" showCs scrollTo={[]} />
          </div>
        </div>
      ) : (
        <SheetView score={score} posRef={posRef} playing={playing} onSeek={seek} />
      )}

      <div className="sim-progress" onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        seek(((e.clientX - r.left) / r.width) * total);
      }}>
        <div style={{ width: `${(Math.min(score.bars, barNow) / score.bars) * 100}%` }} />
        {loop && <span className="loop-mark" style={{ left: `${(loop[0] / total) * 100}%`, width: `${((loop[1] - loop[0]) / total) * 100}%` }} />}
      </div>

      <div className="transport">
        <button className="icon-btn" onClick={restart} aria-label="Naar het begin">
          <IconRestart size={18} />
        </button>
        <button className="icon-btn" onClick={() => step(-1)} aria-label="Vorige noot">
          <IconBack size={18} />
        </button>
        <button className="icon-btn big primary" onClick={() => void toggle()} aria-label={playing ? 'Pauze' : 'Afspelen'}>
          {playing ? <IconPause /> : <IconPlay />}
        </button>
        <button className="icon-btn" onClick={() => step(1)} aria-label="Volgende noot">
          <IconNext size={18} />
        </button>
        <button className={'icon-btn' + (metro ? ' active' : '')} onClick={() => setMetro((m) => !m)} aria-label="Metronoom">
          <span className="ui" style={{ fontSize: 13, fontWeight: 700 }}>♩</span>
        </button>
      </div>
      <p className="tiny muted ui center" style={{ margin: '4px 0 0' }}>
        ◀ ▶ = stap voor stap, noot voor noot in je eigen tempo
      </p>

      <div className="tempo-row">
        <span className="ui tiny muted">Tempo</span>
        <input type="range" min={25} max={120} step={5} value={tempoPct} onChange={(e) => setTempoPct(+e.target.value)} />
        <span className="ui small tempo-val">{tempoPct}%</span>
      </div>

      <div className="sim-options">
        <div>
          <div className="lbl">De app speelt</div>
          <div className="chips">
            {(
              [
                ['all', 'Alles'],
                ['R', 'Rechts'],
                ['L', 'Links'],
                ['none', 'Niets'],
              ] as [PlayMode, string][]
            ).map(([v, l]) => (
              <button key={v} className={'chip' + (playMode === v ? ' on' : '')} onClick={() => setPlayMode(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="lbl">Noten tonen</div>
          <div className="chips">
            {(
              [
                ['both', 'Beide handen'],
                ['R', 'Rechts'],
                ['L', 'Links'],
              ] as [Show, string][]
            ).map(([v, l]) => (
              <button key={v} className={'chip' + (show === v ? ' on' : '')} onClick={() => setShow(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="lbl">Herhalen (lus)</div>
          <div className="chips">
            <button className={'chip' + (loopA !== null ? ' on' : '')} onClick={setA}>
              A: begin hier
            </button>
            <button className="chip" onClick={setB} disabled={loopA === null}>
              B: eind hier
            </button>
            {loop && (
              <button className="chip rubric on" onClick={() => setLoop(null)}>
                <IconLoop size={14} /> maat {loop[0] / score.beatsPerBar + 1}–{loop[1] / score.beatsPerBar} · uit
              </button>
            )}
          </div>
        </div>
        {view === 'fall' && (
          <div>
            <div className="lbl">Vooruitkijken</div>
            <div className="chips">
              {[4, 6, 8, 12].map((l) => (
                <button key={l} className={'chip' + (lookahead === l ? ' on' : '')} onClick={() => setLookahead(l)}>
                  {l} tellen
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {view === 'fall' && (
        <section className="card" style={{ marginTop: 16 }}>
          <div className="row between">
            <div>
              <strong className="ui">Noten verbeteren</strong>
              <div className="tiny muted">Zet bewerken aan, pauzeer en tik op een vallende noot.</div>
            </div>
            <button className={'chip' + (edit ? ' on' : '')} onClick={() => { setEdit((x) => !x); setSelId(null); }}>
              <IconEdit size={14} /> {edit ? 'Bewerken aan' : 'Bewerken'}
            </button>
          </div>
          {edit && sel && (
            <div className="edit-panel rise">
              <div className="ui">
                Geselecteerd: <strong>{midiLabel(sel.midi, score.keyFifths < 0)}</strong> · {sel.hand === 'R' ? 'rechts' : 'links'} · maat {Math.floor(sel.start / score.beatsPerBar) + 1}
              </div>
              <div className="chips" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                <button className="chip" onClick={() => changeNote((n) => ({ ...n, midi: n.midi - 1 }))}>
                  ♭ halve toon
                </button>
                <button className="chip" onClick={() => changeNote((n) => ({ ...n, midi: n.midi + 1 }))}>
                  ♯ halve toon
                </button>
                <button className="chip" onClick={() => changeNote((n) => ({ ...n, midi: n.midi - 12 }))}>
                  octaaf ↓
                </button>
                <button className="chip" onClick={() => changeNote((n) => ({ ...n, midi: n.midi + 12 }))}>
                  octaaf ↑
                </button>
                <button className="chip" onClick={() => changeNote((n) => ({ ...n, hand: n.hand === 'R' ? 'L' : 'R' }))}>
                  andere hand
                </button>
                <button className="chip" onClick={() => changeNote(() => null)}>
                  <IconTrash size={14} /> verwijder
                </button>
              </div>
            </div>
          )}
          {dirty && (
            <button className="btn rubric small" style={{ marginTop: 12 }} onClick={() => void save()}>
              Wijzigingen bewaren
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// ---------- Bladmuziekweergave (OpenSheetMusicDisplay) ----------

interface OsmdIter {
  currentTimeStamp: { RealValue: number };
  EndReached: boolean;
  clone: () => OsmdIter;
  moveToNext: () => void;
}

interface OsmdLike {
  load: (xml: string) => Promise<unknown>;
  render: () => void;
  zoom: number;
  cursor: {
    show: () => void;
    reset: () => void;
    next: () => void;
    iterator: OsmdIter;
  };
}

function SheetView({ score, posRef, playing, onSeek }: { score: Score; posRef: React.MutableRefObject<number>; playing: boolean; onSeek: (b: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const osmdRef = useRef<OsmdLike | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay');
        if (cancelled || !ref.current) return;
        ref.current.innerHTML = '';
        const osmd = new OpenSheetMusicDisplay(ref.current, {
          autoResize: true,
          backend: 'svg',
          drawTitle: false,
          drawComposer: false,
          drawPartNames: false,
          followCursor: true,
          drawingParameters: 'compacttight',
        }) as unknown as OsmdLike;
        await osmd.load(score.musicxml ?? scoreToMusicXML(score));
        osmd.zoom = window.innerWidth < 600 ? 0.62 : 0.85;
        osmd.render();
        osmd.cursor.show();
        osmdRef.current = osmd;
        setState('ready');
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [score]);

  // cursor synchroniseren met de positie
  useEffect(() => {
    if (state !== 'ready') return;
    let raf = 0;
    let last = -1;
    const sync = () => {
      const osmd = osmdRef.current;
      const pos = posRef.current;
      if (osmd && Math.abs(pos - last) > 0.02) {
        last = pos;
        const c = osmd.cursor;
        if (c.iterator.currentTimeStamp.RealValue * 4 > pos + 1e-3) c.reset();
        let guard = 0;
        while (guard++ < 5000) {
          const peek = c.iterator.clone();
          peek.moveToNext();
          if (peek.EndReached || peek.currentTimeStamp.RealValue * 4 > pos + 1e-3) break;
          c.next();
        }
      }
      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, [state, posRef, playing]);

  return (
    <div className="sheet-view">
      {state === 'loading' && <p className="muted small loading-dots">Bladmuziek opmaken</p>}
      {state === 'error' && <p className="feedback bad">De bladmuziek kon niet worden weergegeven. De vallende noten werken wel.</p>}
      <div ref={ref} className="osmd" />
      {state === 'ready' && (
        <p className="tiny muted ui center">
          De cursor loopt mee met het afspelen.{' '}
          <button className="linklike" onClick={() => onSeek(0)}>
            Naar het begin
          </button>
        </p>
      )}
    </div>
  );
}

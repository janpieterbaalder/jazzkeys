import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { isBlack, midiLabel, mod } from '../theory/notes';
import { ivText } from '../theory/notes';
import { playNotes } from '../audio/engine';

export type Mark = 'rh' | 'lh' | 'hint' | 'ok' | 'bad' | 'sel' | 'gold';

export interface KeyMark {
  mark: Mark;
  label?: string;
}

export interface KeyLayout {
  midi: number;
  x: number;
  w: number;
  black: boolean;
}

const BLACK_OFFSET: Record<number, number> = { 1: -0.1, 3: 0.1, 6: -0.12, 8: 0, 10: 0.12 };

export function snapRange(from: number, to: number): [number, number] {
  let a = from;
  let b = to;
  while (isBlack(a)) a--;
  while (isBlack(b)) b++;
  return [a, b];
}

export function layoutKeys(from: number, to: number, whiteW: number): { keys: KeyLayout[]; width: number } {
  const [a, b] = snapRange(from, to);
  const keys: KeyLayout[] = [];
  let wx = 0;
  const blackW = whiteW * 0.62;
  for (let m = a; m <= b; m++) {
    if (!isBlack(m)) {
      keys.push({ midi: m, x: wx, w: whiteW, black: false });
      wx += whiteW;
    } else {
      const center = wx + (BLACK_OFFSET[mod(m, 12)] ?? 0) * whiteW;
      keys.push({ midi: m, x: center - blackW / 2, w: blackW, black: true });
    }
  }
  return { keys, width: wx };
}

const FILL: Record<Mark, { white: string; black: string; text: string; textBlack: string }> = {
  rh: { white: '#e7b3a7', black: '#a8322b', text: '#6e1712', textBlack: '#fff' },
  lh: { white: '#b7cbe0', black: '#2f5781', text: '#1d3a5a', textBlack: '#fff' },
  hint: { white: '#efe2bf', black: '#9c7a2c', text: '#6a5016', textBlack: '#fff' },
  gold: { white: '#ecd590', black: '#b38a22', text: '#5d4512', textBlack: '#fff' },
  ok: { white: '#c5d8ad', black: '#4d6a37', text: '#2f4520', textBlack: '#fff' },
  bad: { white: '#eab0a8', black: '#9e2b25', text: '#7d1f1a', textBlack: '#fff' },
  sel: { white: '#d2c7b2', black: '#57504a', text: '#1d1b18', textBlack: '#fff' },
};

interface Props {
  from?: number;
  to?: number;
  marks?: Record<number, KeyMark>;
  /** labels: 'none', 'names' (lettertjes op gemarkeerde toetsen), 'all' (alle witte toetsen), 'given' (label uit marks) */
  labels?: 'none' | 'names' | 'all' | 'given';
  onPress?: (midi: number) => void;
  sound?: boolean;
  height?: number;
  minWhite?: number;
  maxWhite?: number;
  /** vaste breedte per witte toets (voor uitlijning met valnoten) */
  whiteWidth?: number;
  showCs?: boolean;
  scrollTo?: number[];
  preferFlats?: boolean;
  onLayout?: (keys: KeyLayout[], width: number, whiteW: number) => void;
  scrollRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}

export function Keyboard({
  from = 48,
  to = 76,
  marks = {},
  labels = 'given',
  onPress,
  sound = true,
  height = 150,
  minWhite = 30,
  maxWhite = 52,
  whiteWidth,
  showCs = true,
  scrollTo,
  preferFlats = false,
  onLayout,
  scrollRef,
  className,
}: Props) {
  const ownRef = useRef<HTMLDivElement>(null);
  const wrapRef = scrollRef ?? ownRef;
  const [cw, setCw] = useState(360);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCw(el.clientWidth - 12));
    ro.observe(el);
    setCw(el.clientWidth - 12);
    return () => ro.disconnect();
  }, [wrapRef]);

  const [a, b] = snapRange(from, to);
  let nWhite = 0;
  for (let m = a; m <= b; m++) if (!isBlack(m)) nWhite++;
  const whiteW = whiteWidth ?? Math.min(maxWhite, Math.max(minWhite, cw / nWhite));
  const { keys, width } = useMemo(() => layoutKeys(a, b, whiteW), [a, b, whiteW]);
  const blackH = height * 0.62;

  useEffect(() => {
    onLayout?.(keys, width, whiteW);
  }, [keys, width, whiteW, onLayout]);

  // scroll naar gemarkeerde noten
  const scrollKey = (scrollTo ?? Object.keys(marks).map(Number)).join(',');
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || width <= el.clientWidth) return;
    const targets = scrollTo ?? Object.keys(marks).map(Number);
    if (!targets.length) {
      const mid = keys.find((k) => k.midi === 60);
      if (mid) el.scrollTo({ left: mid.x - el.clientWidth / 2 + whiteW, behavior: 'auto' });
      return;
    }
    const xs = keys.filter((k) => targets.includes(k.midi)).map((k) => k.x + k.w / 2);
    if (!xs.length) return;
    const center = (Math.min(...xs) + Math.max(...xs)) / 2;
    el.scrollTo({ left: Math.max(0, center - el.clientWidth / 2), behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollKey, width]);

  const press = (m: number) => {
    if (sound) void playNotes([m], { dur: 1.1 });
    onPress?.(m);
  };

  const labelFor = (m: number): string | undefined => {
    const mk = marks[m];
    if (labels === 'none') return undefined;
    if (labels === 'given') return mk?.label;
    if (labels === 'names') return mk ? midiLabel(m, preferFlats).replace(/-?\d+$/, '') : undefined;
    if (labels === 'all') return mk?.label ?? (!isBlack(m) ? midiLabel(m).replace(/-?\d+$/, '') : undefined);
    return undefined;
  };

  return (
    <div className={'kbd-wrap ' + (className ?? '')} ref={wrapRef}>
      <div className="felt" />
      <svg width={width} height={height + 2} viewBox={`0 0 ${width} ${height + 2}`} role="img" aria-label="Pianotoetsenbord">
        <defs>
          <linearGradient id="kw" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fdfbf6" />
            <stop offset="1" stopColor="#efe8da" />
          </linearGradient>
          <linearGradient id="kb" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#3a3530" />
            <stop offset="1" stopColor="#141210" />
          </linearGradient>
        </defs>
        {keys
          .filter((k) => !k.black)
          .map((k) => {
            const mk = marks[k.midi];
            const fill = mk ? FILL[mk.mark].white : 'url(#kw)';
            const lab = labelFor(k.midi);
            return (
              <g key={k.midi} onPointerDown={(e) => { e.preventDefault(); press(k.midi); }} style={{ cursor: onPress || sound ? 'pointer' : 'default' }}>
                <rect x={k.x + 0.75} y={0} width={k.w - 1.5} height={height} rx={Math.min(6, k.w * 0.16)} fill={fill} stroke="#cfc4ae" strokeWidth={0.75} />
                {mk && <rect x={k.x + 3} y={height - 6} width={k.w - 6} height={3} rx={1.5} fill={FILL[mk.mark].black} opacity={0.65} />}
                {lab && (
                  <text x={k.x + k.w / 2} y={height - 14} textAnchor="middle" fontFamily="Instrument Sans Variable, system-ui, sans-serif" fontSize={Math.min(13, k.w * 0.38)} fontWeight={650} fill={mk ? FILL[mk.mark].text : '#8b8172'}>
                    {lab.match(/^(bb|b|##|#)?\d+$/) ? ivText(lab) : lab}
                  </text>
                )}
                {showCs && mod(k.midi, 12) === 0 && !lab && (
                  <text x={k.x + k.w / 2} y={height - 10} textAnchor="middle" fontFamily="Instrument Sans Variable, system-ui, sans-serif" fontSize={Math.min(10, k.w * 0.3)} fill={k.midi === 60 ? '#9e2b25' : '#a89d8a'} fontWeight={k.midi === 60 ? 700 : 500}>
                    {'C' + (Math.floor(k.midi / 12) - 1)}
                  </text>
                )}
              </g>
            );
          })}
        {keys
          .filter((k) => k.black)
          .map((k) => {
            const mk = marks[k.midi];
            const lab = labelFor(k.midi);
            return (
              <g key={k.midi} onPointerDown={(e) => { e.preventDefault(); press(k.midi); }} style={{ cursor: onPress || sound ? 'pointer' : 'default' }}>
                <rect x={k.x} y={0} width={k.w} height={blackH} rx={Math.min(4, k.w * 0.18)} fill={mk ? FILL[mk.mark].black : 'url(#kb)'} />
                {!mk && <rect x={k.x + k.w * 0.18} y={blackH - 9} width={k.w * 0.64} height={5} rx={2} fill="rgba(255,255,255,.08)" />}
                {lab && (
                  <text x={k.x + k.w / 2} y={blackH - 9} textAnchor="middle" fontFamily="Instrument Sans Variable, system-ui, sans-serif" fontSize={Math.min(11, k.w * 0.48)} fontWeight={700} fill="#fff">
                    {lab.match(/^(bb|b|##|#)?\d+$/) ? ivText(lab) : lab}
                  </text>
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
}

/** Hulpje: maak marks van noten + labels. */
export function marksFrom(notes: number[], mark: Mark, labels?: Record<number, string>): Record<number, KeyMark> {
  const out: Record<number, KeyMark> = {};
  notes.forEach((n) => (out[n] = { mark, label: labels?.[n] }));
  return out;
}

export function rangeFor(notes: number[], minSpan = 24, pad = 4): [number, number] {
  if (!notes.length) return [48, 76];
  let lo = Math.min(...notes) - pad;
  let hi = Math.max(...notes) + pad;
  while (hi - lo < minSpan) {
    lo -= 1;
    hi += 1;
  }
  return [Math.max(21, lo), Math.min(108, hi)];
}

import { Fragment, type ReactNode } from 'react';
import { playChordSym, prettyChord } from '../lib/music';

/** Klikbare akkoordnaam die het akkoord laat horen. */
export function ChordChip({ sym, onTap }: { sym: string; onTap?: (sym: string) => void }) {
  return (
    <button
      type="button"
      className="chord-chip"
      onClick={() => {
        void playChordSym(sym);
        onTap?.(sym);
      }}
    >
      {prettyChord(sym)}
    </button>
  );
}

function inline(text: string, onChord?: (s: string) => void): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[\[([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<ChordChip key={i++} sym={m[1]} onTap={onChord} />);
    else if (m[2]) out.push(<strong key={i++}>{inline(m[2], onChord)}</strong>);
    else if (m[3]) out.push(<em key={i++}>{m[3]}</em>);
    else if (m[4]) out.push(<code key={i++}>{m[4]}</code>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Minimalistische opmaak: alinea's, **vet**, *cursief*, `code`, lijstjes, [[Akkoord]] en maatregels (| … |). */
export function Rich({ text, onChord, className }: { text: string; onChord?: (s: string) => void; className?: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <div className={'prose ' + (className ?? '')}>
      {blocks.map((block, bi) => {
        const lines = block.split('\n').map((l) => l.trim());
        if (lines.every((l) => l.startsWith('- '))) {
          return (
            <ul key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.slice(2), onChord)}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => l.startsWith('|'))) {
          return (
            <div key={bi} className="chart-lines">
              {lines.map((l, li) => (
                <div key={li} className="chart-line">
                  {l
                    .split('|')
                    .map((c) => c.trim())
                    .filter(Boolean)
                    .map((cell, ci) => (
                      <span key={ci} className="chart-cell">
                        {cell.split(/\s+/).map((sym, si) => (
                          <ChordChip key={si} sym={sym} onTap={onChord} />
                        ))}
                      </span>
                    ))}
                </div>
              ))}
            </div>
          );
        }
        // gemengd: lijstregels binnen een alinea
        const parts: ReactNode[] = [];
        let list: string[] = [];
        const flush = () => {
          if (list.length) {
            parts.push(
              <ul key={'u' + parts.length}>
                {list.map((l, li) => (
                  <li key={li}>{inline(l, onChord)}</li>
                ))}
              </ul>,
            );
            list = [];
          }
        };
        const para: string[] = [];
        const flushPara = () => {
          if (para.length) {
            parts.push(<p key={'p' + parts.length}>{inline(para.join(' '), onChord)}</p>);
            para.length = 0;
          }
        };
        for (const l of lines) {
          if (l.startsWith('- ')) {
            flushPara();
            list.push(l.slice(2));
          } else {
            flush();
            para.push(l);
          }
        }
        flushPara();
        flush();
        return <Fragment key={bi}>{parts}</Fragment>;
      })}
    </div>
  );
}

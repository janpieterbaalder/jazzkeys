import { useMemo, useState } from 'react';
import { fitExplanation, jazzify, LEVELS, RULES, type RuleId } from '../theory/jazzify';
import type { Song } from '../theory/songs';
import { chordSymbol } from '../theory/chords';
import { keyFifths } from '../theory/notes';
import { ChartPlayer } from './ChartPlayer';

interface Props {
  song: Song;
  levels?: number[];
  initialLevel?: number;
  mode?: 'piano' | 'trio';
}

export function JazzifyView({ song, levels = [0, 1, 2, 3, 4], initialLevel, mode = 'piano' }: Props) {
  const [level, setLevel] = useState(initialLevel ?? levels[levels.length - 1]);
  const [sel, setSel] = useState<number | null>(null);
  const jazz = useMemo(() => jazzify(song, level), [song, level]);
  const preferFlats = keyFifths(song.keyObj) < 0;
  const usedRules = Array.from(new Set(jazz.map((j) => j.rule))) as RuleId[];
  const selChord = sel !== null ? jazz[sel] : null;
  const lvl = LEVELS.find((l) => l.level === level)!;

  return (
    <div className="jazzify">
      <div className="level-picker">
        {levels.map((l) => (
          <button
            key={l}
            className={'level-btn' + (l === level ? ' on' : '')}
            onClick={() => {
              setLevel(l);
              setSel(null);
            }}
          >
            <span className="level-no">{l}</span>
            <span className="level-name">{LEVELS[l].name}</span>
          </button>
        ))}
      </div>
      <p className="small muted" style={{ margin: '8px 0 10px' }}>
        {lvl.desc}
      </p>
      <div className="rule-legend ui tiny">
        {usedRules.map((r) => (
          <span key={r}>
            <i style={{ background: RULES[r].color }} />
            {RULES[r].name}
          </span>
        ))}
      </div>

      <ChartPlayer
        key={song.id + ':' + level}
        chords={jazz}
        beatsPerBar={song.beatsPerBar}
        bars={song.bars}
        bpm={song.tempo}
        style={level >= 2 ? 'twoHand' : level === 1 ? 'seventh' : 'triad'}
        feel={song.feel}
        melody={song.melodyNotes}
        pickup={song.pickupBeats ?? 0}
        mode={mode}
        colorOf={(i) => RULES[jazz[i].rule].color}
        onSelect={setSel}
        selected={sel}
        preferFlats={preferFlats}
      />

      {selChord ? (
        <div className="why-card rise" key={sel}>
          <div className="row between">
            <span className="why-chord" style={{ color: RULES[selChord.rule].color }}>
              {chordSymbol(selChord.chord)}
            </span>
            <span className="badge" style={{ background: 'transparent', border: `1px solid ${RULES[selChord.rule].color}`, color: RULES[selChord.rule].color }}>
              {RULES[selChord.rule].name}
            </span>
          </div>
          {selChord.from && selChord.rule !== 'orig' && (
            <div className="tiny ui muted" style={{ marginTop: 2 }}>
              in de bundel: {chordSymbol(selChord.from)}
            </div>
          )}
          <p style={{ marginTop: 8 }}>{selChord.why}</p>
          {song.melodyNotes.length > 0 && <p className="small muted">{fitExplanation(selChord, song.melodyNotes)}</p>}
        </div>
      ) : (
        <p className="tiny muted ui center" style={{ marginTop: 10 }}>
          Tik op een akkoord in het schema voor de uitleg.
        </p>
      )}
    </div>
  );
}

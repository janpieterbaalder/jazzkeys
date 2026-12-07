import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SONGS, buildSong, FEEL_LABEL, type Song } from '../theory/songs';
import { jazzify, LEVELS } from '../theory/jazzify';
import { keyFifths, keyLabelNl } from '../theory/notes';
import { useProgress } from '../store/progress';
import { ChartPlayer } from '../components/ChartPlayer';
import { IconBack } from '../components/Icons';

export function Jam() {
  const mySongs = useProgress((s) => s.mySongs);
  const markTask = useProgress((s) => s.markTask);
  const earn = useProgress((s) => s.earn);
  const style = useProgress((s) => s.settings.voicingStyle);
  const all: Song[] = useMemo(() => [...SONGS.filter((s) => s.category === 'standard' || s.category === 'oefening'), ...SONGS.filter((s) => s.category !== 'standard' && s.category !== 'oefening'), ...mySongs.map(buildSong)], [mySongs]);
  const [id, setId] = useState(all.find((s) => s.id === 'blues-f')?.id ?? all[0].id);
  const [level, setLevel] = useState(0);
  const song = all.find((s) => s.id === id) ?? all[0];
  const isStandard = song.category === 'standard' || song.category === 'oefening';
  const chords = useMemo(() => (isStandard || level === 0 ? song.chords : jazzify(song, level)), [song, level, isStandard]);

  return (
    <div className="page">
      <Link to="/oefenen" className="back">
        <IconBack size={16} /> Oefenen
      </Link>
      <div className="eyebrow" style={{ marginTop: 8 }}>
        Meespelen
      </div>
      <h1 style={{ margin: '6px 0 4px' }}>Jij en het trio</h1>
      <p className="display-italic muted" style={{ fontSize: '1.12rem' }}>
        Bas en drums spelen mee. Zet de piano uit en speel zelf de akkoorden, of improviseer erover.
      </p>

      <div className="chips" style={{ flexWrap: 'wrap', margin: '12px 0' }}>
        {all.map((s) => (
          <button
            key={s.id}
            className={'chip' + (s.id === song.id ? ' on' : '')}
            onClick={() => {
              setId(s.id);
              setLevel(0);
            }}
          >
            {s.title}
          </button>
        ))}
      </div>

      <section className="card" key={song.id + level}>
        <div className="row between">
          <div>
            <h2>{song.title}</h2>
            <div className="small muted">
              {keyLabelNl(song.keyObj)} · {FEEL_LABEL[song.feel]} · {song.bars} maten
            </div>
          </div>
        </div>
        {!isStandard && (
          <div className="chips" style={{ marginTop: 10 }}>
            {LEVELS.map((l) => (
              <button key={l.level} className={'chip rubric' + (l.level === level ? ' on' : '')} onClick={() => setLevel(l.level)}>
                {l.level} · {l.name}
              </button>
            ))}
          </div>
        )}
        <div style={{ marginTop: 12 }}>
          <ChartPlayer
            chords={chords}
            beatsPerBar={song.beatsPerBar}
            bars={song.bars}
            bpm={song.tempo}
            style={style === 'triad' ? 'shell' : style}
            feel={song.feel}
            melody={song.melodyNotes}
            pickup={song.pickupBeats ?? 0}
            melodyDefault={false}
            mode="trio"
            parts={{ bass: true, drums: true, piano: false }}
            allowFeel
            preferFlats={keyFifths(song.keyObj) < 0}
            onFinish={() => {
              markTask('play');
              earn('first-jam');
            }}
          />
        </div>
      </section>
      <div className="sticky-actions">
        <button className="btn block soft" onClick={() => markTask('play')}>
          Klaar met spelen ✓
        </button>
      </div>
    </div>
  );
}

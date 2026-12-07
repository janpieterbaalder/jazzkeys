import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SONGS, buildSong, parseChart, CATEGORY_LABEL, type SongDef, type Song } from '../theory/songs';
import { detectKey } from '../theory/jazzify';
import { keyName, keyLabelNl, MAJOR_KEYS_BY_FIFTHS } from '../theory/notes';
import { useProgress } from '../store/progress';
import { JazzifyView } from '../components/JazzifyView';
import { IconBack, IconEdit, IconTrash } from '../components/Icons';

const KEY_OPTIONS = [
  ...Object.values(MAJOR_KEYS_BY_FIFTHS),
  ...['Am', 'Em', 'Bm', 'F#m', 'C#m', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm'],
];

function SongEditor({ initial, onSave, onCancel }: { initial?: SongDef; onSave: (s: SongDef) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [chart, setChart] = useState(initial?.chart ?? '');
  const [bpb, setBpb] = useState(initial?.beatsPerBar ?? 4);
  const [tempo, setTempo] = useState(initial?.tempo ?? 72);
  const [keyOverride, setKeyOverride] = useState<string>(initial?.key ?? '');
  const parsed = useMemo(() => parseChart(chart, bpb), [chart, bpb]);
  const detected = useMemo(() => (parsed.chords.length ? keyName(detectKey(parsed.chords.map((c) => c.chord)), false) : ''), [parsed]);
  const key = keyOverride || detected || 'C';
  const valid = title.trim() && parsed.chords.length > 0;

  return (
    <div className="card rise">
      <h2>{initial ? 'Lied bewerken' : 'Nieuw lied'}</h2>
      <p className="small muted">
        Neem de akkoorden over uit je eigen bundel (Opwekking, Sela, Liedboek…). Alleen de akkoorden: de app voegt de jazz toe.
      </p>
      <label className="lbl">Titel</label>
      <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Bijv. Opwekking 710 – refrein" />
      <label className="lbl" style={{ marginTop: 12 }}>
        Akkoorden
      </label>
      <textarea
        className="field"
        value={chart}
        onChange={(e) => setChart(e.target.value)}
        placeholder={'G D/F# | Em C | G D | C\nG D/F# | Em C | Am D | G'}
        rows={5}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />
      <div className="tiny muted ui" style={{ marginTop: 6, lineHeight: 1.6 }}>
        <strong>|</strong> = nieuwe maat · spatie = volgend akkoord in dezelfde maat · <strong>D/F#</strong> = D met F# in de bas · <strong>G:3 C:1</strong> = tellen per akkoord · <strong>%</strong> = vorige maat
      </div>
      {parsed.errors.length > 0 && (
        <div className="feedback bad" style={{ marginTop: 8 }}>
          Niet herkend: {parsed.errors.join(', ')}
        </div>
      )}
      <div className="grid2" style={{ marginTop: 12 }}>
        <div>
          <label className="lbl">Maatsoort</label>
          <div className="row">
            {[4, 3].map((b) => (
              <button key={b} className={'chip' + (bpb === b ? ' on' : '')} onClick={() => setBpb(b)}>
                {b}/4
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="lbl">Tempo: {tempo}</label>
          <input type="range" min={40} max={160} value={tempo} onChange={(e) => setTempo(+e.target.value)} />
        </div>
      </div>
      <label className="lbl" style={{ marginTop: 12 }}>
        Toonsoort {detected && !keyOverride ? `(herkend: ${keyLabelNl(detectKey(parsed.chords.map((c) => c.chord)))})` : ''}
      </label>
      <select className="field" value={keyOverride} onChange={(e) => setKeyOverride(e.target.value)}>
        <option value="">Automatisch{detected ? ` (${detected})` : ''}</option>
        {KEY_OPTIONS.map((k) => (
          <option key={k} value={k}>
            {k}
          </option>
        ))}
      </select>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn ghost" onClick={onCancel}>
          Annuleren
        </button>
        <div className="spacer" />
        <button
          className="btn rubric"
          disabled={!valid}
          onClick={() =>
            onSave({
              id: initial?.id ?? 'eigen-' + Date.now().toString(36),
              title: title.trim(),
              subtitle: 'Mijn lied',
              category: 'eigen',
              key,
              meter: bpb + '/4',
              beatsPerBar: bpb,
              tempo,
              feel: bpb === 3 ? 'waltz' : 'ballad',
              chart,
            })
          }
        >
          Opslaan
        </button>
      </div>
    </div>
  );
}

export function JazzMaker() {
  const [params, setParams] = useSearchParams();
  const mySongs = useProgress((s) => s.mySongs);
  const saveSong = useProgress((s) => s.saveSong);
  const deleteSong = useProgress((s) => s.deleteSong);
  const markTask = useProgress((s) => s.markTask);
  const [editing, setEditing] = useState<SongDef | 'new' | null>(params.get('nieuw') ? 'new' : null);
  const mine = useMemo(() => mySongs.map(buildSong), [mySongs]);
  const all: Song[] = useMemo(() => [...mine, ...SONGS.filter((s) => s.category !== 'oefening')], [mine]);
  const selId = params.get('lied') ?? all[0]?.id;
  const song = all.find((s) => s.id === selId) ?? all[0];

  const select = (id: string) => setParams({ lied: id });

  const groups: [string, Song[]][] = [];
  for (const s of all) {
    const g = CATEGORY_LABEL[s.category];
    const found = groups.find((x) => x[0] === g);
    if (found) found[1].push(s);
    else groups.push([g, [s]]);
  }

  return (
    <div className="page">
      <Link to="/oefenen" className="back">
        <IconBack size={16} /> Oefenen
      </Link>
      <div className="eyebrow" style={{ marginTop: 8 }}>
        Jazz-maker
      </div>
      <h1 style={{ margin: '6px 0 4px' }}>Maak het jazzy</h1>
      <p className="display-italic muted" style={{ fontSize: '1.12rem' }}>
        Van de akkoorden uit je bundel naar jazzharmonie, in vijf niveaus, steeds passend bij de melodie.
      </p>

      {editing ? (
        <SongEditor
          initial={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSave={(s) => {
            saveSong(s);
            setEditing(null);
            select(s.id);
          }}
        />
      ) : (
        <>
          <div className="song-picker">
            {groups.map(([g, list]) => (
              <div key={g} className="song-group">
                <div className="eyebrow">{g}</div>
                <div className="chips" style={{ flexWrap: 'wrap' }}>
                  {list.map((s) => (
                    <button key={s.id} className={'chip' + (s.id === song?.id ? ' on' : '')} onClick={() => select(s.id)}>
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button className="btn small ghost" onClick={() => setEditing('new')} style={{ marginTop: 6 }}>
              + Eigen lied invoeren
            </button>
          </div>

          {song && (
            <section className="card" style={{ marginTop: 14 }} key={song.id}>
              <div className="row between">
                <div>
                  <h2>{song.title}</h2>
                  <div className="small muted">
                    {song.subtitle} · {keyLabelNl(song.keyObj)} · {song.meter}
                  </div>
                </div>
                {song.category === 'eigen' && (
                  <div className="row">
                    <button className="icon-btn" aria-label="Bewerken" onClick={() => setEditing(mySongs.find((m) => m.id === song.id)!)}>
                      <IconEdit size={18} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label="Verwijderen"
                      onClick={() => {
                        if (confirm(`"${song.title}" verwijderen?`)) {
                          deleteSong(song.id);
                          setParams({});
                        }
                      }}
                    >
                      <IconTrash size={18} />
                    </button>
                  </div>
                )}
              </div>
              {song.note && <p className="tiny muted ui" style={{ marginTop: 6 }}>{song.note}</p>}
              <hr className="rule" style={{ margin: '14px 0' }} />
              <JazzifyView song={song} initialLevel={2} />
              <button className="btn small soft" style={{ marginTop: 14 }} onClick={() => markTask('play')}>
                Gespeeld ✓ (telt voor je dagsessie)
              </button>
            </section>
          )}
        </>
      )}
    </div>
  );
}

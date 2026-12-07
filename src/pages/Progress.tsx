import { useEffect, useRef, useState } from 'react';
import { useProgress, streakOf, bestStreak, lastNDays, exportProgress, apiKeyStore, todayKey } from '../store/progress';
import { ALL_LESSONS, UNITS } from '../content/curriculum';
import { VOICING_STYLES } from '../theory/voicing';
import { setMasterVolume } from '../audio/engine';
import { IconFlame } from '../components/Icons';

const MILESTONES: { id: string; name: string; desc: string }[] = [
  { id: 'first-lesson', name: 'Eerste les', desc: 'Je eerste les afgerond.' },
  { id: 'first-jam', name: 'Eerste jam', desc: 'Een heel stuk met het trio gespeeld.' },
  { id: 'reading-perfect', name: 'Foutloos gelezen', desc: 'Een notenleesronde zonder fouten.' },
  { id: 'reading-500', name: '500 noten', desc: '500 noten goed gelezen.' },
  { id: 'streak-7', name: 'Een week lang', desc: 'Zeven dagen op rij geoefend.' },
  { id: 'streak-30', name: 'Een maand lang', desc: 'Dertig dagen op rij geoefend.' },
  ...UNITS.map((u) => ({ id: 'unit-' + u.id, name: `Hoofdstuk ${u.number}`, desc: u.title })),
];

export function Progress() {
  const st = useProgress();
  const streak = streakOf(st.days);
  const best = bestStreak(st.days);
  const days28 = lastNDays(st.days, 28);
  const totalMin = Object.values(st.days).reduce((s, d) => s + d.minutes, 0);
  const lessonsDone = ALL_LESSONS.filter((x) => st.lessons[x.lesson.id]?.done).length;
  const [key, setKey] = useState(apiKeyStore.get());
  const [keySaved, setKeySaved] = useState(false);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (streak >= 7) st.earn('streak-7');
    if (streak >= 30) st.earn('streak-30');
    if (location.hash === '#instellingen') settingsRef.current?.scrollIntoView({ behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flash = (t: string) => {
    setToast(t);
    window.setTimeout(() => setToast(''), 2200);
  };

  // leesstatistiek: moeilijkste noten
  const hard = Object.entries(st.reading.stats)
    .filter(([, v]) => v.seen >= 3)
    .map(([k, v]) => ({ k, acc: v.correct / v.seen, ms: v.totalMs / v.seen }))
    .sort((a, b) => a.acc - b.acc || b.ms - a.ms)
    .slice(0, 6);
  const lastSessions = st.reading.sessions.slice(-12);
  const maxMs = Math.max(3000, ...lastSessions.map((s) => s.avgMs));

  return (
    <div className="page">
      <div className="eyebrow">Voortgang</div>
      <h1 style={{ margin: '6px 0 14px' }}>Jouw voortgang</h1>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-num">
            <IconFlame size={20} /> {streak}
          </span>
          <span className="stat-lbl">dagen op rij</span>
        </div>
        <div className="stat">
          <span className="stat-num">{best}</span>
          <span className="stat-lbl">langste reeks</span>
        </div>
        <div className="stat">
          <span className="stat-num">{Math.round(totalMin)}</span>
          <span className="stat-lbl">minuten totaal</span>
        </div>
        <div className="stat">
          <span className="stat-num">
            {lessonsDone}/{ALL_LESSONS.length}
          </span>
          <span className="stat-lbl">lessen</span>
        </div>
      </div>

      <section className="card">
        <h3>Laatste vier weken</h3>
        <div className="heat">
          {days28.map((d) => {
            const m = d.log?.minutes ?? 0;
            const lvl = m === 0 ? 0 : m < 5 ? 1 : m < st.settings.dailyMinutes ? 2 : 3;
            return <span key={d.key} className={'heat-cell l' + lvl + (d.key === todayKey() ? ' today' : '')} title={`${d.key}: ${Math.round(m)} min`} />;
          })}
        </div>
        <div className="tiny muted ui" style={{ marginTop: 6 }}>
          Lichter = korter geoefend, donkerder = dagdoel gehaald.
        </div>
      </section>

      <section className="card">
        <h3>Notenlezen</h3>
        {lastSessions.length === 0 ? (
          <p className="small muted">Nog geen rondes gespeeld.</p>
        ) : (
          <>
            <p className="small muted">Gemiddelde tijd per noot, laatste {lastSessions.length} rondes. Lager is sneller.</p>
            <div className="bars">
              {lastSessions.map((s, i) => (
                <div key={i} className="bar-col" title={`${(s.avgMs / 1000).toFixed(1)}s · ${s.correct}/${s.total}`}>
                  <div style={{ height: `${(s.avgMs / maxMs) * 100}%` }} />
                  <span>{(s.avgMs / 1000).toFixed(1)}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {hard.length > 0 && (
          <>
            <div className="eyebrow" style={{ marginTop: 12 }}>
              Lastigste noten
            </div>
            <div className="chips" style={{ flexWrap: 'wrap', marginTop: 6 }}>
              {hard.map((h) => (
                <span key={h.k} className="badge">
                  {h.k.replace('treble:', '𝄞 ').replace('bass:', '𝄢 ').replace('chord:', '')} · {Math.round(h.acc * 100)}%
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h3>Mijlpalen</h3>
        <div className="milestones">
          {MILESTONES.map((m) => {
            const got = st.milestones[m.id];
            return (
              <div key={m.id} className={'milestone' + (got ? ' got' : '')}>
                <span className="ms-seal">{got ? '❦' : '·'}</span>
                <span>
                  <strong>{m.name}</strong>
                  <span className="tiny muted">{m.desc}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card" id="instellingen" ref={settingsRef}>
        <h2>Instellingen</h2>
        <label className="lbl" style={{ marginTop: 12 }}>
          Dagdoel: {st.settings.dailyMinutes} minuten
        </label>
        <input type="range" min={5} max={30} step={1} value={st.settings.dailyMinutes} onChange={(e) => st.setSetting('dailyMinutes', +e.target.value)} />

        <label className="lbl" style={{ marginTop: 12 }}>
          Labels op de toetsen
        </label>
        <div className="row">
          <button className={'chip' + (st.settings.labels ? ' on' : '')} onClick={() => st.setSetting('labels', true)}>
            Intervallen (1, 3, 5, 7)
          </button>
          <button className={'chip' + (!st.settings.labels ? ' on' : '')} onClick={() => st.setSetting('labels', false)}>
            Notennamen
          </button>
        </div>

        <label className="lbl" style={{ marginTop: 12 }}>
          Standaard voicing bij meespelen
        </label>
        <div className="chips" style={{ flexWrap: 'wrap' }}>
          {VOICING_STYLES.map((v) => (
            <button key={v.id} className={'chip' + (st.settings.voicingStyle === v.id ? ' on' : '')} onClick={() => st.setSetting('voicingStyle', v.id)}>
              {v.name}
            </button>
          ))}
        </div>

        <label className="lbl" style={{ marginTop: 12 }}>
          Volume
        </label>
        <input
          type="range"
          min={-24}
          max={4}
          value={st.settings.volume}
          onChange={(e) => {
            st.setSetting('volume', +e.target.value);
            setMasterVolume(+e.target.value);
          }}
        />

        <hr className="rule" />
        <h3>Claude voor pdf-bladmuziek</h3>
        <p className="small">
          Voor het omzetten van pdf's gebruikt de app je <strong>eigen Anthropic API-sleutel</strong>. Die blijft alleen op deze telefoon bewaard en gaat rechtstreeks naar Anthropic. Zo kan niemand anders via deze openbare website jouw tegoed gebruiken.
        </p>
        <ol className="small muted" style={{ paddingLeft: '1.2em' }}>
          <li>
            Ga naar <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">console.anthropic.com</a> en log in.
          </li>
          <li>Zet wat tegoed op je account (Billing), bijvoorbeeld \.</li>
          <li>Maak een sleutel aan (Create Key) en plak hem hieronder.</li>
        </ol>
        <input
          className="field"
          type="password"
          autoComplete="off"
          placeholder="sk-ant-…"
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            setKeySaved(false);
          }}
        />
        <div className="row" style={{ marginTop: 8 }}>
          <button
            className="btn small"
            onClick={() => {
              apiKeyStore.set(key);
              setKeySaved(true);
            }}
          >
            Bewaren
          </button>
          {apiKeyStore.get() && (
            <button
              className="btn small ghost"
              onClick={() => {
                apiKeyStore.set('');
                setKey('');
              }}
            >
              Verwijderen
            </button>
          )}
          {keySaved && <span className="tiny ui rubric">Bewaard ✓</span>}
        </div>

        <hr className="rule" />
        <h3>Back-up</h3>
        <p className="small muted">Je voortgang staat alleen op dit apparaat. Maak af en toe een back-up, of zet hem over naar een ander apparaat.</p>
        <div className="row wrap">
          <button
            className="btn small"
            onClick={() => {
              const blob = new Blob([exportProgress()], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `jazzkeys-voortgang-${todayKey()}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            Exporteren
          </button>
          <button className="btn small ghost" onClick={() => fileRef.current?.click()}>
            Importeren
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const ok = st.importData(await f.text());
              flash(ok ? 'Voortgang geïmporteerd' : 'Dit bestand is geen JazzKeys-back-up');
              e.target.value = '';
            }}
          />
          <button
            className="btn small ghost"
            onClick={() => {
              if (confirm('Weet je zeker dat je alle voortgang wilt wissen? Dit kan niet ongedaan worden.')) {
                st.resetAll();
                flash('Alles gewist');
              }
            }}
          >
            Alles wissen
          </button>
        </div>
      </section>

      <p className="tiny muted ui center" style={{ marginTop: 18 }}>
        Pianoklank: Salamander Grand Piano (Alexander Holm, CC-BY 3.0)
      </p>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listScores, saveScore, deleteScore } from '../sheet/library';
import { demoScores } from '../sheet/demos';
import type { Score } from '../sheet/model';
import { parseMusicXML, unzipMXL } from '../sheet/musicxml';
import { parseMidiFile } from '../sheet/midi';
import { renderPdf, transcribePdf, costUsd, type PdfProgress } from '../sheet/pdfai';
import { apiKeyStore } from '../store/progress';
import { IconTrash, IconUpload, IconSparkle } from '../components/Icons';

const SOURCE_LABEL: Record<Score['source'], string> = { demo: 'Voorbeeld', musicxml: 'MusicXML', midi: 'MIDI', pdf: 'PDF · AI' };

export function Library() {
  const nav = useNavigate();
  const [mine, setMine] = useState<Score[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<{ name: string; pages: { jpeg: string; thumb: string }[] } | null>(null);
  const [progress, setProgress] = useState<PdfProgress | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasKey = !!apiKeyStore.get();

  useEffect(() => {
    void listScores().then(setMine);
  }, []);

  const onFile = async (f: File) => {
    setError(null);
    const name = f.name;
    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    try {
      if (ext === 'pdf') {
        setBusy("Pagina's voorbereiden…");
        const buf = await f.arrayBuffer();
        const pages = await renderPdf(buf, (i, n) => setBusy(`Pagina ${i} van ${n} voorbereiden…`));
        setBusy(null);
        setPdf({ name, pages });
        return;
      }
      setBusy('Inlezen…');
      let score: Score;
      if (ext === 'mid' || ext === 'midi') score = parseMidiFile(await f.arrayBuffer(), name);
      else if (ext === 'mxl') score = parseMusicXML(unzipMXL(await f.arrayBuffer()), name.replace(/\.mxl$/i, ''));
      else if (ext === 'xml' || ext === 'musicxml') score = parseMusicXML(await f.text(), name.replace(/\.(musicxml|xml)$/i, ''));
      else throw new Error('Kies een .pdf, .musicxml, .xml, .mxl of .mid bestand.');
      if (!score.notes.length) throw new Error('Er zijn geen noten gevonden in dit bestand.');
      await saveScore(score);
      nav(`/bladmuziek/${score.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const runAi = async () => {
    if (!pdf) return;
    const key = apiKeyStore.get();
    if (!key) {
      setError('Stel eerst je eigen Anthropic API-sleutel in bij Voortgang → Instellingen.');
      return;
    }
    setError(null);
    abortRef.current = new AbortController();
    try {
      const { score, remarks, usage } = await transcribePdf(pdf.pages, key, pdf.name, setProgress, abortRef.current.signal);
      score.note = [remarks.join(' '), `Omgezet door Claude; kosten ongeveer $${costUsd(usage).toFixed(2)}.`].filter(Boolean).join(' ');
      await saveScore(score);
      setPdf(null);
      setProgress(null);
      nav(`/bladmuziek/${score.id}`);
    } catch (e) {
      setProgress(null);
      const msg = e instanceof Error ? e.message : String(e);
      if (/401|authentication|invalid x-api-key/i.test(msg)) setError('De API-sleutel werd niet geaccepteerd. Controleer hem bij Instellingen.');
      else if (/abort/i.test(msg)) setError('Gestopt.');
      else setError(msg);
    }
  };

  const demos = demoScores();

  return (
    <div className="page">
      <div className="eyebrow">Bladmuziek</div>
      <h1 style={{ margin: '6px 0 4px' }}>Pianosimulator</h1>
      <p className="display-italic muted" style={{ fontSize: '1.12rem' }}>
        Laad bladmuziek en zie precies wanneer je welke toets speelt, in je eigen tempo.
      </p>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.musicxml,.xml,.mxl,.mid,.midi,application/pdf"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onFile(f);
          e.target.value = '';
        }}
      />

      {!pdf && (
        <button className="btn rubric block" style={{ marginTop: 12 }} onClick={() => fileRef.current?.click()} disabled={!!busy}>
          <IconUpload size={18} /> {busy ?? 'Bladmuziek openen'}
        </button>
      )}
      <p className="tiny muted ui center" style={{ marginTop: 8 }}>
        PDF (wordt door Claude gelezen) · MusicXML / .mxl (exacter, uit MuseScore of de webwinkel) · MIDI
      </p>

      {error && <div className="feedback bad" style={{ marginTop: 10 }}>{error}</div>}

      {pdf && (
        <section className="card rise" style={{ marginTop: 14 }}>
          <div className="row between">
            <h3 style={{ margin: 0 }}>{pdf.name}</h3>
            <span className="badge">{pdf.pages.length} {pdf.pages.length === 1 ? 'pagina' : "pagina's"}</span>
          </div>
          <div className="thumbs">
            {pdf.pages.map((p, i) => (
              <img key={i} src={p.thumb} alt={`Pagina ${i + 1}`} className={progress && progress.page === i + 1 && progress.phase === 'ai' ? 'active' : ''} />
            ))}
          </div>
          {progress ? (
            <div>
              <div className="progress" style={{ margin: '10px 0 6px' }}>
                <div style={{ width: `${((progress.page - 1 + Math.min(0.95, (progress.chars ?? 0) / 9000)) / progress.pages) * 100}%` }} />
              </div>
              <p className="small muted ui">
                <IconSparkle size={14} /> Claude leest pagina {progress.page} van {progress.pages}
                <span className="loading-dots" /> {progress.measures ? `(${progress.measures} maten klaar)` : ''}
              </p>
              <button className="btn small ghost" onClick={() => abortRef.current?.abort()}>
                Stoppen
              </button>
            </div>
          ) : (
            <>
              <p className="small" style={{ marginTop: 10 }}>
                Claude bekijkt elke pagina en schrijft de noten uit. Dat duurt ongeveer een halve tot twee minuten per pagina en kost ongeveer{' '}
                <strong>€0,10 – €0,40 per pagina</strong> van je eigen Anthropic-tegoed. Controleer het resultaat daarna even. Bij drukke partituren kan Claude een noot missen, die je in de simulator kunt verbeteren.
              </p>
              {!hasKey && (
                <div className="feedback info" style={{ marginBottom: 10 }}>
                  Je hebt nog geen API-sleutel ingesteld. <Link to="/voortgang#instellingen">Stel hem in</Link> en kom dan terug.
                </div>
              )}
              <div className="row">
                <button className="btn ghost" onClick={() => setPdf(null)}>
                  Annuleren
                </button>
                <div className="spacer" />
                <button className="btn rubric" onClick={() => void runAi()} disabled={!hasKey}>
                  <IconSparkle size={16} /> Omzetten met Claude
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {mine.length > 0 && (
        <>
          <h2 style={{ marginTop: 26 }}>Mijn bladmuziek</h2>
          <div className="score-list">
            {mine.map((s) => (
              <div key={s.id} className="score-row">
                <Link to={`/bladmuziek/${s.id}`} className="score-main">
                  <strong>{s.title}</strong>
                  <span className="small muted">
                    {SOURCE_LABEL[s.source]} · {s.bars} maten · {s.timeSig}
                  </span>
                </Link>
                <button
                  className="icon-btn"
                  aria-label="Verwijderen"
                  onClick={async () => {
                    if (!confirm(`"${s.title}" verwijderen?`)) return;
                    await deleteScore(s.id);
                    setMine(await listScores());
                  }}
                >
                  <IconTrash size={18} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 style={{ marginTop: 26 }}>Voorbeelden</h2>
      <p className="small muted">Uit het publieke domein: eerst eenvoudig (melodie + bastoon), daarna jazzy (melodie + shell-voicings).</p>
      <div className="score-list">
        {demos.map((s) => (
          <Link key={s.id} to={`/bladmuziek/${s.id}`} className="score-row score-main">
            <strong>{s.title}</strong>
            <span className="small muted">
              {s.composer} · {s.bars} maten
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

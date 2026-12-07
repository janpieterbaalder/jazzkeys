import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { findLesson, lessonAfter } from '../content/curriculum';
import { GATED, StepView } from './lesson/Steps';
import { useProgress } from '../store/progress';
import { IconClose, IconNext } from '../components/Icons';
import { cancelScheduled } from '../lib/music';

export function LessonPlayer() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const found = findLesson(id);
  const completeLesson = useProgress((s) => s.completeLesson);
  const markTask = useProgress((s) => s.markTask);
  const earn = useProgress((s) => s.earn);
  const [i, setI] = useState(0);
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [score, setScore] = useState({ first: 0, total: 0 });
  const [finished, setFinished] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    setI(0);
    doneRef.current = new Set();
    setDoneSteps(new Set());
    setScore({ first: 0, total: 0 });
    setFinished(false);
  }, [id]);

  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return () => cancelScheduled();
  }, [i, finished]);

  if (!found) {
    return (
      <div className="page">
        <p>Deze les bestaat niet (meer).</p>
        <Link to="/leerpad">Naar het leerpad</Link>
      </div>
    );
  }
  const { lesson, unit } = found;
  const step = lesson.steps[i];
  const gated = GATED.includes(step.kind);
  const canGo = !gated || doneSteps.has(i);

  const onDone = (firstTry?: boolean) => {
    if (doneRef.current.has(i)) return;
    doneRef.current.add(i);
    setDoneSteps(new Set(doneRef.current));
    if (gated) setScore((s) => ({ first: s.first + (firstTry ? 1 : 0), total: s.total + 1 }));
  };

  const next = () => {
    if (i < lesson.steps.length - 1) setI(i + 1);
    else {
      const sc = score.total ? score.first / score.total : 1;
      completeLesson(lesson.id, sc);
      markTask('lesson');
      earn('first-lesson');
      if (unit.lessons.every((l) => l.id === lesson.id || useProgress.getState().lessons[l.id]?.done)) earn('unit-' + unit.id);
      setFinished(true);
    }
  };

  const after = lessonAfter(lesson.id);

  if (finished) {
    const pct = score.total ? Math.round((score.first / score.total) * 100) : null;
    return (
      <div className="page lesson-page" ref={topRef}>
        <div className="lesson-done rise">
          <div className="fleuron">❦</div>
          <div className="eyebrow center">Les voltooid</div>
          <h1 className="center" style={{ margin: '8px 0 6px' }}>
            {lesson.title}
          </h1>
          {pct !== null && (
            <p className="center muted">
              {score.first} van de {score.total} vragen in één keer goed ({pct}%).
            </p>
          )}
          <div className="stack" style={{ marginTop: 24 }}>
            {after && (
              <Link className="btn rubric block" to={`/les/${after.lesson.id}`}>
                Volgende: {after.lesson.title} <IconNext size={18} />
              </Link>
            )}
            <Link className="btn ghost block" to="/">
              Terug naar vandaag
            </Link>
            <Link className="btn soft block" to="/leerpad">
              Leerpad
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page lesson-page" ref={topRef}>
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Sluiten">
          <IconClose size={18} />
        </button>
        <div className="lesson-progress">
          {lesson.steps.map((_, k) => (
            <span key={k} className={k < i ? 'done' : k === i ? 'cur' : ''} />
          ))}
        </div>
        <span className="ui tiny muted">
          {i + 1}/{lesson.steps.length}
        </span>
      </div>
      {i === 0 && (
        <div className="lesson-head rise">
          <div className="eyebrow">
            Hoofdstuk {unit.number} · {unit.title}
          </div>
          <h1>{lesson.title}</h1>
          <p className="display-italic muted" style={{ fontSize: '1.15rem', margin: '4px 0 0' }}>
            {lesson.subtitle}
          </p>
          <hr className="rule" />
        </div>
      )}
      <StepView key={lesson.id + ':' + i} step={step} onDone={onDone} />
      <div className="sticky-actions row">
        {i > 0 && (
          <button className="btn ghost" onClick={() => setI(i - 1)}>
            Terug
          </button>
        )}
        <button className={'btn block ' + (canGo ? 'rubric' : '')} onClick={next} disabled={!canGo}>
          {i === lesson.steps.length - 1 ? 'Les afronden' : canGo ? 'Verder' : 'Beantwoord eerst de vraag'}
        </button>
      </div>
    </div>
  );
}

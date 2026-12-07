import { Link } from 'react-router-dom';
import { UNITS, nextLesson, unitProgress } from '../content/curriculum';
import { useProgress } from '../store/progress';
import { IconCheck } from '../components/Icons';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function Path() {
  const lessons = useProgress((s) => s.lessons);
  const nxt = nextLesson(lessons);
  return (
    <div className="page">
      <div className="eyebrow">Leerpad</div>
      <h1 style={{ margin: '6px 0 4px' }}>Van liedbegeleiding naar jazz</h1>
      <p className="display-italic muted" style={{ fontSize: '1.15rem' }}>
        Tien hoofdstukken, steeds een stapje verder. Theorie en spelen wisselen elkaar af.
      </p>
      <hr className="rule" />
      {UNITS.map((u) => {
        const p = unitProgress(u, lessons);
        return (
          <section key={u.id} className="unit">
            <div className="unit-head">
              <span className="unit-roman">{ROMAN[u.number - 1]}</span>
              <div style={{ flex: 1 }}>
                <h2>{u.title}</h2>
                <div className="small muted">{u.subtitle}</div>
              </div>
              <span className="badge">
                {p.n}/{p.total}
              </span>
            </div>
            <div className="unit-lessons">
              {u.lessons.map((l) => {
                const done = lessons[l.id]?.done;
                const isNext = nxt.lesson.id === l.id && !done;
                return (
                  <Link key={l.id} to={`/les/${l.id}`} className={'lesson-row' + (done ? ' done' : '') + (isNext ? ' next' : '')}>
                    <span className="lesson-dot">{done ? <IconCheck size={14} /> : null}</span>
                    <span className="lesson-text">
                      <strong>{l.title}</strong>
                      <span className="small muted">{l.subtitle}</span>
                    </span>
                    {isNext ? <span className="badge next-badge">Volgende</span> : <span className="tiny muted ui">{l.minutes} min</span>}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      <div className="fleuron">❦</div>
    </div>
  );
}

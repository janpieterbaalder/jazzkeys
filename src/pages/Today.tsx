import { Link } from 'react-router-dom';
import { useProgress, streakOf, lastNDays, todayKey, bestStreak, type TaskId } from '../store/progress';
import { nextLesson, ALL_LESSONS } from '../content/curriculum';
import { ProgressRing } from '../components/ProgressRing';
import { IconCheck, IconFlame, IconSettings } from '../components/Icons';
import { tipOfDay } from '../content/tips';

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return 'Goedenacht';
  if (h < 12) return 'Goedemorgen';
  if (h < 18) return 'Goedemiddag';
  return 'Goedenavond';
}

const DATE_FMT = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });

export function Today() {
  const days = useProgress((s) => s.days);
  const lessons = useProgress((s) => s.lessons);
  const dailyMinutes = useProgress((s) => s.settings.dailyMinutes);
  const reading = useProgress((s) => s.reading);
  const today = days[todayKey()] ?? { tasks: {}, minutes: 0 };
  const streak = streakOf(days);
  const best = bestStreak(days);
  const nxt = nextLesson(lessons);
  const doneCount = ALL_LESSONS.filter((x) => lessons[x.lesson.id]?.done).length;
  const week = lastNDays(days, 7);
  const allDone = (['warmup', 'lesson', 'reading', 'play'] as TaskId[]).every((t) => today.tasks[t]);

  const tasks: { id: TaskId; title: string; sub: string; to: string; min: number }[] = [
    { id: 'warmup', title: 'Opwarmen', sub: 'Akkoord en toonladder van de dag', to: '/opwarmen', min: 2 },
    { id: 'lesson', title: 'Les', sub: nxt.lesson.title, to: `/les/${nxt.lesson.id}`, min: nxt.lesson.minutes },
    { id: 'reading', title: 'Notenlezen', sub: `Niveau ${reading.level} · 20 noten`, to: '/notenlezen', min: 3 },
    { id: 'play', title: 'Spelen', sub: 'Meespelen met het trio', to: '/meespelen', min: 3 },
  ];

  return (
    <div className="page">
      <div className="topbar">
        <Link to="/" className="brand">
          Jazz<em>Keys</em>
        </Link>
        <Link to="/voortgang" className="icon-btn" aria-label="Instellingen en voortgang">
          <IconSettings size={20} />
        </Link>
      </div>

      <div className="today-hero rise">
        <div>
          <div className="eyebrow">{DATE_FMT.format(new Date())}</div>
          <h1 style={{ marginTop: 6 }}>{greeting()}.</h1>
          <p className="display-italic muted" style={{ fontSize: '1.2rem', margin: '6px 0 0' }}>
            {allDone ? 'Je dagsessie zit erop. Mooi gespeeld.' : today.minutes > 0 ? 'Fijn dat je er weer bent. Nog even doorspelen?' : 'Tien minuten, één stap verder.'}
          </p>
        </div>
        <ProgressRing value={today.minutes / dailyMinutes} size={92}>
          <div className="ring-num">{Math.round(today.minutes)}</div>
          <div className="ring-lbl">van {dailyMinutes} min</div>
        </ProgressRing>
      </div>

      <div className="streak-row ui rise">
        <span className="streak">
          <IconFlame size={18} /> {streak} {streak === 1 ? 'dag' : 'dagen'} op rij
        </span>
        <div className="week-dots">
          {week.map((d) => (
            <span key={d.key} className={'wd' + (d.log && Object.values(d.log.tasks).some(Boolean) ? ' on' : '') + (d.key === todayKey() ? ' today' : '')}>
              <i />
              {d.label}
            </span>
          ))}
        </div>
      </div>

      <section className="card session-card rise">
        <div className="row between">
          <h2>Dagsessie</h2>
          <span className="badge">± {dailyMinutes} min</span>
        </div>
        <div className="task-list">
          {tasks.map((t, n) => {
            const done = !!today.tasks[t.id];
            return (
              <Link key={t.id} to={t.to} className={'task' + (done ? ' done' : '')}>
                <span className="task-no">{done ? <IconCheck size={16} /> : n + 1}</span>
                <span className="task-text">
                  <strong>{t.title}</strong>
                  <span className="small muted">{t.sub}</span>
                </span>
                <span className="tiny muted ui">{t.min} min</span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid2" style={{ marginTop: 14 }}>
        <Link to="/jazzmaker" className="card link tight feature">
          <div className="eyebrow">Jazz-maker</div>
          <div className="feature-title">Maak je lied jazzy</div>
          <div className="tiny muted ui">Psalmen, gezangen, Opwekking…</div>
        </Link>
        <Link to="/bladmuziek" className="card link tight feature">
          <div className="eyebrow">Bladmuziek</div>
          <div className="feature-title">Pianosimulator</div>
          <div className="tiny muted ui">Van pdf naar vallende noten</div>
        </Link>
      </div>

      <div className="card tip-card rise" style={{ marginTop: 14 }}>
        <div className="eyebrow">Jazzweetje</div>
        <p className="display-italic" style={{ fontSize: '1.18rem', margin: '6px 0 0', lineHeight: 1.35 }}>
          “{tipOfDay()}”
        </p>
      </div>

      <p className="tiny muted ui center" style={{ marginTop: 18 }}>
        {doneCount} van {ALL_LESSONS.length} lessen voltooid · langste reeks {best} {best === 1 ? 'dag' : 'dagen'}
      </p>
    </div>
  );
}

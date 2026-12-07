import { Link } from 'react-router-dom';
import { useProgress } from '../store/progress';

const ITEMS = [
  { to: '/notenlezen', eyebrow: 'Lezen', title: 'Notenlezen-trainer', desc: 'Ankernoten, hulplijnen, voortekens en akkoorden. Getimed, en hij onthoudt welke noten je lastig vindt.' },
  { to: '/jazzmaker', eyebrow: 'Herharmoniseren', title: 'Jazz-maker', desc: 'Maak elk lied stap voor stap jazzy, met uitleg waarom het nog bij de melodie past.' },
  { to: '/meespelen', eyebrow: 'Samenspel', title: 'Meespelen met het trio', desc: 'Bas en drums spelen mee in swing, ballad of bossa. Jij speelt de akkoorden of improviseert.' },
  { to: '/akkoorden', eyebrow: 'Naslag', title: 'Akkoorden & toonladders', desc: 'Elk akkoord in elke voicing, alle jazztoonladders en de kwintencirkel.' },
];

export function Practice() {
  const reading = useProgress((s) => s.reading);
  return (
    <div className="page">
      <div className="eyebrow">Oefenen</div>
      <h1 style={{ margin: '6px 0 4px' }}>De oefenruimte</h1>
      <p className="display-italic muted" style={{ fontSize: '1.15rem' }}>
        Vrij spelen, op je eigen tempo.
      </p>
      <hr className="rule" />
      <div className="stack">
        {ITEMS.map((it) => (
          <Link key={it.to} to={it.to} className="card link practice-card">
            <div className="eyebrow">{it.eyebrow}</div>
            <h2 style={{ margin: '4px 0 6px' }}>{it.title}</h2>
            <p className="small muted" style={{ margin: 0 }}>
              {it.desc}
            </p>
            {it.to === '/notenlezen' && reading.totalCorrect > 0 && (
              <div className="tiny ui rubric" style={{ marginTop: 8 }}>
                Niveau {reading.level} · {reading.totalCorrect} noten goed gelezen
              </div>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

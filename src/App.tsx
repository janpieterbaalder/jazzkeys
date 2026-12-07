import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Today } from './pages/Today';
import { Path } from './pages/Path';
import { Practice } from './pages/Practice';

const LessonPlayer = lazy(() => import('./pages/LessonPlayer').then((m) => ({ default: m.LessonPlayer })));
const Reading = lazy(() => import('./pages/Reading').then((m) => ({ default: m.Reading })));
const Chords = lazy(() => import('./pages/Chords').then((m) => ({ default: m.Chords })));
const JazzMaker = lazy(() => import('./pages/JazzMaker').then((m) => ({ default: m.JazzMaker })));
const Jam = lazy(() => import('./pages/Jam').then((m) => ({ default: m.Jam })));
const Library = lazy(() => import('./pages/Library').then((m) => ({ default: m.Library })));
const Simulator = lazy(() => import('./pages/Simulator').then((m) => ({ default: m.Simulator })));
const Progress = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Progress })));
const Warmup = lazy(() => import('./pages/Warmup').then((m) => ({ default: m.Warmup })));

function Loading() {
  return (
    <main className="page">
      <p className="muted" style={{ textAlign: 'center', marginTop: 60 }}>
        Even laden…
      </p>
    </main>
  );
}
import { IconPath, IconPractice, IconSheet, IconStats, IconToday } from './components/Icons';
import { AudioGate } from './components/AudioStatus';
import { useProgress } from './store/progress';
import { setMasterVolume, getAudioState } from './audio/engine';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Nav() {
  const items = [
    { to: '/', label: 'Vandaag', icon: <IconToday />, end: true },
    { to: '/leerpad', label: 'Leerpad', icon: <IconPath /> },
    { to: '/oefenen', label: 'Oefenen', icon: <IconPractice /> },
    { to: '/bladmuziek', label: 'Bladmuziek', icon: <IconSheet /> },
    { to: '/voortgang', label: 'Voortgang', icon: <IconStats /> },
  ];
  return (
    <nav className="bottom-nav" aria-label="Hoofdmenu">
      <div className="inner">
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            {it.icon}
            <span>{it.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function VolumeSync() {
  const vol = useProgress((s) => s.settings.volume);
  useEffect(() => {
    if (getAudioState() !== 'idle') setMasterVolume(vol);
  }, [vol]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollTop />
      <VolumeSync />
      <div className="app">
        <AudioGate />
        <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/leerpad" element={<Path />} />
          <Route path="/les/:id" element={<LessonPlayer />} />
          <Route path="/opwarmen" element={<Warmup />} />
          <Route path="/oefenen" element={<Practice />} />
          <Route path="/notenlezen" element={<Reading />} />
          <Route path="/akkoorden" element={<Chords />} />
          <Route path="/jazzmaker" element={<JazzMaker />} />
          <Route path="/meespelen" element={<Jam />} />
          <Route path="/bladmuziek" element={<Library />} />
          <Route path="/bladmuziek/:id" element={<Simulator />} />
          <Route path="/voortgang" element={<Progress />} />
          <Route path="*" element={<Today />} />
        </Routes>
        </Suspense>
      </div>
      <Nav />
    </BrowserRouter>
  );
}

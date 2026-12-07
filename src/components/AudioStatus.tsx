import { useEffect, useState } from 'react';
import { getAudioState, initAudio, onAudioState, type AudioState } from '../audio/engine';

export function useAudioState(): AudioState {
  const [s, setS] = useState<AudioState>(getAudioState());
  useEffect(() => onAudioState(setS), []);
  return s;
}

/** Klein balkje bovenaan: tik om geluid aan te zetten (iOS vereist een tik). */
export function AudioGate() {
  const s = useAudioState();
  if (s === 'ready' || s === 'fallback') return null;
  return (
    <button className="audio-gate ui" onClick={() => void initAudio()}>
      {s === 'loading' ? (
        <span className="loading-dots">Pianoklank laden</span>
      ) : (
        <>
          <span aria-hidden>♪</span> Tik hier om het geluid aan te zetten
        </>
      )}
    </button>
  );
}

import { getSong } from '../theory/songs';
import { jazzify } from '../theory/jazzify';
import { voiceProgression } from '../theory/voicing';
import { keyFifths } from '../theory/notes';
import { chordSymbol } from '../theory/chords';
import { finalizeScore, type Score, type ScoreNote } from './model';
import { scoreToMusicXML } from './musicxml';

let cache: Score[] | null = null;

function fromSong(id: string, level: number | null): Score | null {
  const song = getSong(id);
  if (!song || !song.melodyNotes.length) return null;
  const shift = song.pickupBeats ? song.beatsPerBar : 0;
  const notes: Omit<ScoreNote, 'id'>[] = [];
  for (const n of song.melodyNotes) if (n.midi !== null) notes.push({ midi: n.midi, start: n.start + shift, dur: n.beats, hand: 'R' });
  const chords = level === null ? song.chords : jazzify(song, level);
  if (level === null) {
    // eenvoudig: grondtoon (of basnoot) in de linkerhand
    const vs = voiceProgression(
      chords.map((c) => c.chord),
      'triad',
    );
    chords.forEach((c, i) => notes.push({ midi: vs[i].lh[0], start: c.start + shift, dur: c.beats, hand: 'L' }));
  } else {
    const vs = voiceProgression(
      chords.map((c) => c.chord),
      'twoHand',
    );
    chords.forEach((c, i) => vs[i].lh.forEach((m) => notes.push({ midi: m, start: c.start + shift, dur: c.beats, hand: 'L' })));
  }
  const s = finalizeScore({
    id: `demo-${id}-${level ?? 'basis'}`,
    title: song.title + (level === null ? '' : ' (jazzy)'),
    composer: song.subtitle,
    source: 'demo',
    bpm: song.tempo,
    beatsPerBar: song.beatsPerBar,
    timeSig: song.meter,
    keyFifths: keyFifths(song.keyObj),
    notes,
    chords: chords.map((c) => ({ start: c.start + shift, symbol: chordSymbol(c.chord) })),
    createdAt: 0,
    note: level === null ? 'Melodie rechts, bastoon links.' : 'Melodie rechts, shell-voicing (1–7) links, uit de Jazz-maker niveau ' + level + '.',
  });
  s.musicxml = scoreToMusicXML(s);
  return s;
}

export function demoScores(): Score[] {
  if (cache) return cache;
  const ids = ['psalm-134', 'amazing-grace', 'stille-nacht'];
  cache = ids.flatMap((id) => [fromSong(id, null), fromSong(id, 2)]).filter(Boolean) as Score[];
  return cache;
}

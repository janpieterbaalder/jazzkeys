import { iv, pcOf, transpose, type Spelled, mod } from './notes';

export interface ScaleType {
  id: string;
  name: string;
  codes: string[];
  use: string;
}

export const SCALES: Record<string, ScaleType> = {
  major: { id: 'major', name: 'Majeur (ionisch)', codes: ['1', '2', '3', '4', '5', '6', '7'], use: 'Over maj7- en 6-akkoorden; de basis van alles.' },
  minor: { id: 'minor', name: 'Natuurlijk mineur (eolisch)', codes: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], use: 'Over het mineur-tonica akkoord.' },
  dorian: { id: 'dorian', name: 'Dorisch', codes: ['1', '2', 'b3', '4', '5', '6', 'b7'], use: 'Dé jazz-mineurtoonladder: over m7 (de ii van ii–V–I).' },
  mixolydian: { id: 'mixolydian', name: 'Mixolydisch', codes: ['1', '2', '3', '4', '5', '6', 'b7'], use: 'Over dominant-7-akkoorden (de V).' },
  lydian: { id: 'lydian', name: 'Lydisch', codes: ['1', '2', '3', '#4', '5', '6', '7'], use: 'Over maj7♯11: modern en open.' },
  blues: { id: 'blues', name: 'Bluestoonladder', codes: ['1', 'b3', '4', 'b5', '5', 'b7'], use: 'Over een hele blues; de ♭5 is de "blue note".' },
  minorPent: { id: 'minorPent', name: 'Mineur pentatonisch', codes: ['1', 'b3', '4', '5', 'b7'], use: 'Vijf tonen die bijna altijd goed klinken over mineur en blues.' },
  majorPent: { id: 'majorPent', name: 'Majeur pentatonisch', codes: ['1', '2', '3', '5', '6'], use: 'Vrolijk en zingend; perfect om lofprijzingsliederen te versieren.' },
  majorBlues: { id: 'majorBlues', name: 'Majeur blues', codes: ['1', '2', 'b3', '3', '5', '6'], use: 'Gospelachtig: de ♭3 glijdt naar de 3.' },
  bebopDom: { id: 'bebopDom', name: 'Bebop dominant', codes: ['1', '2', '3', '4', '5', '6', 'b7', '7'], use: 'Mixolydisch + doorgangstoon 7: akkoordtonen vallen op de tel.' },
  harmonicMinor: { id: 'harmonicMinor', name: 'Harmonisch mineur', codes: ['1', '2', 'b3', '4', '5', 'b6', '7'], use: 'Over mineur ii–V–i; geeft het V7♭9-gevoel.' },
  melodicMinor: { id: 'melodicMinor', name: 'Melodisch mineur', codes: ['1', '2', 'b3', '4', '5', '6', '7'], use: 'Over m(maj7) en m6: de "jazz-mineur".' },
  altered: { id: 'altered', name: 'Gealtereerd', codes: ['1', 'b2', '#2', '3', '#4', 'b6', 'b7'], use: 'Over 7alt: alle spanningen tegelijk.' },
  wholeTone: { id: 'wholeTone', name: 'Heletoons', codes: ['1', '2', '3', '#4', '#5', 'b7'], use: 'Over 7♯5: zwevend, als een droomscène.' },
  diminished: { id: 'diminished', name: 'Verminderd (halve–hele)', codes: ['1', 'b2', '#2', '3', '#4', '5', '6', 'b7'], use: 'Over 7♭9: symmetrisch en spannend.' },
};

export function scaleNotes(root: Spelled, scaleId: string): Spelled[] {
  return SCALES[scaleId].codes.map((c) => transpose(root, iv(c)));
}

/** MIDI-noten van een toonladder over één octaaf (+ grondtoon bovenaan). */
export function scaleMidis(root: Spelled, scaleId: string, startMidi = 60): number[] {
  const rootPc = pcOf(root);
  const start = startMidi + mod(rootPc - startMidi, 12);
  const notes = SCALES[scaleId].codes.map((c) => start + iv(c).semis);
  notes.push(start + 12);
  return notes;
}

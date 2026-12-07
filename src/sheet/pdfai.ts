// PDF-bladmuziek → noten, met Claude (vision). De browser praat rechtstreeks met de
// Anthropic API met de eigen sleutel van de gebruiker; er is geen server tussen.
import Anthropic from '@anthropic-ai/sdk';
import { finalizeScore, timeSigBeats, type Score, type ScoreNote } from './model';
import { scoreToMusicXML } from './musicxml';
import { midiFromName, mod, pcOf } from '../theory/notes';
import { parseChord } from '../theory/chords';

export const MODEL = 'claude-opus-5-5';

export interface PdfProgress {
  page: number;
  pages: number;
  phase: 'render' | 'ai' | 'done';
  chars?: number;
  measures?: number;
}

/** Rendert alle pagina's van een PDF naar JPEG (base64), plus kleine voorbeeldjes. */
export async function renderPdf(buf: ArrayBuffer, onPage?: (i: number, n: number) => void) {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages: { jpeg: string; thumb: string }[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    onPage?.(i, doc.numPages);
    const page = await doc.getPage(i);
    const v1 = page.getViewport({ scale: 1 });
    const scale = Math.min(3, 2000 / Math.max(v1.width, v1.height));
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    const jpeg = canvas.toDataURL('image/jpeg', 0.86).split(',')[1];
    const t = document.createElement('canvas');
    t.width = 160;
    t.height = Math.round((160 * canvas.height) / canvas.width);
    t.getContext('2d')!.drawImage(canvas, 0, 0, t.width, t.height);
    pages.push({ jpeg, thumb: t.toDataURL('image/jpeg', 0.7) });
  }
  return pages;
}

const EV = {
  type: 'object',
  properties: {
    beat: { type: 'number', description: 'Start in kwartnoten vanaf het begin van de maat (0 = eerste tel).' },
    duration: { type: 'number', description: 'Duur in kwartnoten (achtste = 0.5, gepunteerde kwart = 1.5, triool-achtste = 0.333).' },
    pitches: { type: 'array', items: { type: 'string' }, description: 'Toonhoogtes zoals "F#4", "Bb3", "C5"; voortekening en losse voortekens al toegepast.' },
  },
  required: ['beat', 'duration', 'pitches'],
  additionalProperties: false,
};

const SCHEMA = {
  type: 'object',
  properties: {
    is_sheet_music: { type: 'boolean' },
    title: { type: 'string' },
    composer: { type: 'string' },
    key_fifths: { type: 'integer', description: 'Aantal kruizen (positief) of mollen (negatief) in de voortekening.' },
    time_signature: { type: 'string', description: 'Bijv. "4/4", "3/4", "6/8".' },
    tempo_bpm: { type: 'integer', description: 'Tempo in kwartnoten per minuut; schat als er niets staat.' },
    measures: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer' },
          length_beats: { type: 'number', description: 'Lengte van deze maat in kwartnoten (korter bij een opmaat).' },
          right: { type: 'array', items: EV },
          left: { type: 'array', items: EV },
          chord_symbols: {
            type: 'array',
            items: {
              type: 'object',
              properties: { beat: { type: 'number' }, symbol: { type: 'string' } },
              required: ['beat', 'symbol'],
              additionalProperties: false,
            },
          },
        },
        required: ['number', 'length_beats', 'right', 'left', 'chord_symbols'],
        additionalProperties: false,
      },
    },
    notes_for_user: { type: 'string', description: 'Korte opmerking in het Nederlands over onzekerheden, of leeg.' },
  },
  required: ['is_sheet_music', 'title', 'composer', 'key_fifths', 'time_signature', 'tempo_bpm', 'measures', 'notes_for_user'],
  additionalProperties: false,
} as const;

interface PageResult {
  is_sheet_music: boolean;
  title: string;
  composer: string;
  key_fifths: number;
  time_signature: string;
  tempo_bpm: number;
  measures: {
    number: number;
    length_beats: number;
    right: { beat: number; duration: number; pitches: string[] }[];
    left: { beat: number; duration: number; pitches: string[] }[];
    chord_symbols: { beat: number; symbol: string }[];
  }[];
  notes_for_user: string;
}

const SYSTEM = `Je bent een nauwkeurige muziektranscriptie-assistent. Je krijgt één pagina bladmuziek als afbeelding en zet die om in gestructureerde noten voor een pianosimulator.

Regels:
- Lees maat voor maat, van linksboven naar rechtsonder, alle systemen van de pagina.
- "right" = de bovenste pianobalk (vioolsleutel), "left" = de onderste pianobalk (bassleutel). Heeft het stuk alleen een melodielijn met akkoordsymbolen (een leadsheet of liedbundel), zet de melodie dan in "right", laat "left" leeg en vul "chord_symbols".
- Bij zang + piano: gebruik de pianobalken; negeer de zanglijn en de liedtekst.
- "beat" telt in kwartnoten vanaf het begin van de maat (0 = eerste tel). "duration" in kwartnoten. In 6/8 is een maat 3 kwartnoten lang.
- Pas de voortekening en losse voortekens (die gelden tot het einde van de maat) al toe in de toonhoogtenaam: schrijf "F#4" of "Bb3", met C4 = centrale C.
- Akkoorden (meerdere noten tegelijk in één hand) komen samen in één "pitches"-lijst.
- Overgebonden noten: tel de duur op als ze in dezelfde maat blijven; over de maatstreep heen begin je in de volgende maat een nieuwe noot.
- Rusten neem je niet op; de tijd loopt gewoon door.
- Herhalingstekens: schrijf de maten één keer uit, zoals ze op de pagina staan.
- Twijfel je, kies dan de meest waarschijnlijke lezing en noem het kort in "notes_for_user".
- Is de afbeelding geen bladmuziek, zet "is_sheet_music" op false en laat "measures" leeg.`;

function safeMidi(p: string): number | null {
  try {
    const m = midiFromName(p.trim().replace('♯', '#').replace('♭', 'b'));
    return Number.isFinite(m) && m >= 21 && m <= 108 ? m : null;
  } catch {
    return null;
  }
}

export async function transcribePdf(
  pages: { jpeg: string }[],
  apiKey: string,
  name: string,
  onProgress: (p: PdfProgress) => void,
  signal?: AbortSignal,
): Promise<{ score: Score; remarks: string[]; usage: { input: number; output: number } }> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const results: PageResult[] = [];
  const usage = { input: 0, output: 0 };
  let measureCount = 0;

  for (let i = 0; i < pages.length; i++) {
    const prev = results[results.length - 1];
    const context = prev
      ? `Dit is pagina ${i + 1} van ${pages.length}. De vorige pagina eindigde bij maat ${measureCount}, voortekening ${prev.key_fifths}, maatsoort ${prev.time_signature}. Ga door met de maatnummering.`
      : `Dit is pagina 1 van ${pages.length}.`;
    onProgress({ page: i + 1, pages: pages.length, phase: 'ai', chars: 0, measures: measureCount });
    let chars = 0;
    const stream = client.messages.stream(
      {
        model: MODEL,
        max_tokens: 64000,
        system: SYSTEM,
        output_config: { effort: 'high', format: { type: 'json_schema', schema: SCHEMA as unknown as Record<string, unknown> } },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: pages[i].jpeg } },
              { type: 'text', text: context + ' Zet deze pagina om volgens het schema.' },
            ],
          },
        ],
      },
      { signal },
    );
    stream.on('text', (delta) => {
      chars += delta.length;
      if (chars % 400 < delta.length) onProgress({ page: i + 1, pages: pages.length, phase: 'ai', chars, measures: measureCount });
    });
    const msg = await stream.finalMessage();
    usage.input += msg.usage.input_tokens;
    usage.output += msg.usage.output_tokens;
    if (msg.stop_reason === 'refusal') throw new Error(`Claude kon pagina ${i + 1} niet verwerken.`);
    if (msg.stop_reason === 'max_tokens') throw new Error(`Pagina ${i + 1} was te vol om in één keer om te zetten. Probeer een pdf met minder maten per pagina.`);
    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    let data: PageResult;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Het antwoord voor pagina ${i + 1} kon niet gelezen worden.`);
    }
    if (!data.is_sheet_music && i === 0 && !data.measures.length) throw new Error('Dit lijkt geen bladmuziek te zijn.');
    results.push(data);
    measureCount += data.measures.length;
  }

  // samenvoegen
  const first = results.find((r) => r.measures.length) ?? results[0];
  const timeSig = /^\d+\/\d+$/.test(first.time_signature) ? first.time_signature : '4/4';
  const bpb = timeSigBeats(timeSig);
  const notes: Omit<ScoreNote, 'id'>[] = [];
  const chords: { start: number; symbol: string }[] = [];
  const remarks: string[] = [];
  let t = 0;
  let filledBass = false;
  for (const r of results) {
    if (r.notes_for_user?.trim()) remarks.push(r.notes_for_user.trim());
    for (const m of r.measures) {
      const len = m.length_beats > 0 && m.length_beats <= bpb * 2 ? m.length_beats : bpb;
      for (const [hand, list] of [['R', m.right], ['L', m.left]] as const) {
        for (const ev of list) {
          for (const p of ev.pitches) {
            const midi = safeMidi(p);
            if (midi !== null && ev.duration > 0) notes.push({ midi, start: t + Math.max(0, ev.beat), dur: ev.duration, hand });
          }
        }
      }
      const cs = [...m.chord_symbols].sort((a, b) => a.beat - b.beat);
      cs.forEach((c, k) => {
        chords.push({ start: t + c.beat, symbol: c.symbol });
        if (!m.left.length) {
          const pc = parseChord(c.symbol);
          if (!pc) return;
          const bassPc = pcOf(pc.bass ?? pc.root);
          const midi = 43 + mod(bassPc - 7, 12);
          const end = k + 1 < cs.length ? cs[k + 1].beat : len;
          notes.push({ midi, start: t + c.beat, dur: Math.max(0.5, end - c.beat), hand: 'L' });
          filledBass = true;
        }
      });
      t += len;
    }
  }
  if (filledBass) remarks.push('De linkerhand is aangevuld met de bastonen van de akkoordsymbolen.');

  const score = finalizeScore({
    id: 'pdf-' + Date.now().toString(36),
    title: first.title?.trim() || name.replace(/\.pdf$/i, ''),
    composer: first.composer?.trim() || undefined,
    source: 'pdf',
    bpm: first.tempo_bpm > 20 && first.tempo_bpm < 260 ? first.tempo_bpm : 80,
    beatsPerBar: bpb,
    timeSig,
    keyFifths: Math.max(-7, Math.min(7, first.key_fifths | 0)),
    notes,
    chords,
    createdAt: Date.now(),
  });
  score.musicxml = scoreToMusicXML(score);
  onProgress({ page: pages.length, pages: pages.length, phase: 'done', measures: measureCount });
  return { score, remarks, usage };
}

/** Kostenschatting in dollars (Opus 5.5: $4 / $20 per miljoen tokens). */
export function costUsd(u: { input: number; output: number }) {
  return (u.input * 4 + u.output * 20) / 1_000_000;
}

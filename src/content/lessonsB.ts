import type { Unit } from './types';

export const UNITS_B: Unit[] = [
  {
    id: 'u6',
    number: 6,
    title: 'ii – V – I',
    subtitle: 'De belangrijkste akkoordreeks van de jazz',
    lessons: [
      {
        id: 'u6-cirkel',
        title: 'De kwintencirkel',
        subtitle: 'De landkaart van alle toonsoorten',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            body: `Akkoorden willen graag een **kwint omlaag** bewegen: G7 → C, D7 → G, A7 → D. Zet je alle twaalf tonen in die volgorde, dan krijg je de **kwintencirkel**.

Met de klok mee komt er steeds een **kruis** bij, tegen de klok in een **mol**. Tegen de klok in lees je ook de richting waarin akkoorden "naar huis" vallen.`,
          },
          { kind: 'circle', title: 'Tik een toonsoort', body: 'Je ziet de toonsoort, de voortekens en de ii – V – I. Tik om hem te horen.' },
          { kind: 'choice', prompt: 'Welk dominant-septiemakkoord lost op naar Bb?', options: ['Bb7', 'F7', 'Eb7', 'C7'], correct: 1, explain: 'F is de kwint boven Bb. F7 (F – A – C – Eb) valt een kwint omlaag naar Bb.' },
          { kind: 'choice', prompt: 'Hoeveel mollen heeft Eb-majeur?', options: ['1', '2', '3', '4'], correct: 2, explain: 'F (1 mol) → Bb (2) → Eb (3): Bb, Eb en Ab.' },
        ],
      },
      {
        id: 'u6-gidstonen',
        title: 'Gidstonen: 3 en 7',
        subtitle: 'Twee noten die het hele verhaal vertellen',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De **terts** en de **septiem** heten **gidstonen**. Samen vertellen ze of een akkoord majeur, mineur of dominant is. De grondtoon en de kwint voegen weinig toe.

Het mooie: in een ii – V – I schuiven de gidstonen telkens maar **een halve toon**, of ze blijven liggen.

- [[Dm7]]: **F** en **C**
- [[G7]]: **F** en **B** (de C zakt naar B)
- [[Cmaj7]]: **E** en **B** (de F zakt naar E)`,
          },
          {
            kind: 'listen',
            title: 'Bas + gidstonen',
            body: 'Links de grondtoon, daarboven alleen 3 en 7. Hoor je hoe weinig er beweegt?',
            items: [
              { label: 'Dm7', notes: [38, 53, 60], caption: 'D | F C' },
              { label: 'G7', notes: [43, 53, 59], caption: 'G | F B' },
              { label: 'Cmaj7', notes: [36, 52, 59], caption: 'C | E B' },
              { label: 'Alle drie', sequence: [[38, 53, 60], [43, 53, 59], [36, 52, 59]], caption: 'ii – V – I' },
            ],
          },
          { kind: 'tap', prompt: 'Tik de twee gidstonen van F7 (terts en septiem).', answer: { pcs: [9, 3] }, range: [55, 76], hint: 'De grote terts van F is A, de kleine septiem is Eb.' },
          { kind: 'play', title: 'ii – V – I met gidstonen', body: 'Links de grondtoon, rechts alleen de gidstonen. Zo klinkt het al meteen als jazz.', chart: 'Dm7 | G7 | Cmaj7 | Cmaj7', style: 'shell', bpm: 64 },
        ],
      },
      {
        id: 'u6-trio',
        title: 'ii – V – I met het trio',
        subtitle: 'Door vier toonsoorten heen',
        minutes: 6,
        steps: [
          {
            kind: 'text',
            body: `Nu ga je de ii – V – I door vier toonsoorten heen spelen: **C, F, Bb en Eb**. Dat is precies de route tegen de kwintencirkel in.

Bas en drums spelen mee. Jij speelt de akkoorden: begin met shells, en probeer daarna twee handen.`,
          },
          { kind: 'play', title: 'Eerst rustig zonder trio', songId: 'oef-251-vier', style: 'shell', bpm: 70 },
          { kind: 'trio', title: 'Nu met bas en drums', body: 'Het trio speelt bas en drums, jij speelt de akkoorden.', songId: 'oef-251-vier', bpm: 92, piano: false, bass: true, drums: true },
        ],
      },
      {
        id: 'u6-mineur',
        title: 'De mineur ii – V – i',
        subtitle: 'Donkerder en dramatischer',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `In mineur ziet de ii – V – i er net iets anders uit:

- **ii** wordt halfverminderd: [[Dm7b5]]
- **V** krijgt een spannende kleine none: [[G7b9]]
- **i** wordt een mineurakkoord: [[Cm6]] of [[Cm7]]

Die ♭9 (Ab boven G) is precies de toon die zo verlangend klinkt in mineurliederen.`,
          },
          {
            kind: 'listen',
            items: [
              { label: 'Dm7♭5', chord: 'Dm7b5', style: 'twoHand' },
              { label: 'G7♭9', chord: 'G7b9', style: 'twoHand' },
              { label: 'Cm6', chord: 'Cm6', style: 'twoHand' },
              { label: 'Samen', chords: ['Dm7b5', 'G7b9', 'Cm6'], style: 'twoHand', caption: 'ii – V – i in C-mineur' },
            ],
          },
          { kind: 'choice', prompt: 'Welk akkoord is de ii in A-mineur?', options: ['Bm7', 'Bm7♭5', 'B7', 'Bdim7'], correct: 1, explain: 'In mineur is de ii halfverminderd: Bm7♭5 (B – D – F – A). Daarna volgt E7 en dan Am.' },
          { kind: 'trio', title: 'Mineur ii – V – i met het trio', songId: 'oef-251-mineur', bpm: 84, piano: false, bass: true, drums: true },
        ],
      },
    ],
  },
  {
    id: 'u7',
    number: 7,
    title: 'Kleur',
    subtitle: 'Nonen, tredecimen en rootless voicings',
    lessons: [
      {
        id: 'u7-boventonen',
        title: 'Waarom klinken stapelingen mooi?',
        subtitle: 'De boventoonreeks',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            body: `Elke toon die je aanslaat, bevat stiekem een hele reeks hogere tonen: de **boventonen**. Een lage C laat zwak meeklinken: C – G – C – E – G – Bb – C – D – E…

Daarom klinken **octaaf** (2:1) en **kwint** (3:2) zo zuiver: hun trillingen passen precies in elkaar. Hoe hoger in de reeks, hoe "jazzier" de kleur: de **septiem**, de **9**, de **#11**.

Jazzakkoorden pakken simpelweg verder door in die reeks.`,
          },
          {
            kind: 'listen',
            title: 'De boventoonreeks van C',
            items: [
              { label: 'Boventonen', notes: [36, 48, 55, 60, 64, 67, 70, 72, 74, 76], arpeggio: true, caption: 'C C G C E G B♭ C D E' },
              { label: 'Octaaf + kwint', notes: [36, 48, 55], caption: 'puur en open' },
              { label: 'C9', chord: 'C9', style: 'twoHand', caption: 'verder in de reeks' },
            ],
          },
          { kind: 'choice', prompt: 'Waarom klinkt een kwint zo zuiver?', options: ['Omdat de trillingen zich verhouden als 3:2', 'Omdat het een witte toets is', 'Omdat hij altijd in majeur staat'], correct: 0, explain: 'Bij elke 2 trillingen van de onderste toon maakt de kwint er precies 3. Ze lopen steeds weer gelijk op, en dat hoor je als rust.' },
        ],
      },
      {
        id: 'u7-none',
        title: 'De 9: een toon die zweeft',
        subtitle: 'maj9, m9 en 9',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De **9** (none) is de 2 van de toonladder, maar een octaaf hoger. Hij schuurt niet: hij **zweeft**.

- [[Cmaj9]] = Cmaj7 + D
- [[Dm9]] = Dm7 + E
- [[G9]] = G7 + A

Tip: laat de grondtoon in de rechterhand weg. Die speelt je linkerhand al. Zo is er ruimte voor de 9.`,
            show: { chord: 'Dm9', style: 'twoHand', labels: 'interval' },
          },
          {
            kind: 'listen',
            items: [
              { label: 'Dm7', chord: 'Dm7', style: 'twoHand' },
              { label: 'Dm9', chord: 'Dm9', style: 'twoHand' },
              { label: 'Cmaj7', chord: 'Cmaj7', style: 'twoHand' },
              { label: 'Cmaj9', chord: 'Cmaj9', style: 'twoHand' },
            ],
          },
          { kind: 'tap', prompt: 'Tik met je rechterhand Dm9 zonder grondtoon: 3 – 5 – 7 – 9.', answer: { pcs: [5, 9, 0, 4] }, range: [52, 76], hint: 'F – A – C – E. Alleen witte toetsen, en geen D.' },
        ],
      },
      {
        id: 'u7-dertien',
        title: '13 en 6/9',
        subtitle: 'Gospelwarmte en een open slotakkoord',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De **13** is de 6, maar dan boven een dominant-septiemakkoord. [[G13]] = G – B – F – A – **E**. Hij klinkt warm, soulvol, een beetje gospel.

Het **6/9-akkoord** is een majeurakkoord met 6 én 9 erbij, maar zonder septiem: [[C69]] = C – E – G – A – D. Het is open en stralend, en daarom het favoriete **slotakkoord** van jazzpianisten. Ook boven een lied dat op de grondtoon eindigt, past het altijd.`,
          },
          {
            kind: 'listen',
            items: [
              { label: 'G7', chord: 'G7', style: 'twoHand' },
              { label: 'G13', chord: 'G13', style: 'twoHand' },
              { label: 'C', chord: 'C', style: 'root' },
              { label: 'C6/9', chord: 'C69', style: 'twoHand', caption: 'het jazzslot' },
            ],
          },
          { kind: 'play', title: 'Afsluiten in stijl', body: 'Probeer een "amen"-slot: van ii via V13 naar 6/9.', chart: 'Dm9 | G13 | C69 | C69', style: 'twoHand', bpm: 56 },
        ],
      },
      {
        id: 'u7-rootless',
        title: 'Rootless voicings',
        subtitle: 'Het geheim van de jazzpianist',
        minutes: 6,
        steps: [
          {
            kind: 'text',
            body: `Als er een bassist meespeelt, laat een jazzpianist de grondtoon vaak **weg**. De linkerhand speelt dan vier kleurtonen, de **rootless voicing**:

- [[Dm9]]: F – A – C – E (3 – 5 – 7 – 9)
- [[G13]]: F – A – B – E (7 – 9 – 3 – 13)
- [[Cmaj9]]: E – G – B – D (3 – 5 – 7 – 9)

Kijk hoe weinig je hand beweegt: van Dm9 naar G13 verschuift alleen de C naar B.`,
          },
          {
            kind: 'listen',
            title: 'Rootless ii – V – I',
            items: [
              { label: 'Dm9', notes: [53, 57, 60, 64], caption: 'F A C E' },
              { label: 'G13', notes: [53, 57, 59, 64], caption: 'F A B E' },
              { label: 'Cmaj9', notes: [52, 55, 59, 62], caption: 'E G B D' },
              { label: 'Achter elkaar', sequence: [[53, 57, 60, 64], [53, 57, 59, 64], [52, 55, 59, 62]] },
            ],
          },
          { kind: 'play', title: 'Rootless met de linkerhand', body: 'De app laat de grondtoon weg. In de trio-modus speelt de bas die voor je.', chart: 'Dm9 | G13 | Cmaj9 | Cmaj9', style: 'rootless', bpm: 64 },
          { kind: 'trio', title: 'Rootless met bas en drums', body: 'Nu heb je de grondtoon niet meer nodig: de bassist speelt hem.', songId: 'oef-251-vier', bpm: 88, piano: false, bass: true, drums: true },
        ],
      },
    ],
  },
  {
    id: 'u8',
    number: 8,
    title: 'Herharmoniseren',
    subtitle: 'Nieuwe akkoorden onder een bekende melodie',
    lessons: [
      {
        id: 'u8-secdom',
        title: 'Secundaire dominanten',
        subtitle: 'Elk akkoord krijgt zijn eigen V7',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Elk akkoord kun je laten voorafgaan door **zijn eigen dominant**: het septiemakkoord een kwint hoger.

In G: [[Em]] krijgt [[B7]] ervoor, [[C]] krijgt [[G7]] ervoor, [[Am]] krijgt [[E7]] ervoor.

Dat geeft spanning en richting. Het voelt alsof het lied even "omkijkt" voordat het verder gaat. Gospel en jazz doen dit voortdurend.`,
          },
          { kind: 'jazzify', songId: 'patroon-lofprijzing', levels: [1, 3], body: 'Vergelijk niveau 1 met niveau 3. Tik op de nieuwe akkoorden voor de uitleg.' },
          { kind: 'choice', prompt: 'Welke dominant hoort vóór Am?', options: ['A7', 'E7', 'D7', 'B7'], correct: 1, explain: 'E is de kwint boven A. E7 (E – G# – B – D) valt naar Am. De G# wordt een gevoelige leidtoon naar A.' },
        ],
      },
      {
        id: 'u8-iiv',
        title: 'Een ii – V ervoor zetten',
        subtitle: 'Spanning opbouwen in twee stappen',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Heb je eenmaal een dominant, dan kun je daar weer de **ii** voor zetten. In plaats van alleen [[D7]] → [[G]] speel je [[Am7]] → [[D7]] → [[Gmaj7]].

Dit is de kern van herharmoniseren. Je vult een lange maat met één akkoord op met een kleine reis die toch netjes thuiskomt.`,
          },
          { kind: 'jazzify', songId: 'amazing-grace', levels: [1, 2, 3], body: 'Amazing Grace (John Newton, 1779). Hoor hoe niveau 3 nieuwe ii – V’s toevoegt, terwijl de melodie precies blijft passen.' },
          { kind: 'play', title: 'Speel Amazing Grace op niveau 3', songId: 'amazing-grace', level: 3, style: 'seventh', bpm: 72 },
        ],
      },
      {
        id: 'u8-tritonus',
        title: 'Tritonus-substitutie',
        subtitle: 'De chromatische zijdeur',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `[[D7]] en [[Ab7]] hebben dezelfde **tritonus**: F# (= Gb) en C. Daarom kun je ze voor elkaar inruilen.

[[Ab7]] → [[Gmaj7]] glijdt met de bas **chromatisch** omlaag (Ab → G). Dat klinkt geraffineerd en heel "jazz".

De Jazz-maker gebruikt hier vaak **7#11**. Die #11 is precies de grondtoon van de oorspronkelijke dominant, dus het klinkt vertrouwd en verrassend tegelijk.`,
          },
          {
            kind: 'listen',
            items: [
              { label: 'D7 → G', chords: ['D7', 'Gmaj7'], style: 'twoHand' },
              { label: 'Ab7 → G', chords: ['Ab7', 'Gmaj7'], style: 'twoHand', caption: 'bas glijdt omlaag' },
              { label: 'Am7 Ab7 G', chords: ['Am7', 'Ab7#11', 'Gmaj9'], style: 'twoHand', caption: 'chromatische baslijn' },
            ],
          },
          { kind: 'choice', prompt: 'Wat is de tritonus-substitutie van G7?', options: ['C7', 'Db7', 'D7', 'F#7'], correct: 1, explain: 'Een tritonus (drie hele tonen) boven G ligt Db. Db7 en G7 delen de tritonus B (= Cb) en F.' },
        ],
      },
      {
        id: 'u8-verminderd',
        title: 'Verminderd en het gospel-amen',
        subtitle: 'Doorgangsakkoorden en mineur-plagaal',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Twee trucs met veel effect:

**1. Het verminderde doorgangsakkoord.** Tussen [[Cmaj7]] en [[Dm7]] past [[C#dim7]]. De bas stijgt chromatisch C – C# – D. Dit hoor je in talloze hymnen en gospelliederen.

**2. Het mineur-plagale "amen".** Van [[C]] via [[Cm6]] naar [[G]]: het IV-akkoord wordt even mineur. Dat is ontroerend en een beetje weemoedig, een klassiek gospelslot.`,
          },
          {
            kind: 'listen',
            items: [
              { label: 'Doorgang', chords: ['Cmaj7', 'C#dim7', 'Dm7'], style: 'twoHand', caption: 'C – C# – D in de bas' },
              { label: 'Amen', chords: ['C', 'Cm6', 'G'], style: 'twoHand', caption: 'IV – iv – I in G' },
            ],
          },
          { kind: 'jazzify', songId: 'patroon-hymne', levels: [2, 4], body: 'Niveau 4 voegt verminderde doorgangsakkoorden en het mineur-plagale slot toe.' },
        ],
      },
      {
        id: 'u8-stillenacht',
        title: 'Stille Nacht als jazzballad',
        subtitle: 'Alles samen',
        minutes: 7,
        steps: [
          {
            kind: 'text',
            body: `Stille Nacht (Franz Gruber, 1818) is ideaal om te herharmoniseren: lange akkoorden, een rustige melodie.

Luister naar de drie versies en zie hoe elk niveau voortbouwt op het vorige. Kies daarna het niveau dat jij mooi vindt en speel het in je eigen tempo.`,
          },
          { kind: 'jazzify', songId: 'stille-nacht', levels: [0, 2, 4] },
          { kind: 'play', title: 'Speel Stille Nacht als ballad', body: 'Twee handen: links de shell, rechts de kleur. Neem de tijd.', songId: 'stille-nacht', level: 2, style: 'twoHand', bpm: 54 },
        ],
      },
    ],
  },
  {
    id: 'u9',
    number: 9,
    title: 'Swing, blues & improvisatie',
    subtitle: 'Het ritme en de taal van de jazz',
    lessons: [
      {
        id: 'u9-swing',
        title: 'Wat is swing?',
        subtitle: 'Lang-kort, lang-kort',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            body: `In jazz speel je twee achtste noten niet gelijk, maar **lang-kort**: ongeveer 2/3 en 1/3 van de tel. Zeg maar "**doe**-ba, **doe**-ba".

Daarbij ligt de nadruk op tel **2 en 4**, niet op 1 en 3. Klap maar mee op 2 en 4: dan voel je meteen de swing.`,
          },
          {
            kind: 'listen',
            title: 'Recht of swing',
            items: [
              { label: 'Recht', melody: 'C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5', bpm: 120, swing: false },
              { label: 'Swing', melody: 'C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5', bpm: 120, swing: true },
            ],
          },
          { kind: 'choice', prompt: 'Op welke tellen klap je in swing?', options: ['1 en 3', '2 en 4', 'Alleen op 1', 'Op alle vier'], correct: 1, explain: 'De "backbeat" op 2 en 4 is de hartslag van de swing. De ride-cymbal en de hi-hat van de drummer leggen die nadruk ook.' },
        ],
      },
      {
        id: 'u9-comping',
        title: 'Comping: het Charleston-ritme',
        subtitle: 'Akkoorden die swingen',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `**Comping** (van *accompanying*) is hoe een jazzpianist akkoorden ritmisch speelt achter een solist of zanger.

Het eerste ritme dat iedereen leert, is de **Charleston**: een akkoord **op tel 1**, en het volgende kort **op de "en" van 2**. Daarna is het stil. Kort en licht, alsof je een warme pan aanraakt.`,
          },
          { kind: 'trio', title: 'Luister naar de Charleston', body: 'Het trio speelt zelf comping. Let op het ritme van de piano.', songId: 'blues-f', bpm: 110, piano: true, bass: true, drums: true },
          { kind: 'trio', title: 'Nu jij', body: 'De piano valt weg. Speel jij de Charleston met shells: tel 1 en de "en" van 2.', songId: 'blues-f', bpm: 100, piano: false, bass: true, drums: true },
        ],
      },
      {
        id: 'u9-blues',
        title: 'De 12-maten blues',
        subtitle: 'Het fundament van de jazz',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De **blues** is twaalf maten lang en gebruikt (in de basis) drie dominant-septiemakkoorden. In F:

| F7 | Bb7 | F7 | F7 |
| Bb7 | Bb7 | F7 | D7 |
| Gm7 | C7 | F7 D7 | Gm7 C7 |

Bijzonder: hier is het **I-akkoord zelf ook een septiemakkoord**. Dat geeft de blues haar rauwe, aardse klank.`,
          },
          { kind: 'play', title: 'Blues in F met shells', songId: 'blues-f', style: 'shell', bpm: 90 },
          { kind: 'trio', title: 'De blues met het trio', songId: 'blues-f', bpm: 100, piano: false, bass: true, drums: true },
        ],
      },
      {
        id: 'u9-bluesladder',
        title: 'De bluestoonladder',
        subtitle: 'Zes tonen, eindeloos veel melodieën',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De **bluestoonladder** heeft zes tonen: **1 – ♭3 – 4 – ♭5 – 5 – ♭7**. In C: C – Eb – F – Gb – G – Bb.

De **♭5** is de "blue note": een toon die tussen twee werelden hangt. Glijd er doorheen, blijf er nooit lang op staan.

Het mooie: met deze zes tonen kun je **over de hele blues** improviseren. Ze passen (bijna) altijd.`,
          },
          { kind: 'scale', title: 'C-blues', root: 'C', scale: 'blues' },
          { kind: 'tap', prompt: 'Tik de zes tonen van de C-bluestoonladder.', answer: { pcs: [0, 3, 5, 6, 7, 10] }, range: [60, 76], hint: 'C, Eb, F, Gb (= F#), G en Bb.' },
          { kind: 'scale', title: 'F-blues', body: 'Dezelfde ladder vanaf F: dat heb je nodig voor de blues in F.', root: 'F', scale: 'blues' },
        ],
      },
      {
        id: 'u9-licks',
        title: 'Je eerste licks',
        subtitle: 'Korte zinnetjes om te lenen',
        minutes: 6,
        steps: [
          {
            kind: 'text',
            body: `Een **lick** is een kort muzikaal zinnetje, net als een vaste uitdrukking in een taal. Jazzmuzikanten leren honderden licks en combineren ze tot een eigen verhaal.

Hier zijn drie licks voor de blues in F. Luister, speel ze na met je rechterhand en probeer ze daarna over het trio heen.`,
          },
          { kind: 'melody', title: 'Lick 1: de "blue" terts', body: 'Ab glijdt naar A: de klassieke blues-zucht.', melody: 'F4:0.67 Ab4:0.33 A4:1 C5:1 F4:1', bpm: 90, hand: 'R', chords: 'F7' },
          { kind: 'melody', title: 'Lick 2: dalend', melody: 'C5:0.67 Bb4:0.33 Ab4:0.67 F4:0.33 Eb4:0.67 F4:1.33', bpm: 90, hand: 'R', chords: 'F7' },
          { kind: 'melody', title: 'Lick 3: met de blue note', body: 'Met de B (de ♭5) als doorgangstoon.', melody: 'F5:0.67 Eb5:0.33 C5:0.67 B4:0.33 Bb4:0.67 Ab4:0.33 F4:2', bpm: 90, hand: 'R', chords: 'F7 | F7' },
          { kind: 'trio', title: 'Probeer je licks', body: 'Het trio speelt de blues. Speel de licks waar je wilt, en laat ook stiltes vallen.', songId: 'blues-f', bpm: 96, piano: true, bass: true, drums: true },
        ],
      },
      {
        id: 'u9-landen',
        title: 'Landen op akkoordtonen',
        subtitle: 'Zo klinkt improvisatie nooit "fout"',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De gouden regel van improviseren: **land op tel 1 op een akkoordtoon**, het liefst de **3** of de **7**. Wat ertussen zit, mag vrij zijn.

Een simpele truc: benader de akkoordtoon **van een halve toon eronder**. Die spanning lost meteen op, en daardoor klinkt elke "foute" noot ineens bedoeld.`,
          },
          {
            kind: 'melody',
            title: 'Chromatische nadering',
            body: 'Op elke eerste tel land je op de terts. De noot ervoor komt een halve toon van onderen.',
            melody: 'r:3 G#4:1 | A4:3 C#4:1 | D4:3 G#4:1 | A4:4',
            bpm: 84,
            hand: 'R',
            chords: 'F7 | F7 | Bb7 | F7',
          },
          { kind: 'link', title: 'Zelf improviseren', body: 'In de Meespelen-modus zie je bij elk akkoord de gidstonen oplichten. Daar land je op.', to: '/meespelen', label: 'Naar Meespelen' },
        ],
      },
    ],
  },
  {
    id: 'u10',
    number: 10,
    title: 'Standards',
    subtitle: 'Alles samen in de bekendste jazznummers',
    lessons: [
      {
        id: 'u10-autumn',
        title: 'Autumn Leaves',
        subtitle: 'ii – V – I in majeur én mineur',
        minutes: 8,
        steps: [
          {
            kind: 'text',
            body: `**Autumn Leaves** (Joseph Kosma, 1945) is vaak de eerste standard die jazzmuzikanten leren. Het is eigenlijk niets anders dan:

- een **ii – V – I in Bb-majeur**: Cm7 – F7 – Bbmaj7 – Ebmaj7
- gevolgd door een **ii – V – i in G-mineur**: Am7♭5 – D7 – Gm

Ken je die twee, dan ken je het hele stuk. We gebruiken hier alleen het akkoordschema.`,
          },
          { kind: 'play', title: 'Eerst langzaam met shells', songId: 'autumn-leaves', style: 'shell', bpm: 72 },
          { kind: 'play', title: 'Nu rootless', body: 'Speel de rootless voicings met links. Rechts mag je een melodie of een lick proberen.', songId: 'autumn-leaves', style: 'rootless', bpm: 80 },
          { kind: 'trio', title: 'Met het trio', songId: 'autumn-leaves', bpm: 110, piano: false, bass: true, drums: true },
        ],
      },
      {
        id: 'u10-bossa',
        title: 'Blue Bossa',
        subtitle: 'Latin-feel in mineur',
        minutes: 7,
        steps: [
          {
            kind: 'text',
            body: `**Blue Bossa** (Kenny Dorham, 1963) is een **bossa nova**: recht (niet geswingd), licht en wiegend.

Het stuk staat in **C-mineur** en maakt een uitstapje naar **Db-majeur**. Bij die verrassende toonsoortwissel schuift alles een halve toon op. Let op de mineur ii – V – i’s die je in hoofdstuk 6 leerde.`,
          },
          { kind: 'play', title: 'Rustig door het schema', songId: 'blue-bossa', style: 'twoHand', bpm: 80 },
          { kind: 'trio', title: 'Bossa met het trio', body: 'De bas speelt het typische bossaritme: grondtoon en kwint.', songId: 'blue-bossa', bpm: 120, piano: false, bass: true, drums: true },
        ],
      },
      {
        id: 'u10-flyme',
        title: 'Fly Me to the Moon',
        subtitle: 'De kwintencirkel in actie',
        minutes: 7,
        steps: [
          {
            kind: 'text',
            body: `**Fly Me to the Moon** (Bart Howard, 1954) volgt bijna letterlijk de **kwintencirkel**: Am7 – Dm7 – G7 – Cmaj7 – Fmaj7 – Bm7♭5 – E7 – Am.

Elk akkoord valt een kwint naar het volgende. Speel je dit met rootless voicings, dan beweegt je hand nauwelijks. Het voelt alsof het stuk zichzelf speelt.`,
          },
          { kind: 'play', title: 'De kwintencirkel spelen', songId: 'fly-me', style: 'rootless', bpm: 84 },
          { kind: 'trio', title: 'Swingen met het trio', songId: 'fly-me', bpm: 120, piano: false, bass: true, drums: true },
          { kind: 'link', title: 'Gefeliciteerd!', body: 'Je hebt het hele leerpad doorlopen. Ga nu je eigen liederen jazzy maken, of laad bladmuziek in de simulator.', to: '/jazzmaker', label: 'Naar de Jazz-maker' },
        ],
      },
    ],
  },
];

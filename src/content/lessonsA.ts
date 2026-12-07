import type { Unit } from './types';

export const UNITS_A: Unit[] = [
  {
    id: 'u1',
    number: 1,
    title: 'Het fundament',
    subtitle: 'Je basis opgefrist: toetsen, afstanden en drieklanken',
    lessons: [
      {
        id: 'u1-toetsen',
        title: 'Het toetsenbord als landkaart',
        subtitle: 'Vind elke noot in één oogopslag',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            title: 'Welkom bij JazzKeys',
            body: `Je speelt al liedjes met rechts een akkoord en links de bastoon. Dat is precies het fundament waar jazzpianisten op bouwen. In deze app breiden we dat stap voor stap uit: eerst frissen we de basis op, daarna gaan we richting de jazzklank.

Het toetsenbord herhaalt zich steeds na **12 toetsen**: 7 witte en 5 zwarte. De zwarte toetsen staan in groepjes van **twee** en **drie**. Dat zijn je oriëntatiepunten.

De **C** ligt altijd links van het groepje van twee zwarte toetsen. De rode C hieronder is de **centrale C (C4)**, ongeveer in het midden van de piano.`,
            show: { notes: [48, 60, 72], labels: 'names', range: [45, 76], mark: 'rh' },
          },
          { kind: 'tap', prompt: 'Tik alle drie de C’s aan op dit toetsenbord.', answer: { notes: [48, 60, 72] }, range: [47, 76], hint: 'Zoek de groepjes van twee zwarte toetsen; de C ligt er direct links van.' },
          {
            kind: 'text',
            body: `De **F** ligt links van het groepje van **drie** zwarte toetsen. Met C en F als bakens vind je elke andere witte toets door een stapje te tellen: C-D-E, F-G-A-B.`,
            show: { notes: [53, 65], labels: 'names', range: [48, 76], mark: 'hint' },
          },
          { kind: 'tap', prompt: 'Tik de F direct boven de centrale C.', answer: { notes: [65] }, range: [55, 76], hint: 'De centrale C heeft een rood label. De F ligt links van het groepje van drie.' },
          {
            kind: 'text',
            title: 'Kruizen en mollen',
            body: `Een zwarte toets heeft twee namen. De toets tussen C en D heet **C#** (C-kruis, een halve toon hoger dan C) of **Db** (D-mol, een halve toon lager dan D). Welke naam je gebruikt hangt af van de toonsoort.

In jazz kom je veel **mollen** tegen: Bb, Eb, Ab. Blazers spelen graag in die toonsoorten, en daarom staan veel jazznummers in F, Bb of Eb.`,
            show: { notes: [61, 70], labels: 'names', range: [55, 76], mark: 'rh' },
          },
          { kind: 'tap', prompt: 'Tik de Bb (B-mol) die direct ónder de centrale C ligt.', answer: { notes: [58] }, range: [52, 72], hint: 'Bb is de zwarte toets tussen A en B.' },
        ],
      },
      {
        id: 'u1-afstanden',
        title: 'Halve en hele tonen',
        subtitle: 'De bouwstenen van toonladders en akkoorden',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Een **halve toon** is de afstand naar de allereerstvolgende toets, wit of zwart. Een **hele toon** is twee halve tonen.

E naar F en B naar C zijn halve tonen zonder zwarte toets ertussen. Dat zijn de "smalle" plekken van het toetsenbord.

Alle akkoorden bouw je door halve tonen te tellen. Daarom is dit de belangrijkste rekensom van de hele app.`,
            show: { notes: [64, 65, 71, 72], labels: 'names', range: [60, 76], mark: 'hint' },
          },
          { kind: 'tap', prompt: 'Tik de noot die een hele toon boven deze E ligt (E4).', answer: { notes: [66] }, range: [60, 72], hint: 'Tel twee toetsen verder, de zwarte meegerekend.' },
          {
            kind: 'text',
            title: 'Het geheim van de majeurtoonladder',
            body: `Elke majeurtoonladder volgt hetzelfde patroon:

**hele – hele – halve – hele – hele – hele – halve**

Vanaf C kom je zo alleen op witte toetsen. Begin je op G, dan heb je bij de zevende stap een zwarte toets nodig: **F#**. Daarom heeft G-majeur één kruis.`,
          },
          { kind: 'scale', title: 'G-majeur', body: 'Luister en kijk: zeven stappen, met één zwarte toets.', root: 'G', scale: 'major' },
          { kind: 'tap', prompt: 'Tik alle tonen van de D-majeurtoonladder (zeven verschillende tonen).', answer: { pcs: [2, 4, 6, 7, 9, 11, 1] }, range: [60, 76], hint: 'Begin op D en volg hele-hele-halve-hele-hele-hele-halve. Je hebt twee zwarte toetsen nodig.' },
          {
            kind: 'choice',
            prompt: 'Welke toon zit wél in F-majeur, maar niet in C-majeur?',
            options: ['F#', 'Bb', 'Eb', 'C#'],
            correct: 1,
            explain: 'F-G-A-Bb-C-D-E: de vierde stap (A → Bb) moet een halve toon zijn. Daarom heeft F-majeur één mol.',
          },
        ],
      },
      {
        id: 'u1-drieklanken',
        title: 'Drieklanken onder de loep',
        subtitle: 'Waarom majeur licht klinkt en mineur donker',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Een drieklank bestaat uit de **grondtoon (1)**, de **terts (3)** en de **kwint (5)**. Het zijn twee tertsen op elkaar gestapeld.

- **Majeur**: grote terts (4 halve tonen) + kleine terts (3)
- **Mineur**: kleine terts (3 halve tonen) + grote terts (4)

De kwint is in beide gevallen hetzelfde. Alleen de **terts** beslist of een akkoord licht of donker klinkt.`,
            show: { chord: 'C', style: 'root', labels: 'interval' },
          },
          {
            kind: 'listen',
            title: 'Luister naar het verschil',
            body: 'Tik op een akkoord om het te horen en te zien. Let op de middelste toon.',
            items: [
              { label: 'C', chord: 'C', style: 'root', caption: 'grote terts: E' },
              { label: 'Cm', chord: 'Cm', style: 'root', caption: 'kleine terts: Eb' },
              { label: 'A', chord: 'A', style: 'root', caption: 'grote terts: C#' },
              { label: 'Am', chord: 'Am', style: 'root', caption: 'kleine terts: C' },
            ],
          },
          { kind: 'tap', prompt: 'Bouw D-mineur (Dm).', answer: { chord: 'Dm' }, range: [60, 76], hint: 'D, dan 3 halve tonen omhoog, dan nog 4.' },
          { kind: 'tap', prompt: 'Bouw A-majeur (A).', answer: { chord: 'A' }, range: [57, 76], hint: 'Vanaf A 4 halve tonen omhoog: dat wordt een zwarte toets.' },
          { kind: 'tap', prompt: 'Bouw Eb-majeur (Eb).', answer: { chord: 'Eb' }, range: [60, 76], hint: 'Begin op de zwarte toets Eb en tel 4 + 3 halve tonen.' },
          {
            kind: 'play',
            title: 'I – IV – V – I in C',
            body: `Speel dit zoals je gewend bent: links de grondtoon, rechts het akkoord. Let op hoe de app de **omkering** kiest die het dichtst bij het vorige akkoord ligt. Zo hoeft je rechterhand bijna niet te springen. Dit heet **stemvoering**, en jazzpianisten doen het voortdurend.`,
            chart: 'C | F | G | C',
            style: 'triad',
            bpm: 66,
          },
        ],
      },
    ],
  },
  {
    id: 'u2',
    number: 2,
    title: 'De jazzklank',
    subtitle: 'Septiemakkoorden: de vierde toon die alles verandert',
    lessons: [
      {
        id: 'u2-maj7',
        title: 'Wat maakt een akkoord jazzy?',
        subtitle: 'Het groot septiemakkoord (maj7)',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Stapel nog één terts op een drieklank en je krijgt een **vierklank**, een septiemakkoord. Daar begint de jazzklank.

**Cmaj7** = C – E – G – **B**. De B is de **grote septiem** (7): 11 halve tonen boven de grondtoon, dus een halve toon onder de volgende C.

In klassieke muziek moest zo'n schurende toon altijd "opgelost" worden. In jazz mag hij gewoon blijven klinken: **dissonant als kleur**. Dat geeft die dromerige gloed.`,
            show: { chord: 'Cmaj7', style: 'root', labels: 'interval' },
          },
          {
            kind: 'listen',
            title: 'Van gewoon naar jazzy',
            items: [
              { label: 'C', chord: 'C', style: 'root', caption: 'drieklank' },
              { label: 'Cmaj7', chord: 'Cmaj7', style: 'root', caption: '+ grote septiem' },
              { label: 'C6', chord: 'C6', style: 'root', caption: '+ sext (A)' },
              { label: 'Cmaj7, gespreid', notes: [36, 48, 59, 64, 67], caption: 'grondtoon links, 7 rechts' },
            ],
          },
          {
            kind: 'text',
            title: 'Waarom klinkt dat mooi en niet vals?',
            body: `Twee tonen die een halve toon uit elkaar liggen (B en C) "wrijven" tegen elkaar: hun trillingen botsen. Liggen ze dicht bij elkaar, dan schuurt dat. Liggen ze een octaaf of meer uit elkaar, dan hoor je het als een **zachte glans**.

**Gouden regel:** speel de grondtoon links in de bas en de 7 rechts, hoger. Zo klinkt maj7 warm in plaats van vals.`,
          },
          { kind: 'tap', prompt: 'Bouw Fmaj7.', answer: { chord: 'Fmaj7' }, range: [57, 79], hint: 'F-dur (F-A-C) + de grote septiem: een halve toon onder de volgende F.' },
          { kind: 'tap', prompt: 'Bouw Gmaj7.', answer: { chord: 'Gmaj7' }, range: [55, 79], hint: 'G-B-D + een halve toon onder G.' },
          { kind: 'choice', prompt: 'Wat is de grote septiem van D?', options: ['C', 'C#', 'B', 'Db'], correct: 1, explain: 'Een halve toon onder D ligt C#. Dmaj7 = D – F# – A – C#.' },
        ],
      },
      {
        id: 'u2-dom7',
        title: 'Het dominant-septiemakkoord',
        subtitle: 'Spanning die naar huis wil',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `**G7** = G – B – D – **F**. Een majeurdrieklank met een **kleine** septiem (10 halve tonen boven de grondtoon).

Tussen B en F zit een **tritonus**: drie hele tonen, de meest onrustige afstand die er is. Die spanning wil oplossen: B gaat naar C, F zakt naar E. Zo kom je uit op **C**, thuis.

Dit is de motor van bijna alle westerse muziek: **spanning (V7) → ontspanning (I)**.`,
            show: { chord: 'G7', style: 'root', labels: 'interval' },
          },
          {
            kind: 'listen',
            title: 'Hoor de trek',
            items: [
              { label: 'G', chord: 'G', style: 'root' },
              { label: 'G7', chord: 'G7', style: 'root', caption: 'met tritonus B–F' },
              { label: 'G7 → C', chords: ['G7', 'C'], style: 'seventh', caption: 'spanning → thuis' },
            ],
          },
          { kind: 'tap', prompt: 'Bouw D7.', answer: { chord: 'D7' }, range: [60, 79], hint: 'D-majeur (D-F#-A) + de kleine septiem: een hele toon onder D.' },
          { kind: 'tap', prompt: 'Bouw C7.', answer: { chord: 'C7' }, range: [57, 79], hint: 'C-E-G + Bb.' },
          {
            kind: 'play',
            title: 'Dominanten die oplossen',
            body: 'Elk dominant-septiemakkoord lost op naar het akkoord een kwint lager. Voel hoe elk paar "landt".',
            chart: 'G7 | C | D7 | G | C7 | F',
            style: 'seventh',
            bpm: 64,
          },
        ],
      },
      {
        id: 'u2-m7',
        title: 'Mineur-septiem en halfverminderd',
        subtitle: 'Zachte kleuren: m7 en m7♭5',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `**Dm7** = D – F – A – C: een mineurdrieklank met een kleine septiem. Zacht, warm en een tikje melancholiek. Het meest gespeelde akkoord in jazz.

**Bm7♭5** (halfverminderd, ook wel Bø) = B – D – F – A: net als m7, maar met een **verlaagde kwint**. Hij klinkt weemoedig en leidt vaak naar een mineurakkoord.`,
            show: { chord: 'Dm7', style: 'root', labels: 'interval' },
          },
          {
            kind: 'listen',
            items: [
              { label: 'Dm', chord: 'Dm', style: 'root' },
              { label: 'Dm7', chord: 'Dm7', style: 'root' },
              { label: 'Bdim', chord: 'Bdim', style: 'root' },
              { label: 'Bm7♭5', chord: 'Bm7b5', style: 'root' },
            ],
          },
          { kind: 'tap', prompt: 'Bouw Am7.', answer: { chord: 'Am7' }, range: [57, 79] },
          { kind: 'tap', prompt: 'Bouw Em7.', answer: { chord: 'Em7' }, range: [60, 79] },
          { kind: 'tap', prompt: 'Bouw Bm7♭5.', answer: { chord: 'Bm7b5' }, range: [57, 79], hint: 'B-D-F-A: alleen witte toetsen.' },
          {
            kind: 'choice',
            prompt: 'Welk akkoord heeft een kleine terts, een verlaagde kwint en een kleine septiem?',
            options: ['m7', 'm7♭5', 'dim7', '7'],
            correct: 1,
            explain: 'Dat is het halfverminderde akkoord. Bij dim7 is ook de septiem nog een halve toon verlaagd.',
          },
        ],
      },
      {
        id: 'u2-familie',
        title: 'De akkoordfamilie van een toonsoort',
        subtitle: 'Welk septiemakkoord hoort waar?',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Stapel tertsen op elke toon van C-majeur, met alleen witte toetsen, en je krijgt zeven septiemakkoorden:

**Cmaj7 – Dm7 – Em7 – Fmaj7 – G7 – Am7 – Bm7♭5**

Dit patroon geldt in **elke** majeurtoonsoort:
- **I en IV** → maj7
- **ii, iii en vi** → m7
- **V** → 7 (dominant)
- **vii** → m7♭5

Ken je dit rijtje, dan weet je bij elk lied meteen welke septiem bij welk akkoord past.`,
          },
          {
            kind: 'listen',
            title: 'De familie van C',
            items: [
              { label: 'I', chord: 'Cmaj7', style: 'close', caption: 'Cmaj7' },
              { label: 'ii', chord: 'Dm7', style: 'close', caption: 'Dm7' },
              { label: 'iii', chord: 'Em7', style: 'close', caption: 'Em7' },
              { label: 'IV', chord: 'Fmaj7', style: 'close', caption: 'Fmaj7' },
              { label: 'V', chord: 'G7', style: 'close', caption: 'G7' },
              { label: 'vi', chord: 'Am7', style: 'close', caption: 'Am7' },
              { label: 'vii', chord: 'Bm7b5', style: 'close', caption: 'Bm7♭5' },
            ],
          },
          { kind: 'choice', prompt: 'Welk septiemakkoord hoort op de V in G-majeur?', options: ['Dmaj7', 'D7', 'Dm7', 'Dm7♭5'], correct: 1, explain: 'De V is altijd een dominant-septiemakkoord: D7 (D–F#–A–C).' },
          { kind: 'choice', prompt: 'Wat is de ii in F-majeur?', options: ['Gm7', 'G7', 'Gmaj7', 'Dm7'], correct: 0, explain: 'De tweede trap van F is G, en de ii is altijd m7: Gm7.' },
          { kind: 'tap', prompt: 'Bouw de IV van G-majeur als septiemakkoord.', answer: { chord: 'Cmaj7' }, range: [55, 79], hint: 'De vierde toon van G-majeur is C. De IV krijgt een grote septiem.' },
        ],
      },
    ],
  },
  {
    id: 'u3',
    number: 3,
    title: 'Liedjes jazzy maken',
    subtitle: 'Van de akkoorden in je bundel naar jazzakkoorden die nog steeds passen',
    lessons: [
      {
        id: 'u3-patroon',
        title: 'Van drieklank naar septiem',
        subtitle: 'Het lofprijzingspatroon in jazzjasje',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Talloze Opwekking- en Sela-liederen draaien op hetzelfde rondje: **I – V – vi – IV**. In G is dat [[G]] – [[D]] – [[Em]] – [[C]].

De eerste jazzstap is simpel: geef elk akkoord de septiem uit zijn familie.
- G is de I → [[Gmaj7]]
- D is de V → [[D7]]
- Em is de vi → [[Em7]]
- C is de IV → [[Cmaj7]]

Tik op een akkoordnaam om hem te horen.`,
          },
          { kind: 'jazzify', songId: 'patroon-lofprijzing', levels: [0, 1], body: 'Vergelijk het origineel met de septiemversie. Tik op een akkoord voor de uitleg.' },
          { kind: 'play', title: 'Speel het rondje met septiemen', chart: 'Gmaj7 | D7 | Em7 | Cmaj7', style: 'seventh', bpm: 62 },
          {
            kind: 'choice',
            prompt: 'Waarom past Gmaj7 nog steeds in een lied waar "G" boven staat?',
            options: ['Omdat G–B–D er nog helemaal in zit', 'Omdat jazz altijd past', 'Omdat F# de grondtoon is'],
            correct: 0,
            explain: 'Het oorspronkelijke akkoord blijft volledig intact. De septiem is een extra kleurlaag erbovenop, en daarom blijft het lied herkenbaar.',
          },
        ],
      },
      {
        id: 'u3-melodie',
        title: 'maj7 of 6? Luister naar de melodie',
        subtitle: 'De belangrijkste regel bij het jazzy maken van liederen',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            body: `Er is één valkuil: zingt de melodie **de grondtoon** van een I- of IV-akkoord, dan schuurt de grote septiem (een halve toon lager) daar lelijk tegen.

De oplossing: gebruik dan het **sextakkoord** (6). [[G6]] = G – B – D – **E**. Net zo jazzy, maar zonder botsing.

De Jazz-maker in deze app past deze regel automatisch toe.`,
          },
          {
            kind: 'listen',
            title: 'Melodie G boven…',
            items: [
              { label: 'Gmaj7', notes: [43, 59, 62, 66, 67], caption: 'F# schuurt tegen de G in de melodie' },
              { label: 'G6', notes: [43, 59, 62, 64, 67], caption: 'rustig en jazzy' },
            ],
          },
          { kind: 'choice', prompt: 'De melodie zingt een C, en in je bundel staat een C-akkoord. Wat kies je?', options: ['Cmaj7', 'C6', 'C7'], correct: 1, explain: 'De B van Cmaj7 zou een halve toon onder de melodietoon C schuren. C6 (met A) klinkt rijk zonder botsing. C7 zou de functie veranderen: dat akkoord wil naar F.' },
          {
            kind: 'text',
            body: `De andere akkoorden zijn veiliger:
- **V → 7** past bijna altijd
- **ii, iii, vi → m7** past bijna altijd

Alleen bij I en IV moet je even naar de melodie luisteren.`,
          },
        ],
      },
      {
        id: 'u3-psalm',
        title: 'Psalm 134 in jazzjasje',
        subtitle: 'Een Geneefse melodie, nieuwe harmonie',
        minutes: 6,
        steps: [
          {
            kind: 'text',
            body: `Psalm 134 heeft dezelfde melodie als het bekende "Old Hundredth" (Louis Bourgeois, 1551). We laten de melodie precies zoals hij is, en veranderen alleen de akkoorden eronder.

Kijk in de Jazz-maker hieronder naar de akkoorden waar de melodie op de grondtoon zit: daar kiest de app een 6 in plaats van maj7.`,
          },
          { kind: 'jazzify', songId: 'psalm-134', levels: [0, 1, 2], body: 'Speel het origineel en daarna niveau 1 en 2. Tik op akkoorden voor uitleg.' },
          {
            kind: 'play',
            title: 'Speel Psalm 134 met septiemen',
            body: 'Speel links de grondtoon en rechts het septiemakkoord. De app speelt desgewenst de melodie mee.',
            songId: 'psalm-134',
            level: 1,
            style: 'seventh',
            bpm: 60,
          },
        ],
      },
      {
        id: 'u3-eigen',
        title: 'Jouw eigen lied',
        subtitle: 'Opwekking, Sela of een lied uit de bundel',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De melodieën van Opwekking- en Sela-liederen zijn auteursrechtelijk beschermd, dus die staan niet in de app. Maar **akkoorden** kun je zelf overnemen uit je eigen bundel. De Jazz-maker maakt er dan jazzakkoorden van, met uitleg.

Zo schrijf je het in:
- maten scheiden met **|**
- akkoorden binnen een maat met een spatie
- een **slash-akkoord** zoals [[D/F#]] betekent: D-akkoord met F# in de bas

Voorbeeld: \`G D/F# | Em C | G D | C\``,
          },
          { kind: 'jazzify', songId: 'patroon-dalende-bas', levels: [0, 1, 2], body: 'Dit patroon met een dalende bas zit in veel aanbiddingsliederen. Let op hoe de slash-akkoorden hun bastoon houden.' },
          { kind: 'link', title: 'Nu jij', body: 'Pak je bundel, kies een lied dat je goed kent en typ de akkoorden van het refrein in de Jazz-maker.', to: '/jazzmaker?nieuw=1', label: 'Open de Jazz-maker' },
        ],
      },
    ],
  },
  {
    id: 'u4',
    number: 4,
    title: 'Sneller noten lezen',
    subtitle: 'Ankernoten, intervallen en akkoorden herkennen',
    lessons: [
      {
        id: 'u4-anker',
        title: 'Ankernoten: nooit meer tellen',
        subtitle: 'De snelste manier om noten te lezen',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `De meeste mensen tellen lijntjes ("E-G-B-D-F…"). Dat is traag. Snelle lezers kennen een paar **ankernoten** uit hun hoofd en lezen de rest als "een stapje vanaf het anker".

**Vioolsleutel:** de sleutel krult om de **G4** (tweede lijn). Verder de **C5** (derde tussenruimte) en de centrale **C4** (hulplijntje eronder).`,
          },
          { kind: 'staffshow', clef: 'treble', items: [{ notes: ['C4'], below: 'C4' }, { notes: ['G4'], below: 'G4' }, { notes: ['C5'], below: 'C5' }] },
          { kind: 'staff', prompt: 'Welke toets is dit? Tik hem aan.', notes: ['G4'], clef: 'treble', explain: 'De G-sleutel krult om deze lijn: G4.' },
          { kind: 'staff', prompt: 'En deze? Eén stapje boven het anker.', notes: ['A4'], clef: 'treble', explain: 'Eén tussenruimte boven de G-lijn: A4.' },
          {
            kind: 'text',
            body: `**Bassleutel:** de twee puntjes van de F-sleutel omsluiten de **F3**. Verder de **C3** (tweede tussenruimte) en de centrale **C4** (hulplijntje erboven).`,
          },
          { kind: 'staffshow', clef: 'bass', items: [{ notes: ['C3'], below: 'C3' }, { notes: ['F3'], below: 'F3' }, { notes: ['C4'], below: 'C4' }] },
          { kind: 'staff', prompt: 'Welke toets is dit?', notes: ['E3'], clef: 'bass', explain: 'Eén stapje onder het F-anker: E3.' },
          { kind: 'link', title: 'Dagelijks trainen', body: 'Sneller lezen is een kwestie van een paar minuten per dag. De Notenlezen-trainer begint precies met deze ankernoten en houdt je tempo bij.', to: '/notenlezen', label: 'Naar de trainer' },
        ],
      },
      {
        id: 'u4-intervallen',
        title: 'Intervallen zien',
        subtitle: 'Lees vormen in plaats van losse noten',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            body: `Snelle lezers lezen niet elke noot apart. Ze zien **afstanden**:
- lijn → tussenruimte ernaast = **secunde** (stapje)
- lijn → volgende lijn = **terts** (sprongetje)
- lijn → lijn met één lijn ertussen = **kwint**

Lees de eerste noot, en "zie" daarna de rest. Je hand weet vanzelf hoe ver het is.`,
          },
          { kind: 'staffshow', clef: 'treble', items: [{ notes: ['E4', 'F4'], below: 'secunde' }, { notes: ['E4', 'G4'], below: 'terts' }, { notes: ['E4', 'B4'], below: 'kwint' }] },
          { kind: 'choice', prompt: 'Welk interval zie je?', options: ['secunde', 'terts', 'kwart', 'kwint'], correct: 1, explain: 'Twee lijnen direct boven elkaar: een terts.', staff: { notes: ['D4', 'F4'], clef: 'treble' } },
          { kind: 'choice', prompt: 'En dit?', options: ['terts', 'kwart', 'kwint', 'sext'], correct: 2, explain: 'Lijn naar lijn met één lijn ertussen: een kwint.', staff: { notes: ['G4', 'D5'], clef: 'treble' } },
        ],
      },
      {
        id: 'u4-akkoorden',
        title: 'Akkoorden op de balk',
        subtitle: 'Sneeuwpoppen herkennen',
        minutes: 4,
        steps: [
          {
            kind: 'text',
            body: `Een akkoord in grondligging ziet eruit als een **sneeuwpop**: alle noten op lijnen, of alle noten in tussenruimtes. De onderste noot is de grondtoon.

Een septiemakkoord is gewoon een sneeuwpop met vier bollen.`,
          },
          { kind: 'staffshow', clef: 'treble', items: [{ notes: ['C4', 'E4', 'G4', 'B4'], above: 'Cmaj7' }, { notes: ['D4', 'F4', 'A4', 'C5'], above: 'Dm7' }, { notes: ['G4', 'B4', 'D5', 'F5'], above: 'G7' }] },
          { kind: 'choice', prompt: 'Welk akkoord staat hier?', options: ['F', 'Am', 'Dm', 'C'], correct: 0, explain: 'F – A – C: drie tussenruimtes, grondtoon F.', staff: { notes: ['F4', 'A4', 'C5'], clef: 'treble', chord: true } },
          { kind: 'choice', prompt: 'En dit septiemakkoord?', options: ['Gmaj7', 'G7', 'Bm7♭5', 'Em7'], correct: 1, explain: 'G – B – D – F: vier lijnen, grondtoon G, met kleine septiem F. Dat is G7.', staff: { notes: ['G4', 'B4', 'D5', 'F5'], clef: 'treble', chord: true } },
        ],
      },
    ],
  },
  {
    id: 'u5',
    number: 5,
    title: 'De linkerhand',
    subtitle: 'Van één bastoon naar shells, voicings en een wandelende bas',
    lessons: [
      {
        id: 'u5-shell17',
        title: 'Shells: grondtoon + septiem',
        subtitle: 'Het skelet van elk jazzakkoord',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Tot nu toe speelt je linkerhand één bastoon. De eerste stap richting jazz: speel er de **septiem** bij. Grondtoon + septiem heet een **shell** (skelet).

De shell zegt al bijna alles over het akkoord: maj7, 7 of m7. Je rechterhand is daardoor vrij voor kleur of melodie.`,
            show: { chord: 'Cmaj7', style: 'shell', labels: 'interval' },
          },
          {
            kind: 'listen',
            items: [
              { label: 'Cmaj7', notes: [48, 59], caption: 'C + B' },
              { label: 'Dm7', notes: [50, 60], caption: 'D + C' },
              { label: 'G7', notes: [43, 53], caption: 'G + F' },
            ],
          },
          { kind: 'tap', prompt: 'Tik de shell 1–7 voor F7 (twee toetsen).', answer: { pcs: [5, 3] }, range: [41, 64], hint: 'F en de kleine septiem: een hele toon onder F, dus Eb.' },
          { kind: 'play', title: 'ii – V – I met shells', body: 'Links de shell, rechts de overige tonen. Speel rustig.', chart: 'Dm7 | G7 | Cmaj7 | Cmaj7', style: 'shell', bpm: 60 },
        ],
      },
      {
        id: 'u5-shell13',
        title: '1–3 en 1–7 afwisselen',
        subtitle: 'Zo beweegt je hand bijna niet',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Wissel shells af: soms **1–7**, soms **1–3**. In een ii–V–I:

- [[Dm7]]: D + **C** (1–7)
- [[G7]]: G + **B** (1–3)
- [[Cmaj7]]: C + **B** (1–7)

De bovenste noot gaat van C naar B en blijft dan liggen. Minimale beweging, maximale soepelheid. De app kiest dit automatisch.`,
          },
          { kind: 'tap', prompt: 'Tik de shell 1–3 voor G7.', answer: { pcs: [7, 11] }, range: [41, 64], hint: 'G en zijn grote terts.' },
          { kind: 'play', title: 'Twee ii–V–I’s', chart: 'Dm7 | G7 | Cmaj7 | Cmaj7 | Gm7 | C7 | Fmaj7 | Fmaj7', style: 'shell', bpm: 64 },
        ],
      },
      {
        id: 'u5-tweehanden',
        title: 'Twee handen: rechts de kleur',
        subtitle: 'De volle jazzklank',
        minutes: 5,
        steps: [
          {
            kind: 'text',
            body: `Nu wordt het mooi. Links de shell **1–7**, rechts drie kleurtonen: **3 – 5 – 9** (of bij een dominant **3 – 13 – 9**).

- Cmaj9: links C + B, rechts E – G – D
- Dm9: links D + C, rechts F – A – E
- G13: links G + F, rechts B – E – A

Dit is de klank die je herkent van jazzpianisten in een rustige ballad.`,
            show: { chord: 'Cmaj9', style: 'twoHand', labels: 'interval' },
          },
          {
            kind: 'listen',
            items: [
              { label: 'Dm9', chord: 'Dm9', style: 'twoHand' },
              { label: 'G13', chord: 'G13', style: 'twoHand' },
              { label: 'Cmaj9', chord: 'Cmaj9', style: 'twoHand' },
            ],
          },
          { kind: 'play', title: 'ii – V – I met twee handen', chart: 'Dm9 | G13 | Cmaj9 | Cmaj9', style: 'twoHand', bpm: 58 },
        ],
      },
      {
        id: 'u5-walking',
        title: 'Wandelende bas: eerste stapjes',
        subtitle: 'Vier kwartnoten per maat',
        minutes: 6,
        steps: [
          {
            kind: 'text',
            body: `Een **walking bass** loopt in kwartnoten. Een eenvoudig recept per maat:

**1 – 3 – 5 – nadering**

De vierde noot ligt een **halve toon** naast de grondtoon van het volgende akkoord, erboven of eronder. Zo "loopt" de bas er vanzelf naartoe.`,
          },
          { kind: 'melody', title: 'Walking bass: vier maten blues in F', body: 'Kijk hoe de laatste noot van elke maat naar de volgende grondtoon leidt.', melody: 'F2:1 A2:1 C3:1 B2:1 | Bb2:1 D3:1 F3:1 E3:1 | F3:1 Eb3:1 C3:1 Db3:1 | C3:1 E3:1 G3:1 Gb3:1 | F3:4', bpm: 80, hand: 'L', chords: 'F7 | Bb7 | F7 | C7 | F7' },
          { kind: 'trio', title: 'Jij bent de bassist', body: 'Het trio speelt alleen drums. Speel jij de walking bass mee met je linkerhand, en verzin zelf de noten met het recept 1 – 3 – 5 – nadering.', songId: 'blues-f', bpm: 84, bass: false, piano: false, drums: true },
        ],
      },
    ],
  },
];

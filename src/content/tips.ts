export const TIPS: string[] = [
  'Speel de grondtoon links laag en de septiem rechts hoog. Dan klinkt een maj7-akkoord warm in plaats van schurend.',
  'Twee noten in de linkerhand (1 en 7) zeggen al bijna alles over een akkoord. Laat de rest aan je rechterhand.',
  'Een V7-akkoord wil altijd een kwint omlaag. Weet je waar een lied naartoe gaat, dan weet je ook welke dominant je ervoor kunt zetten.',
  'Lees noten vanaf een anker (G4, C4, F3) in plaats van lijntjes te tellen. Na een week merk je het verschil.',
  'In swing klap je op 2 en 4. Doe het even terwijl je een opname luistert: je voelt meteen waar de groove zit.',
  'Stilte is ook muziek. Laat bij het improviseren af en toe een maat leeg: dat klinkt juist professioneel.',
  'Zingt de melodie de grondtoon? Kies dan 6 in plaats van maj7. Dat voorkomt een halve-toonsbotsing.',
  'Een ii–V–I klinkt het mooist als je hand zo min mogelijk beweegt. Zoek steeds de dichtstbijzijnde omkering.',
  'Speel elke dag hetzelfde akkoordrondje in een andere toonsoort. Zo leer je de kwintencirkel met je vingers.',
  'Een wandelende bas hoeft niet ingewikkeld: 1 – 3 – 5 en dan een halve toon naast de volgende grondtoon.',
  'De ♭9 op een dominant (G7♭9) geeft dat verlangende mineurgevoel. Probeer hem vlak voor een mineurakkoord.',
  'Oefen langzaam met een strak tempo. Snelheid komt vanzelf; een rommelig ritme verdwijnt niet vanzelf.',
  'Het 6/9-akkoord is het favoriete slotakkoord van jazzpianisten: open, stralend, en het past altijd op de grondtoon.',
  'Bij een gospel-"amen" wordt het IV-akkoord even mineur: C – Cm6 – G. Ontroerend simpel.',
];

export function tipOfDay(d = new Date()) {
  const n = Math.floor(d.getTime() / 86400000);
  return TIPS[n % TIPS.length];
}

// Sachen mit `master: n` kann man nicht kaufen: 1 = ganze Stadt, 2 = alle Sterne, 3 = Klotz-König besiegt (js/master.js).
// Alles, was man für die Spielfigur anziehen oder mit Münzen freischalten kann. Wie es aussieht, steht in js/figur.js.
// Gekauftes merkt sich der Lernstand als `kind:id`. Kennungen deshalb nie umbenennen.
export const SKINS = { hell: '#ffe0c4', sand: '#f2c79b', honig: '#d99a5b', kakao: '#8a5a3b', nuss: '#5b3a28', mint: '#7fe0b8', lila: '#b79bff', himmel: '#8fd0ff' };
export const COLORS = { blau: '#3b82ff', rot: '#ff4d4d', gruen: '#2fc46b', gelb: '#ffc533', pink: '#ff6fb5', orange: '#ff8a2b', lila: '#8d6bff', tuerkis: '#2bd4c4', weiss: '#eef1f6', nacht: '#2b3045' };
// Hosen haben mehr Farben, darunter Jeansblau
export const HOSENFARBEN = { nacht: '#2b3045', jeans: '#3f6fb5', blau: '#3b82ff', hellblau: '#8fcaff', tuerkis: '#2bd4c4', gruen: '#2fc46b', oliv: '#6f7f3a', gelb: '#ffc533', orange: '#ff8a2b', rot: '#ff4d4d', pink: '#ff6fb5', lila: '#8d6bff', braun: '#8a5a34', beige: '#dcc299', weiss: '#eef1f6', grau: '#8e96a8', schwarz: '#1d1e26' };
export const HAARE = { schwarz: '#23212b', braun: '#6b4226', kastanie: '#9a4f24', blond: '#f2cf63', rot: '#d9562b', grau: '#c9ced9', pink: '#ff6fb5', lila: '#8d6bff', blau: '#3b9bff', tuerkis: '#2bd4c4', gruen: '#4fd06b' };

const ohne = { id: 'none', name: 'Ohne', price: 0 };
const it = (id, name, price) => ({ id, name, price });
export const HATS = [
  ohne, it('cap', 'Kappe', 40), it('schleife', 'Schleife', 40), it('beanie', 'Mütze', 60), it('blumen', 'Blumenkranz', 80), it('phones', 'Kopfhörer', 90), it('koch', 'Kochmütze', 110), it('party', 'Partyhut', 120),
  it('winter', 'Weihnachtsmütze', 130), it('cowboy', 'Cowboyhut', 150), it('propeller', 'Propellermütze', 170), it('viking', 'Wikingerhelm', 180), it('zylinder', 'Zylinder', 190), it('pirat', 'Piratenhut', 220), it('wizard', 'Zauberhut', 240),
  it('tiara', 'Diadem', 260), it('ritter', 'Ritterhelm', 300), it('astro', 'Astronautenhelm', 350), it('crown', 'Krone', 400), it('diamant', 'Diamantkrone', 800),
  { id: 'master', name: 'Master-Krone', price: 0, master: 1 },
];
export const PETS = [
  ohne, it('hund', 'Klotzhund', 80), it('cat', 'Würfelkatze', 100), it('hase', 'Hoppelhase', 120), it('chick', 'Klotzküken', 150), it('schleim', 'Wackelschleim', 170), it('pinguin', 'Pinguin', 190), it('fuchs', 'Fuchs', 210), it('robot', 'Mini-Robo', 220),
  it('panda', 'Panda', 240), it('axolotl', 'Axolotl', 280), it('geist', 'Kleiner Geist', 300), it('dragon', 'Baby-Drache', 350), it('hai', 'Landhai', 400), it('einhorn', 'Einhorn', 450), it('ufo', 'Mini-Ufo', 520), it('phoenix', 'Feuervogel', 650),
  { id: 'master', name: 'Goldener Drache', price: 0, master: 2 }, { id: 'koenig', name: 'Mini-Klotz-König', price: 0, master: 3 },
];
// Frisuren, Gesichter und einfache Kleidung kosten nichts: Jedes Kind soll gleich so aussehen können, wie es mag.
export const HAIR = [
  ohne, it('kurz', 'Kurz', 0), it('seite', 'Seitenscheitel', 0), it('stachel', 'Stachelig', 0), it('locken', 'Locken', 0), it('bob', 'Bob', 0), it('lang', 'Lang', 0), it('zopf', 'Pferdeschwanz', 0), it('zoepfe', 'Zwei Zöpfe', 0), it('dutt', 'Dutt', 0), it('flechten', 'Flechtzöpfe', 0),
  it('iro', 'Irokese', 90), it('rasta', 'Rastazöpfe', 110), it('puffs', 'Zwei Puschel', 110), it('riesig', 'Riesenlocken', 160), it('regenbogen', 'Regenbogenhaar', 260), it('kristall', 'Kristallhaar', 320), it('flamme', 'Flammenhaar', 380),
];
export const FACES = [
  it('none', 'Normal', 0), it('wimpern', 'Wimpern', 0), it('sprossen', 'Sommersprossen', 0), it('backen', 'Rosa Backen', 0), it('frech', 'Frech', 0), it('stern', 'Sternaugen', 120), it('katze', 'Katzengesicht', 140), it('robo', 'Robotergesicht', 200),
];
export const BEARDS = [
  { ...ohne, name: 'Ohne Bart' }, it('schnurr', 'Schnurrbart', 50), it('ziege', 'Ziegenbart', 60), it('voll', 'Vollbart', 80), it('zwirbel', 'Zwirbelbart', 120), it('nikolaus', 'Nikolausbart', 150),
];
export const GLASSES = [
  ohne, it('rund', 'Runde Brille', 50), it('eckig', 'Schlaue Brille', 60), it('klappe', 'Augenklappe', 80), it('sonne', 'Sonnenbrille', 100), it('herz', 'Herzbrille', 140), it('taucher', 'Taucherbrille', 150), it('stern', 'Sternbrille', 160), it('ski', 'Skibrille', 170), it('pixel', 'Pixelbrille', 200), it('visier', 'Leuchtvisier', 280),
];
export const EARS = [
  ohne, it('baer', 'Bärenohren', 80), it('katze', 'Katzenohren', 90), it('hase', 'Hasenohren', 110), it('elf', 'Elfenohren', 120), it('fuchs', 'Fuchsohren', 130), it('hoerner', 'Teufelshörner', 170), it('einhorn', 'Einhorn-Horn', 230), it('antenne', 'Alien-Fühler', 180),
];
// T-Shirts mit Spruch, gemalt in js/druck.js. Sie zählen als Kleidung.
export const SHIRTS = [
  it('stress', '„Kein Stress“', 0), it('star', '„Super Star“', 0), it('bigvibe', '„Big Vibe“', 50), it('levelup', '„Level Up“', 60), it('chill', '„Chill mal“', 70), it('pizza', '„Pizza-Profi“', 70), it('dino', '„Dino Power“', 80), it('girl', '„Girl Power“', 80),
  it('boom', '„Boom!“', 90), it('mathe', '„Mathe Boss“', 100), it('gameon', '„Game On“', 110), it('secret', '„Streng geheim“', 120), it('loading', '„Cool lädt …“', 130), it('stark', '„Mega stark“', 140), it('eins', '„1 + 1 = cool“', 150), it('onfire', '„On Fire“', 180),
  { id: 'master', name: 'Master-Shirt', price: 0, master: 1 }, { id: 'koenig', name: '„König besiegt“', price: 0, master: 3 },
].map((x) => ({ ...x, druck: true }));
export const OUTFITS = [
  it('none', 'T-Shirt', 0), it('streifen', 'Streifenshirt', 0), it('kleid', 'Kleid', 0), it('rock', 'Shirt mit Rock', 0), it('hoodie', 'Hoodie', 80), it('latz', 'Latzhose', 90), it('trikot', 'Trikot Nummer 10', 110), it('blumenkleid', 'Blumenkleid', 130), it('leder', 'Lederjacke', 180), it('tutu', 'Ballettkleid', 190), it('ninja', 'Ninja', 220),
  it('held', 'Superheld', 250), it('anzug', 'Anzug mit Fliege', 260), it('ballkleid', 'Glitzer-Ballkleid', 320), it('ritter', 'Ritterrüstung', 360), it('astro', 'Raumanzug', 420), it('gold', 'Goldrüstung', 900),
  ...SHIRTS,
];
// Hosen passen zu jedem Oberteil. „Passend zum Outfit“ lässt die Beine so, wie das Outfit sie vorgibt.
export const HOSEN = [
  it('none', 'Passend zum Outfit', 0), it('lang', 'Lange Hose', 0), it('kurz', 'Kurze Hose', 0), it('jeans', 'Jeans', 0), it('jogging', 'Jogginghose', 40), it('herzen', 'Herzchen-Hose', 60), it('cargo', 'Taschenhose', 70), it('schlag', 'Schlaghose', 80), it('karo', 'Karohose', 90), it('sterne', 'Sternen-Leggings', 100),
  it('risse', 'Löcher-Jeans', 110), it('tarn', 'Tarnhose', 120), it('zebra', 'Zebrahose', 130), it('pirat', 'Piratenhose', 140), it('blitz', 'Blitzhose', 160), it('flammen', 'Flammenhose', 190), it('pluder', 'Prinzenhose', 200), it('neon', 'Neonhose', 240), it('ritter', 'Ritterbeine', 280), it('robo', 'Roboterbeine', 340), it('regenbogen', 'Regenbogenhose', 380), it('galaxie', 'Galaxiehose', 450),
];
export const BACKS = [
  ohne, it('ranzen', 'Rucksack', 80), it('umhang', 'Roter Umhang', 130), it('gitarre', 'Gitarre', 200), it('panzer', 'Schildkrötenpanzer', 210), it('schmetterling', 'Schmetterlingsflügel', 280), it('engel', 'Engelsflügel', 320), it('drache', 'Drachenflügel', 380), it('jetpack', 'Jetpack', 450), it('regenbogen', 'Regenbogenflügel', 700),
  { id: 'master', name: 'Master-Umhang', price: 0, master: 1 },
];
export const GLOWS = [
  ohne, it('blasen', 'Seifenblasen', 120), it('schnee', 'Schneeflocken', 140), it('herzen', 'Herzchen', 180), it('schimmer', 'Goldschimmer', 250), it('sterne', 'Sternenkreis', 280), it('heilig', 'Heiligenschein', 300), it('noten', 'Musiknoten', 220), it('feuer', 'Feuerfunken', 380), it('regenbogen', 'Regenbogenring', 550),
  { id: 'master', name: 'Master-Glanz', price: 0, master: 1 },
];
// Ausrüstung für die rechte und die linke Hand
export const HANDS = [
  ohne, it('holz', 'Holzschwert', 60), it('stab', 'Zauberstab', 100), it('fackel', 'Fackel', 110), it('mikro', 'Mikrofon', 120), it('hacke', 'Spitzhacke', 140), it('lolli', 'Riesenlolli', 150), it('schwert', 'Ritterschwert', 180), it('bogen', 'Bogen', 210), it('dreizack', 'Dreizack', 260),
  it('hammer', 'Donnerhammer', 300), it('eis', 'Eisschwert', 340), it('leucht', 'Leuchtschwert', 380), it('feuer', 'Flammenschwert', 440), it('zepter', 'Königszepter', 480), it('diamant', 'Diamantschwert', 600), it('regenbogen', 'Regenbogenschwert', 850),
  { id: 'master', name: 'Master-Schwert', price: 0, master: 2 },
];
export const SHIELDS = [
  ohne, it('holz', 'Holzschild', 60), it('ritter', 'Ritterschild', 160), it('stern', 'Sternenschild', 220), it('eis', 'Eisschild', 290), it('drache', 'Drachenschild', 360), it('energie', 'Energieschild', 500),
];
/** Alle Arten von Sachen: Schlüssel wie im Lernstand */
export const WAREN = { hair: HAIR, face: FACES, beard: BEARDS, glasses: GLASSES, hat: HATS, ears: EARS, outfit: OUTFITS, hose: HOSEN, back: BACKS, hand: HANDS, shield: SHIELDS, pet: PETS, glow: GLOWS };

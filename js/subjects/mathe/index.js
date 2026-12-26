import * as G from './generators.js';
import { diagnose, FEHLER } from './diagnose.js';
import { beispiel, aehnlich } from './beispiel.js';
import { auswahl } from './auswahl.js';
import { grund } from './grund.js';

const Z = { base: 10 }, H = { base: 100 };
const S100 = { span: 1000, step: 100, lab: 500 };
const S50 = { span: 1000, step: 50, lab: 100, mult: 50 };
const S10 = { span: 200, step: 10, lab: 100 };
const S1 = { span: 20, step: 1, lab: 10 };

// Ein Level mischt mehrere Aufgabenarten: [Generator, Optionen]. `spiel` ist die 3D-Szene dazu (js/scenes.js).
// `titel` ist die Szene auf dem Titelbild der Welt. Bilder neu erzeugen: siehe README.
const worlds = [
  {
    id: 'nachbarn', name: 'Nachbar-Insel', topic: 'Nachbarzahlen', theme: 'insel', titel: 'haus',
    about: 'Finde Vorgänger, Nachfolger, Nachbarzehner und Nachbarhunderter.',
    intro: {
      text: ['Jede Zahl hat Nachbarn. Bei der 347 sind das 346 und 348.', 'Nachbarzehner sind die vollen Zehner davor und danach: 340 und 350.', 'Nachbarhunderter sind die vollen Hunderter: 300 und 400.'],
      view: { v: 'line', min: 340, max: 350, step: 1, labels: [340, 350], mark: 347 },
    },
    levels: [
      { name: 'Vorgänger und Nachfolger', spiel: 'huepfen', tasks: [[G.nachbarzahl]] },
      { name: 'Über die Grenze', spiel: 'tore', tasks: [[G.nachbarzahl, { cross: true }]] },
      { name: 'Nachbarzehner', spiel: 'haus', tasks: [[G.nachbarzehner]] },
      { name: 'Nachbarhunderter und Mix', spiel: 'riese', tasks: [[G.nachbarhunderter], [G.nachbarhunderter], [G.nachbarzehner], [G.nachbarzahl, { cross: true }]] },
    ],
  },
  {
    id: 'stellen', name: 'Stellenwert-Fabrik', topic: 'Stellenwerttafel', theme: 'fabrik', titel: 'rakete',
    about: 'Baue Zahlen aus Hundertern, Zehnern und Einern.',
    intro: {
      text: ['Jede Ziffer hat ihren Platz: H wie Hunderter, Z wie Zehner, E wie Einer.', '3 Hunderter, 0 Zehner und 5 Einer sind 305.', 'Ist eine Stelle leer, schreibst du dort eine 0.'],
      view: { v: 'plaettchen', d: [3, 0, 5] },
    },
    levels: [
      { name: 'Zahlen bauen', spiel: 'haus', tasks: [[G.bloecke]] },
      { name: 'Die Stellenwerttafel', spiel: 'rakete', tasks: [[G.tafelLesen], [G.tafelSchreiben]] },
      { name: 'Zerlegen und Zahlwörter', spiel: 'tore', tasks: [[G.zerlegen], [G.wort]] },
      { name: 'Vorsicht, Null!', spiel: 'riese', tasks: [[G.durcheinander], [G.tafelLesen, { nullen: true }], [G.plaettchenDazu], [G.tafelSchreiben, { nullen: true }]] },
    ],
  },
  {
    id: 'tafel', name: 'Tafel-Turm', topic: 'Hundertertafel und Tausenderfeld', kurz: 'Hundertertafel', theme: 'turm', titel: 'turm',
    about: 'Klettere durch die Hundertertafeln bis 1000.',
    intro: {
      text: ['Ein Feld nach unten: 10\u00a0mehr. Ein Feld nach oben: 10\u00a0weniger.', 'Ein Feld nach rechts: 1\u00a0mehr. Ein Feld nach links: 1\u00a0weniger.', 'Merke: Unten sind die größeren Zahlen!'],
      view: { v: 'kompass' },
    },
    levels: [
      { name: 'Lücken füllen', spiel: 'tiere', tasks: [[G.tafelLuecken], [G.leporello]] },
      { name: 'Kleine Ausschnitte', spiel: 'turm', tasks: [[G.ausschnitt]] },
      { name: 'Große Ausschnitte', spiel: 'rennen', tasks: [[G.ausschnitt, { form: 'gross' }], [G.ausschnitt, { form: 'gross' }], [G.leporello, { rand: true }]] },
      { name: 'Knobeleien', spiel: 'tore', tasks: [[G.raetsel]] },
    ],
  },
  {
    id: 'strahl', name: 'Strahl-Brücke', topic: 'Zahlenstrahl', theme: 'eis', titel: 'burg',
    about: 'Lies Zahlen ab, setze sie ein und zähle in Schritten.',
    intro: {
      text: ['Finde zuerst heraus, wie viel ein Strich wert ist.', 'Hier liegen zwischen 300 und 400 zehn Schritte. Jeder Strich ist also 10 wert.', 'Die Mitte ist ein guter Startpunkt: Hier ist es die 350.'],
      view: { v: 'line', min: 300, max: 400, step: 10, labels: [300, 350, 400], mark: 370 },
    },
    levels: [
      { name: 'Volle Hunderter', spiel: 'burg', tasks: [[G.strahlLesen, S100]] },
      { name: '50er-Schritte', spiel: 'huepfen', tasks: [[G.schritte, { step: 50 }], [G.strahlLesen, S50], [G.strahlSetzen, S50]] },
      { name: 'Zehner finden', spiel: 'rakete', tasks: [[G.strahlLesen, S10], [G.strahlSetzen, S10], [G.schritte, { step: 10 }]] },
      { name: 'Ganz genau', spiel: 'riese', tasks: [[G.strahlLesen, S1], [G.strahlSetzen, S1]] },
    ],
  },
  {
    id: 'zehner', name: 'Zehner-Zuckerland', topic: 'Runden auf Zehner', theme: 'zucker', titel: 'tore',
    about: 'Runde auf ganze Zehner.',
    intro: {
      text: ['Schau auf die Einerstelle.', '0, 1, 2, 3, 4: Du rundest ab. 5, 6, 7, 8, 9: Du rundest auf.', '146 hat eine 6 bei den Einern. Also aufrunden: 146 ≈ 150.'],
      view: { v: 'line', min: 140, max: 150, step: 1, labels: [140, 150], mark: 146, mitte: 145 },
    },
    levels: [
      { name: 'Runden bis 100', spiel: 'rennen', tasks: [[G.aufOderAb, { ...Z, art: 'klein' }], [G.runden, { ...Z, art: 'klein', linie: true }], [G.runden, { ...Z, art: 'klein', linie: true }]] },
      { name: 'Runden bis 1000', spiel: 'tore', tasks: [[G.runden, Z]] },
      { name: 'Die knifflige 5', spiel: 'tiere', tasks: [[G.runden, { ...Z, art: 'fuenf' }], [G.runden, { ...Z, art: 'fuenf' }], [G.runden, Z]] },
      { name: 'Rückwärts gedacht', spiel: 'riese', tasks: [[G.rundenRueckwaerts, Z], [G.runden, { ...Z, art: 'fuenf' }]] },
    ],
  },
  {
    id: 'hunderter', name: 'Hunderter-Vulkan', topic: 'Runden auf Hunderter', theme: 'vulkan', titel: 'riese',
    about: 'Runde auf ganze Hunderter.',
    intro: {
      text: ['Jetzt schaust du auf die Zehnerstelle. Die Einer sind egal.', '0, 1, 2, 3, 4: Du rundest ab. 5, 6, 7, 8, 9: Du rundest auf.', '349 hat eine 4 bei den Zehnern. Also abrunden: 349 ≈ 300.'],
      view: { v: 'line', min: 300, max: 400, step: 10, labels: [300, 400], mark: 349, mitte: 350 },
    },
    levels: [
      { name: 'Mit Zahlenstrahl', spiel: 'turm', tasks: [[G.aufOderAb, H], [G.runden, { ...H, linie: true }], [G.runden, { ...H, linie: true }]] },
      { name: 'Ohne Hilfe', spiel: 'burg', tasks: [[G.runden, H]] },
      { name: 'Rund um die 50', spiel: 'tore', tasks: [[G.runden, { ...H, art: 'fuenf' }], [G.runden, { ...H, art: 'fuenf' }], [G.rundenRueckwaerts, H]] },
      { name: 'Zehner oder Hunderter?', spiel: 'riese', tasks: [[G.beidesRunden], [G.runden, Z], [G.runden, H]] },
    ],
  },
];

// Aufgaben je Welt pro Test: zusammen 20.
const MIX = { nachbarn: 3, stellen: 4, tafel: 3, strahl: 4, zehner: 3, hunderter: 3 };
const tests = [
  { id: '1', name: 'Aufwärm-Test', about: 'Leichter Einstieg', stufe: 1, levels: [1, 2], mix: MIX },
  { id: '2', name: 'Abenteuer-Test', about: 'Von leicht bis mittel', stufe: 1, levels: [2, 1, 3], mix: MIX },
  { id: '3', name: 'Profi-Test', about: 'Mittelschwer', stufe: 2, levels: [2, 3], mix: MIX },
  { id: '4', name: 'Knobel-Test', about: 'Mit kniffligen Aufgaben', stufe: 3, levels: [3, 4, 2], mix: MIX },
  { id: '5', name: 'Generalprobe', about: 'Alles gemischt, wie in der Arbeit', stufe: 2, levels: [2, 3, 4, 1], mix: MIX },
];

export default { id: 'mathe', name: 'Mathe', color: '#3b82ff', about: 'Zahlen bis 1000', worlds, grund, tests, diagnose, beispiel, aehnlich, auswahl, fehler: FEHLER };

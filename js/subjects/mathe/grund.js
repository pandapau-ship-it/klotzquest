// Grundprinzipien: die Ideen hinter den Welten, jede in zwei, drei kurzen Schritten mit Mini-Aufgaben zum Antippen.
// Ein Schritt ist { text, view }. Eine Mini-Aufgabe ist { prompt, view, input: 'ziffer'|'choice', options?, answer, hint, explain }.
// `welt` und `level` sagen, wo das Gelernte danach geübt wird. `tags` sind die Denkfehler, bei denen das Prinzip hilft.
const hze = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
const ziffern = (n, extra = {}) => ({ v: 'ziffern', d: hze(n), ...extra });
const NAME = { H: 'Hunderter', Z: 'Zehner', E: 'Einer' }, WERT = { H: 100, Z: 10, E: 1 };
// Drei verschiedene Ziffern ohne 0, damit jede Frage eindeutig ist.
function dreistellig(r) {
  let n;
  do n = r.int(123, 987); while (new Set(hze(n)).size < 3 || hze(n).includes(0));
  return n;
}
const wahl = (prompt, view, options, answer, hint, explain) => ({ prompt, view, input: 'choice', options: options.map(String), answer: String(answer), hint, explain });
const tippe = (prompt, view, answer, hint, explain) => ({ prompt, view, input: 'ziffer', answer, hint, explain });
const strahl = (n, base, extra = {}) => {
  const lo = Math.floor(n / base) * base;
  return { v: 'line', min: lo, max: lo + base, step: base / 10, labels: [lo, lo + base], mark: n, ...extra };
};

export const grund = [
  {
    id: 'plaetze', bild: 2, name: 'Jede Ziffer hat ihren Platz', zeichen: 'H Z E', welt: 'stellen', level: 2, tags: ['stellenVertauscht', 'nullStelle'],
    merke: 'Vorne die Hunderter, in der Mitte die Zehner, hinten die Einer.',
    schritte: [
      { text: 'Das ist die 347. Sie hat drei Ziffern: 3, 4 und 7. Jede Ziffer hat ihren festen Platz.', view: ziffern(347) },
      { text: 'Vorne stehen die Hunderter, in der Mitte die Zehner, hinten die Einer.', view: ziffern(347, { namen: true }) },
      { text: 'Der Platz sagt, wie viel die Ziffer wert ist: 3 große Platten, 4 Stangen und 7 kleine Würfel.', view: { v: 'bloecke', h: 3, z: 4, e: 7 } },
    ],
    aufgaben: (r) => [...r.shuffle(['H', 'Z', 'E']).map((k, i) => {
      const n = dreistellig(r);
      return tippe(`Tippe auf die ${NAME[k]}.`, ziffern(n, { namen: i === 0 }), k, 'Vorne H, in der Mitte Z, hinten E.', `Die ${hze(n)['HZE'.indexOf(k)]} steht bei den ${NAME[k]}n.`);
    }), ...r.shuffle(['H', 'Z', 'E']).slice(0, 2).map((k) => {
      const n = dreistellig(r), z = hze(n)['HZE'.indexOf(k)];
      return wahl(`Wie viel ist die ${z} hier wert?`, ziffern(n, { an: k }), [z, z * 10, z * 100], z * WERT[k], 'Schau, auf welchem Platz die Ziffer steht.', `Die ${z} steht bei den ${NAME[k]}n. Sie ist ${z * WERT[k]} wert.`);
    })],
  },
  {
    id: 'buendeln', name: 'Aus 10 wird 1', zeichen: '10 = 1', welt: 'stellen', level: 1, tags: [],
    merke: '10 Einer sind 1 Zehner. 10 Zehner sind 1 Hunderter. 10 Hunderter sind 1 Tausender.',
    schritte: [
      { text: 'Zähle die kleinen Würfel: Es sind 10 Einer. 10 Einer sind zusammen genau 1 Zehner.', view: { v: 'tausch', von: { e: 10 }, zu: { z: 1 } } },
      { text: 'Bei den Stangen ist es genauso: 10 Zehner sind zusammen 1 Hunderter.', view: { v: 'tausch', von: { z: 10 }, zu: { h: 1 } } },
    ],
    aufgaben: (r) => {
      const a = r.int(2, 9), b = r.int(2, 9);
      return [
        wahl('Wie viel ist das zusammen?', { v: 'bloecke', h: 0, z: 10, e: 0 }, [10, 100, 1000], 100, '10 Stangen kannst du gegen 1 Platte tauschen.', '10 Zehner sind 1 Hunderter, also 100.'),
        wahl(`Wie viele Einer stecken in ${a} Zehnern?`, { v: 'bloecke', h: 0, z: a, e: 0 }, [a, a * 10, a * 100], a * 10, 'In jeder Stange stecken 10 Einer.', `${a} Zehner sind ${a * 10} Einer.`),
        wahl('Wie viele Zehner sind 1 Hunderter?', { v: 'bloecke', h: 1, z: 0, e: 0 }, [1, 10, 100], 10, 'Wie viele Stangen passen auf eine Platte?', '10 Zehner sind 1 Hunderter.'),
        wahl(`Wie viele Zehner stecken in ${b} Hundertern?`, { v: 'bloecke', h: b, z: 0, e: 0 }, [b, b * 10, b * 100], b * 10, 'In jeder Platte stecken 10 Zehner.', `${b} Hunderter sind ${b * 10} Zehner.`),
        wahl('Du hast 10 Hunderter. Welche Zahl ist das?', { v: 'bloecke', h: 10, z: 0, e: 0 }, [110, 100, 1000], 1000, 'Zähle in Hundertern: 100, 200, 300 und so weiter.', '10 Hunderter sind 1 Tausender, also 1000.'),
      ];
    },
  },
  {
    id: 'voll', name: 'Volle Zehner und volle Hunderter', zeichen: '…0', welt: 'nachbarn', level: 3, tags: ['nachbarStufe', 'nullFehlt'],
    merke: 'Volle Zehner enden mit einer 0. Volle Hunderter enden mit zwei Nullen.',
    schritte: [
      { text: 'Volle Zehner enden mit einer 0. Zum Beispiel 340.', view: ziffern(340, { an: 'E' }) },
      { text: 'Volle Hunderter enden mit zwei Nullen. Zum Beispiel 300.', view: ziffern(300, { an: 'ZE' }) },
    ],
    aufgaben: (r) => {
      const z = () => {
        const h = r.int(1, 9), k = r.int(1, 9);
        return wahl('Welche Zahl ist ein voller Zehner?', null, r.shuffle([h * 100 + k * 10, h * 100 + k, h * 100 + k * 10 + r.int(1, 9)]), h * 100 + k * 10, 'Ein voller Zehner endet mit einer 0.', `${h * 100 + k * 10} endet mit einer 0.`);
      };
      const h = () => {
        const a = r.int(2, 9), k = r.int(1, 9);
        return wahl('Welche Zahl ist ein voller Hunderter?', null, r.shuffle([a * 100, a * 100 + k * 10, a * 10]), a * 100, 'Ein voller Hunderter endet mit zwei Nullen.', `${a * 100} endet mit zwei Nullen.`);
      };
      return [z(), h(), z(), h()];
    },
  },
  {
    id: 'zwischen', name: 'Zwischen zwei Nachbarn', zeichen: '◂ 7 ▸', welt: 'nachbarn', level: 3, tags: ['vertauscht', 'rundenSprung'],
    merke: 'Jede Zahl liegt zwischen zwei vollen Zehnern und zwischen zwei vollen Hundertern.',
    schritte: [
      { text: 'Die 347 liegt zwischen zwei vollen Zehnern: 340 und 350.', view: strahl(347, 10) },
      { text: 'Sie liegt auch zwischen zwei vollen Hundertern: 300 und 400.', view: strahl(347, 100) },
    ],
    aufgaben: (r) => [10, 100, 10, 100].map((base, i) => {
      let n;
      do n = r.int(210, 780); while (n % 10 === 0);
      const lo = Math.floor(n / base) * base, paar = (a) => `${a} und ${a + base}`, name = base === 10 ? 'Zehnern' : 'Hundertern';
      return wahl(`Zwischen welchen vollen ${name} liegt die ${n}?`, i < 2 ? strahl(n, base, { labels: [] }) : { v: 'gross', text: String(n) }, r.shuffle([paar(lo), paar(lo - base), paar(lo + base)]), paar(lo), `Suche den letzten vollen ${name.slice(0, -1)} vor der ${n}.`, `${n} liegt zwischen ${lo} und ${lo + base}.`);
    }),
  },
  {
    id: 'strich', name: 'Was ist ein Strich wert?', zeichen: '| | | |', welt: 'strahl', level: 3, tags: ['strahlSchritt'],
    merke: 'Schau zuerst, wie weit es von einer Zahl zur nächsten ist und wie viele Schritte dazwischen liegen.',
    schritte: [
      { text: 'Von 300 bis 400 sind es 100. Dazwischen liegen 10 Schritte. Also ist jeder Schritt 10 wert.', view: { v: 'line', min: 300, max: 400, step: 10, labels: [300, 400] } },
      { text: 'Von 300 bis 310 sind es nur 10, wieder mit 10 Schritten. Hier ist jeder Schritt 1 wert.', view: { v: 'line', min: 300, max: 310, step: 1, labels: [300, 310] } },
      { text: 'Der längere Strich zeigt die Mitte. Zwischen 300 und 400 ist das die 350.', view: { v: 'line', min: 300, max: 400, step: 10, labels: [300, 400], mitte: 350 } },
    ],
    aufgaben: (r) => {
      const wert = (span) => {
        const min = r.int(1, 8) * 100, step = span / 10;
        return wahl('Wie viel ist ein Schritt wert?', { v: 'line', min: span === 1000 ? 0 : min, max: (span === 1000 ? 0 : min) + span, step, labels: span === 1000 ? [0, 1000] : [min, min + span] }, [1, 10, 100], step, 'Wie weit ist es insgesamt? Teile das auf 10 Schritte auf.', `${span} auf 10 Schritte verteilt: Jeder Schritt ist ${step} wert.`);
      };
      const mitte = (span) => {
        const min = r.int(1, 8) * 100, m = min + span / 2;
        return wahl(`Welche Zahl liegt genau in der Mitte von ${min} und ${min + span}?`, { v: 'line', min, max: min + span, step: span / 10, labels: [min, min + span] }, r.shuffle([m, min + span / 10, min + span - span / 10]), m, 'Die Mitte ist beim längeren Strich.', `Die Mitte ist ${m}.`);
      };
      return [...r.shuffle([10, 100, 1000]).map(wert), mitte(100), mitte(10)];
    },
  },
  {
    id: 'tafel', bild: 1, name: 'Wege auf der Hundertertafel', zeichen: '▾ +10', welt: 'tafel', level: 2, tags: ['tafelRichtung'],
    merke: 'Nach unten 10 mehr, nach oben 10 weniger. Nach rechts 1 mehr, nach links 1 weniger.',
    schritte: [
      { text: 'Ein Feld nach rechts ist 1 mehr. Ein Feld nach links ist 1 weniger.', view: { v: 'tafel', cells: [{ r: 0, c: 0, n: 344 }, { r: 0, c: 1, n: 345 }, { r: 0, c: 2, n: 346 }] } },
      { text: 'Ein Feld nach unten ist 10 mehr. Ein Feld nach oben ist 10 weniger. Unten stehen also die größeren Zahlen!', view: { v: 'tafel', cells: [{ r: 0, c: 0, n: 335 }, { r: 1, c: 0, n: 345 }, { r: 2, c: 0, n: 355 }] } },
    ],
    aufgaben: (r) => r.shuffle([['nach unten', '10 mehr'], ['nach oben', '10 weniger'], ['nach rechts', '1 mehr'], ['nach links', '1 weniger']]).map(([wo, was], i) => (i % 2
      ? wahl(`Du willst ${was}. Wohin gehst du?`, { v: 'gross', text: was.replace(' mehr', '').replace(' weniger', '').replace(/^/, was.includes('mehr') ? '+ ' : '− ') }, ['nach oben', 'nach unten', 'nach links', 'nach rechts'], wo, 'Unten stehen die größeren Zahlen.', `${was[0].toUpperCase()}${was.slice(1)} heißt: ein Feld ${wo}.`)
      : wahl(`Du gehst ein Feld ${wo}. Was passiert?`, { v: 'gross', text: { unten: '▼', oben: '▲', rechts: '▶', links: '◀' }[wo.slice(5)] }, ['1 mehr', '1 weniger', '10 mehr', '10 weniger'], was, 'Unten stehen die größeren Zahlen.', `Ein Feld ${wo} ist ${was}.`))),
  },
  {
    id: 'schau', bild: 2, name: 'Runden: Auf welche Ziffer schaue ich?', zeichen: '34[7]', welt: 'zehner', auch: ['hunderter'], level: 2, tags: ['rundenStelle'],
    merke: 'Zehner runden: Schau auf die Einer. Hunderter runden: Schau auf die Zehner. Immer eine Stelle weiter hinten.',
    schritte: [
      { text: 'Du rundest auf Zehner? Dann schau auf die Einer. Hier ist das die 7.', view: ziffern(347, { namen: true, an: 'E' }) },
      { text: 'Du rundest auf Hunderter? Dann schau auf die Zehner. Hier ist das die 4. Die Einer sind jetzt egal.', view: ziffern(347, { namen: true, an: 'Z' }) },
      { text: 'Der Trick: Schau immer eine Stelle weiter hinten als das, worauf du rundest.', view: ziffern(347, { namen: true }) },
    ],
    aufgaben: (r) => [10, 100, ...r.shuffle([10, 100, 10, 100])].map((base, i) => {
      const n = dreistellig(r), k = base === 10 ? 'E' : 'Z';
      return tippe(`Du rundest auf ${base === 10 ? 'Zehner' : 'Hunderter'}. Auf welche Ziffer schaust du?`, ziffern(n, { namen: i < 2 }), k, 'Immer eine Stelle weiter hinten.', `Beim Runden auf ${base === 10 ? 'Zehner' : 'Hunderter'} zählt die ${hze(n)['HZE'.indexOf(k)]} bei den ${NAME[k]}n.`);
    }),
  },
  {
    id: 'aufab', name: 'Runden: Rauf oder runter?', zeichen: '4 ▾  5 ▴', welt: 'zehner', auch: ['hunderter'], level: 3, tags: ['runden5', 'rundenRichtung'],
    merke: 'Bei 0, 1, 2, 3, 4 rundest du ab. Bei 5, 6, 7, 8, 9 rundest du auf.',
    schritte: [
      { text: 'Bei 0, 1, 2, 3 und 4 rundest du ab. Bei 5, 6, 7, 8 und 9 rundest du auf.', view: { v: 'aufab' } },
      { text: 'Beispiel: 347 auf Zehner. Bei den Einern steht die 7. Also aufrunden, auf 350.', view: { v: 'aufab', an: 7 } },
      { text: 'Die 5 liegt genau in der Mitte. Alle haben sich geeinigt: Bei 5 wird immer aufgerundet.', view: { v: 'aufab', an: 5 } },
    ],
    aufgaben: (r) => [...r.shuffle([r.int(0, 3), r.int(6, 9), 5, 4]).map((z) =>
      wahl(`Du schaust auf eine ${z}. Was machst du?`, { v: 'gross', text: String(z) }, ['abrunden', 'aufrunden'], z < 5 ? 'abrunden' : 'aufrunden', '0 bis 4: abrunden. 5 bis 9: aufrunden.', `Bei ${z} wird ${z < 5 ? 'abgerundet' : 'aufgerundet'}.`)),
    ...[10, 100].map((base) => {
      const n = dreistellig(r), k = base === 10 ? 'E' : 'Z', z = hze(n)['HZE'.indexOf(k)];
      return wahl(`${n} auf ${base === 10 ? 'Zehner' : 'Hunderter'}: abrunden oder aufrunden?`, ziffern(n, { namen: true }), ['abrunden', 'aufrunden'], z < 5 ? 'abrunden' : 'aufrunden', `Schau auf die ${NAME[k]}.`, `Bei den ${NAME[k]}n steht eine ${z}. Also ${z < 5 ? 'abrunden' : 'aufrunden'}.`);
    })],
  },
];

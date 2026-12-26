// Macht aus angezeigtem Text gesprochenen Text. Jeder Text wird zu einem oder mehreren Stücken, und zu jedem Stück gibt es
// eine Aufnahme in assets/stimme/. Neue Texte aufnehmen: siehe tools/stimme.py.
import { zahlwort } from './subjects/mathe/zahlwort.js';

const wort = (n) => (Number(n) ? zahlwort(Number(n)) : 'null');
const gross = (s) => s[0].toUpperCase() + s.slice(1);

/** Schreibt Zahlen und Zeichen so aus, wie man sie sagt */
export const gesprochen = (text) => text && gross(text
  .replace(/(\d+)er-/g, (_, n) => `${gross(wort(n))}er`).replace(/erSchritt/g, 'erschritt')
  .replace(/(\d+) ≈ (\d+)/g, 'Aus $1 wird $2!').replaceAll('≈', 'ist ungefähr')
  .replaceAll('−', 'minus').replaceAll('+', 'plus').replaceAll('=', 'ist')
  .replace(/ bei H\b/, ' bei den Hundertern').replace(/ bei Z\b/, ' bei den Zehnern').replace(/ bei E\b/, ' bei den Einern')
  .replace(/\b([Ee]ine|[Dd]ie|[Ee]iner) (\d)(?!\d)/g, (_, a, n) => `${a} ${gross(wort(n))}`)
  .replace(/\b1 (Hunderter|Zehner|Einer|Tausender)\b/g, 'ein $1')
  .replace(/\d+/g, wort).replace(/ hundert\b/g, 'hundert').trim());

// Fragen mit beliebigen Zahlen: erst der feste Satz, dann die Zahl. So reicht eine Aufnahme für alle Zahlen.
const REGELN = [
  [/^(Meine Zahl steht .*(?:unter|über)) (\d+)\.$/, (m) => [`${m[1]} dieser Zahl.`, m[2]]],
  [/^(Auf welchem .*|Wo liegt|Zwischen welchen .* liegt) die (\d+)\?(.*)$/, (m) => [`${m[1]} diese Zahl?${m[3]}`, m[2]]],
  [/^Trage (\d+) (.*)$/, (m) => [`Trage diese Zahl ${m[2]}`, m[1]]],
  [/^Welche Zahl wird auf (\d+) gerundet\? \(ganze (\w+)\)$/, (m) => [`Welche Zahl wird auf diesen ${m[2]} gerundet?`, m[1]]],
  [/^(\d+) auf (Zehner|Hunderter): (.*)$/, (m) => [m[1], `Auf ${m[2]}: ${m[3]}`]],
  [/^(.* in der Mitte) von (\d+) und (\d+)\?$/, (m) => [`${m[1]} von diesen beiden?`, m[2], m[3]]],
  [/^\? ≈ \d+$/, () => []],
];
/** Die Stücke eines Textes in der Reihenfolge, in der sie gesprochen werden */
export function stuecke(text) {
  if (!text) return [];
  for (const [muster, teile] of REGELN) {
    const m = text.match(muster);
    if (m) return teile(m).map(stueck);
  }
  return [stueck(text)];
}
const stueck = (t) => (/^\d+$/.test(t) ? `${gross(wort(t))}.` : gesprochen(t));

// Nur gesprochen: ein freundlicher Anfang und ein Schluss um jedes Beispiel
export const AUFTAKT = ['Schau mal, so geht das!', 'Komm, wir lösen eine zusammen!', 'Pass auf, ich zeig dir, wie es geht!', 'Hier kommt ein Beispiel für dich!'];
export const ABSCHLUSS = ['Ganz einfach, oder? Jetzt du!', 'Siehst du? Das schaffst du auch!', 'Super! Und jetzt bist du dran!', 'So klappt es immer. Probier es gleich aus!'];

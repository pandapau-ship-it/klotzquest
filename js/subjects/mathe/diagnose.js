// Erkennt typische Denkfehler. Das Kind bekommt den passenden Tipp, die Eltern sehen das Muster in der Auswertung.
import { runde } from './generators.js';

export const FEHLER = {
  runden5: { eltern: 'Rundet bei einer 5 ab statt auf', kind: 'Bei einer 5 wird immer aufgerundet!' },
  rundenRichtung: { eltern: 'Rundet in die falsche Richtung', kind: 'Der andere Nachbar ist gemeint. Schau noch einmal auf die Ziffer.' },
  rundenStelle: { eltern: 'Verwechselt Zehner und Hunderter beim Runden', kind: 'Lies genau: Zehner oder Hunderter?' },
  rundenSprung: { eltern: 'Springt beim Runden zu weit', kind: 'Das ist zu weit weg. Nimm einen der beiden direkten Nachbarn.' },
  nullFehlt: { eltern: 'Vergisst eine Null am Ende', kind: 'Fast! Da fehlt eine Null am Ende.' },
  tafelRichtung: { eltern: 'Rechnet in der Hundertertafel nach unten minus statt plus 10 (oder umgekehrt)', kind: 'Andersherum: Nach unten wird die Zahl größer, nach oben kleiner.' },
  vertauscht: { eltern: 'Vertauscht Vorgänger und Nachfolger', kind: 'Die kleinere Zahl kommt nach links.' },
  nachbarStufe: { eltern: 'Rechnet bei Nachbarzehnern oder -hundertern nur plus und minus', kind: 'Gesucht sind volle Zehner oder Hunderter, also mit 0 am Ende.' },
  stellenVertauscht: { eltern: 'Vertauscht Hunderter, Zehner und Einer', kind: 'Die Ziffern stimmen, aber die Reihenfolge noch nicht.' },
  nullStelle: { eltern: 'Lässt die 0 bei einer leeren Stelle weg', kind: 'Eine Stelle ist leer. Dort gehört eine 0 hin.' },
  strahlSchritt: { eltern: 'Verzählt sich bei den Strichen am Zahlenstrahl', kind: 'Ganz nah dran! Zähle die Striche noch einmal.' },
};

const ziffern = (n) => String(n).split('').sort().join('');

export function diagnose(task, given) {
  const g = given.map(Number), a = task.answer.map(Number), d = task.data;
  switch (task.skill) {
    case 'rundenZ':
    case 'rundenH': {
      if (d.n === undefined) return null;
      const p = d.base === 10 ? d.n % 10 : Math.floor(d.n / 10) % 10;
      if (task.input === 'choice') return p === 5 ? 'runden5' : 'rundenRichtung';
      return rundenFehler(d.n, d.base, g[0]);
    }
    case 'rundenBeides':
      return g[0] !== a[0] ? rundenFehler(d.n, 10, g[0]) : rundenFehler(d.n, 100, g[1]);
    case 'nachbarzahl':
      return g[0] === a[1] && g[1] === a[0] ? 'vertauscht' : null;
    case 'nachbarzehner':
    case 'nachbarhunderter':
      if (g[0] === a[1] && g[1] === a[0]) return 'vertauscht';
      return g[0] === d.n - d.base || g[1] === d.n + d.base ? 'nachbarStufe' : null;
    case 'raetsel':
      return g[0] === d.n - d.dr * 10 + d.dc ? 'tafelRichtung' : null;
    case 'ausschnitt':
    case 'tafelLuecken': {
      const bekannt = task.view.cells.filter((c) => typeof c.n === 'number');
      const leer = task.view.cells.filter((c) => typeof c.n !== 'number');
      const gespiegelt = leer.some((c) => g[c.n.s] !== a[c.n.s] && bekannt.some((b) => c.r !== b.r && g[c.n.s] === b.n - (c.r - b.r) * 10 + (c.c - b.c)));
      return gespiegelt ? 'tafelRichtung' : null;
    }
    case 'strahlLesen':
    case 'strahlSetzen':
      return Math.abs(g[0] - a[0]) <= 2 * d.step ? 'strahlSchritt' : null;
    case 'tafelSchreiben':
      return ziffern(g.join('')) === ziffern(a.join('')) ? 'stellenVertauscht' : null;
    case 'bloecke':
    case 'tafelLesen':
    case 'zerlegen':
    case 'wort':
    case 'durcheinander':
      if (String(a[0]).includes('0') && String(g[0]) === String(a[0]).replaceAll('0', '')) return 'nullStelle';
      return ziffern(g[0]) === ziffern(a[0]) ? 'stellenVertauscht' : null;
    default:
      return null;
  }
}

function rundenFehler(n, base, g) {
  const lo = Math.floor(n / base) * base, r = runde(n, base);
  const p = base === 10 ? n % 10 : Math.floor(n / 10) % 10;
  if (g === r) return null;
  if (g * 10 === r || g * 100 === r) return 'nullFehlt';
  if (g === runde(n, base === 10 ? 100 : 10)) return 'rundenStelle';
  if (g === lo || g === lo + base) return p === 5 ? 'runden5' : 'rundenRichtung';
  if (g % base === 0 && Math.abs(g - r) <= 2 * base) return 'rundenSprung';
  return null;
}

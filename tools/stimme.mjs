// Sammelt alles, was die App vorlesen kann, als Liste [Paket, Text]. Benutzt von tools/stimme.py und den Tests.
import { pathToFileURL } from 'node:url';
import { stuecke, AUFTAKT, ABSCHLUSS } from '../js/sprache.js';
import { makeRng } from '../js/rng.js';
import { subjects } from '../js/subjects/index.js';

export function alleStuecke(runden = 1500) {
  const da = new Map(), dazu = (paket, ...texte) => texte.flatMap(stuecke).forEach((s) => da.has(s) || da.set(s, paket));
  for (let n = 0; n <= 1000; n++) dazu(`zahl${Math.min(9, Math.floor(n / 100))}`, String(n));
  dazu('allgemein', ...AUFTAKT, ...ABSCHLUSS, 'Das kannst du schon richtig gut!', 'Und das übst du als Nächstes:',
    'Spiel ein paar Levels. Dann siehst du hier, was du schon gut kannst.', 'Wahnsinn, alle Themen sitzen! Zeig es in einem Test.', 'Du bist auf dem Weg. Mit ein bisschen Üben klappt es bald!',
    'Hier gehen noch viele Aufgaben daneben. Schau dir erst den Trick an.', 'Fast! Noch ein paar richtige Aufgaben, dann sitzt es.', 'Davon hast du erst wenige Aufgaben gemacht.', 'Das kennst du noch nicht. Probier es aus!');
  for (const s of subjects) {
    dazu('allgemein', ...s.worlds.map((w) => `${w.topic}.`), ...Object.values(s.fehler).map((f) => f.kind));
    for (const g of s.grund ?? []) {
      dazu('grund', g.merke, ...g.schritte.map((x) => x.text));
      for (let i = 0; i < runden / 3; i++) dazu('grund', ...g.aufgaben(makeRng(`g${i}`)).map((a) => a.prompt));
    }
    for (const w of s.worlds) for (const [li, l] of w.levels.entries()) for (const [f, a] of l.tasks) for (let i = 0; i < runden; i++) {
      const t = f(makeRng(`${w.id}${li}-${i}`), a);
      dazu('allgemein', t.prompt, t.frage, t.view.text);
      if (i >= runden / 3) continue;
      const b = s.beispiel(t, (i % 6) / 6);
      if (b) dazu(t.skill, b.prompt, b.view.text, ...b.schritte);
    }
  }
  return [...da].map(([text, paket]) => [paket, text]);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(alleStuecke()));

// Stadt und Master-Level: Jede fertige Welt ist ein Stadtteil. Alle Stadtteile zusammen machen zum Master.
// Jeder Bereich (heute ein Fach) bringt drei Master-Level: für die fertige Stadt, für alle Sterne darin und für den
// besiegten Klotz-König im Mega-Spiel. Die Reihenfolge ist frei, jedes zählt eins.
import { subjects } from './subjects/index.js';
import { worldDone, save } from './store.js';

/** Alle Stadtteile eines Bereichs mit ihrem Stand */
export const stadtteile = (p, subject) => subject.worlds.map((world) => {
  const levels = world.levels.map((_, i) => p.levels[`${subject.id}/${world.id}/${i + 1}`]?.stars ?? 0);
  return { world, fertig: worldDone(p, subject, world), geschafft: levels.filter((s) => s > 0).length, von: levels.length, gold: levels.every((s) => s === 3), sterne: levels.reduce((a, b) => a + b, 0) };
});
const key = (subject, was) => `${subject.id}/${was}`;
export const istMaster = (p, subject) => !!p.master[key(subject, 'stadt')];
export const istGold = (p, subject) => !!p.master[key(subject, 'gold')];
export const istKoenig = (p, subject) => !!p.master[key(subject, 'koenig')];
export const masterLevel = (p) => Object.keys(p.master).length;
/** Wofür es ein Meisterstück gibt: `master: 1` bis `3` in js/items.js */
const TATEN = { 1: 'stadt', 2: 'gold', 3: 'koenig' };
export const gehoertMeister = (p, n) => subjects.some((s) => p.master[key(s, TATEN[n])]);

/** Hält fest, was erreicht ist. Einmal erreicht, bleibt es, auch wenn später Welten dazukommen. */
export function pruefeMaster(p) {
  const neu = [];
  for (const s of subjects) {
    const teile = stadtteile(p, s);
    for (const [was, ok] of [['stadt', teile.every((t) => t.fertig)], ['gold', teile.every((t) => t.gold)]]) {
      if (ok && !p.master[key(s, was)]) (p.master[key(s, was)] = Date.now()), neu.push(key(s, was));
    }
  }
  if (neu.length) save();
  return neu;
}
/** Fertige Stadtteile, deren Bau das Kind noch nicht gesehen hat */
export const ungesehen = (p, subject) => stadtteile(p, subject).filter((t) => t.fertig && !p.stadt[key(subject, t.world.id)]).map((t) => t.world.id);
export function gesehen(p, subject, id) {
  p.stadt[key(subject, id)] = 1;
  save();
}
export const sahSchon = (p, subject, id) => !!p.stadt[key(subject, id)];

// Mega-Spiel: eine Runde fürs Master-Werden, danach eine für jede weitere geschaffte Runde Lernen.
export const megaRunden = (p, subject) => (istMaster(p, subject) ? p.mega[subject.id]?.rounds ?? 1 : 0);
export function verdieneMega(p, subject) {
  if (!istMaster(p, subject)) return;
  const m = p.mega[subject.id];
  if (m) m.rounds = Math.min(3, m.rounds + 1);
  else p.mega[subject.id] = { rounds: 1, best: 0 };
}
export function nutzeMega(p, subject) {
  p.mega[subject.id] = { best: 0, ...p.mega[subject.id], rounds: megaRunden(p, subject) - 1 };
  save();
}
/** true, wenn der König zum ersten Mal besiegt wurde */
export function besiegtKoenig(p, subject) {
  if (istKoenig(p, subject)) return false;
  p.master[key(subject, 'koenig')] = Date.now();
  save();
  return true;
}
export function beendeMega(p, subject, punkte, muenzen) {
  const m = p.mega[subject.id], neu = punkte > (m.best ?? 0);
  if (neu) m.best = punkte;
  p.coins += muenzen;
  save();
  return neu;
}

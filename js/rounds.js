// Stellt Runden und Tests aus den Generatoren zusammen.
import { makeRng } from './rng.js';
import { topicStats } from './stats.js';

export const LEVEL_SIZE = 8;
export const MIX_SIZE = 10;

function take(rng, world, levelNo, index, seen) {
  const { tasks } = world.levels[levelNo - 1];
  const [gen, opts] = tasks[index % tasks.length];
  let task;
  for (let i = 0; i < 40; i++) {
    task = gen(rng, opts);
    if (!seen.has(task.text + task.answer)) break;
  }
  seen.add(task.text + task.answer);
  return { ...task, world: world.id };
}

export function buildLevel(world, levelNo, seed = Date.now()) {
  const rng = makeRng(seed), seen = new Set();
  return Array.from({ length: LEVEL_SIZE }, (_, i) => take(rng, world, levelNo, i, seen));
}

export function buildTest(subject, test, attempt) {
  const rng = makeRng(`${subject.id}/${test.id}/${attempt}`), seen = new Set();
  const out = [];
  for (const world of subject.worlds) {
    const versatz = rng.int(0, 2);
    for (let i = 0; i < (test.mix[world.id] ?? 0); i++) {
      // Stufe und Aufgabenart wechseln unabhängig voneinander, damit jeder Test bunt gemischt ist.
      const level = test.levels[i % test.levels.length];
      out.push(take(rng, world, level, versatz + i + Math.floor(i / test.levels.length), seen));
    }
  }
  return out;
}

// Kniffel-Runde: zuerst alte Fehler, dann Aufgaben aus den schwächsten Themen.
export function buildMix(subject, profile, seed = Date.now()) {
  const rng = makeRng(seed);
  const alt = rng.shuffle(profile.mistakes.filter((m) => m.subject === subject.id)).slice(0, 5).map((m) => ({ ...m.task, mistakeId: m.id }));
  const seen = new Set(alt.map((t) => t.text + t.answer));
  const stats = topicStats(profile, subject);
  const schwach = [...subject.worlds].sort((a, b) => (stats[a.id].rate ?? 0.5) - (stats[b.id].rate ?? 0.5)).slice(0, 3);
  const neu = Array.from({ length: MIX_SIZE - alt.length }, (_, i) => {
    const world = schwach[i % schwach.length];
    const offen = world.levels.findIndex((_, l) => !(profile.levels[`${subject.id}/${world.id}/${l + 1}`]?.stars > 0));
    return take(rng, world, rng.int(1, offen === -1 ? world.levels.length : offen + 1), rng.int(0, 11), seen);
  });
  return rng.shuffle([...alt, ...neu]);
}

export function isCorrect(task, given) {
  return task.answer.every((a, i) => given[i] !== undefined && given[i] !== '' && String(a) === (task.input === 'choice' ? String(given[i]) : String(Number(given[i]))));
}

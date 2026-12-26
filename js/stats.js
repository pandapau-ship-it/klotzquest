// Auswertungen für Startseite, Erfolge und Elternbereich. Alles wird aus den gespeicherten Runden berechnet.
export const dayKey = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const addDays = (ts, n) => {
  const d = new Date(ts);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d.getTime();
};

const FENSTER = 30; // nur die letzten 30 Aufgaben je Thema zählen, damit Fortschritt sichtbar wird
export function topicStats(profile, subject) {
  const out = Object.fromEntries(subject.worlds.map((w) => [w.id, { ok: 0, total: 0, all: 0, rate: null, status: 'neu' }]));
  for (let i = profile.sessions.length - 1; i >= 0; i--) {
    const s = profile.sessions[i];
    if (s.subject !== subject.id) continue;
    for (const it of s.items ?? []) {
      const t = out[it.w];
      if (!t) continue;
      t.all++;
      if (t.total < FENSTER) t.total++, (t.ok += it.ok ? 1 : 0);
    }
  }
  for (const t of Object.values(out)) {
    if (t.total) t.rate = t.ok / t.total;
    t.status = t.total < 8 ? 'neu' : t.rate >= 0.85 ? 'sitzt' : t.rate >= 0.65 ? 'fast' : 'ueben';
  }
  return out;
}

export function errorPatterns(profile, subject, limit = 4) {
  const count = {};
  for (const s of profile.sessions.slice(-40)) {
    if (s.subject === subject.id) for (const it of s.items ?? []) if (it.tag) count[it.tag] = (count[it.tag] ?? 0) + 1;
  }
  return Object.entries(count).filter(([tag, n]) => n >= 2 && subject.fehler[tag]).sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([tag, n]) => ({ tag, n, label: subject.fehler[tag].eltern }));
}

export function totals(profile) {
  const t = { tasks: 0, ok: 0, ms: 0, tests: 0 };
  for (const s of profile.sessions) {
    t.tasks += s.total;
    t.ok += s.score;
    t.ms += s.ms;
    if (s.kind === 'test') t.tests++;
  }
  return t;
}

export function perDay(profile, days = 14, now = Date.now()) {
  const list = Array.from({ length: days }, (_, i) => ({ key: dayKey(addDays(now, i - days + 1)), ts: addDays(now, i - days + 1), tasks: 0, ok: 0 }));
  const map = new Map(list.map((d) => [d.key, d]));
  for (const s of profile.sessions) {
    const d = map.get(dayKey(s.start));
    if (d) d.tasks += s.total, (d.ok += s.score);
  }
  return list;
}

export function streak(profile, now = Date.now()) {
  const days = new Set(profile.sessions.map((s) => dayKey(s.start)));
  let t = days.has(dayKey(now)) ? now : addDays(now, -1);
  let n = 0;
  while (days.has(dayKey(t))) n++, (t = addDays(t, -1));
  return n;
}

export function nextLevel(profile, subject) {
  const list = subject.worlds.map((world, i) => {
    const st = world.levels.map((_, l) => profile.levels[`${subject.id}/${world.id}/${l + 1}`]?.stars ?? 0);
    const open = st.findIndex((x) => x === 0);
    const weak = st.findIndex((x) => x < 3);
    return { world, i, done: st.filter((x) => x > 0).length, level: (open !== -1 ? open : weak) + 1, sum: st.reduce((a, b) => a + b, 0) };
  }).filter((x) => x.level > 0);
  list.sort((a, b) => a.done - b.done || a.sum - b.sum || a.i - b.i);
  return list[0] ?? null;
}

export function daysUntil(dateStr, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr ?? '')) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const a = new Date(now);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
}

/** Die Tricks (Grundprinzipien), die in einer Welt helfen. */
export const tricksFuer = (subject, worldId) => (subject.grund ?? []).filter((g) => g.welt === worldId || g.auch?.includes(worldId));

/** Der eine nächste Schritt fürs Kind, überall derselbe: erst was wackelt, dann Neues, zuletzt fehlende Sterne. */
export function naechsterSchritt(profile, subject) {
  const [t] = koennen(profile, subject).tipps;
  if (t) return { world: t.world, level: t.level, trick: t.trick, trickNeu: !!t.trick && !profile.grund[`${subject.id}/${t.trick.id}`], status: t.status };
  const n = nextLevel(profile, subject);
  return n && { world: n.world, level: n.level, trick: null, trickNeu: false, status: 'sitzt' };
}

// Was klappt, was kommt als Nächstes? Für das Kind: höchstens zwei Tipps, jeder mit Level und passendem Grundprinzip.
export function koennen(profile, subject) {
  const stats = topicStats(profile, subject), runden = profile.sessions.filter((s) => s.subject === subject.id && s.items);
  const themen = subject.worlds.map((world) => {
    const letzte = runden.flatMap((s) => s.items.filter((i) => i.w === world.id)).slice(-FENSTER);
    const quote = (l) => l.filter((i) => i.ok).length / l.length;
    // Besser geworden: die letzten 8 Aufgaben gegen die davor
    const besser = letzte.length >= 16 && quote(letzte.slice(-8)) - quote(letzte.slice(0, -8)) >= 0.15;
    const zahl = {};
    for (const i of letzte.slice(-20)) if (i.tag && subject.fehler[i.tag]) zahl[i.tag] = (zahl[i.tag] ?? 0) + 1;
    const [tag] = Object.entries(zahl).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0] ?? [null];
    const lektionen = (subject.grund ?? []).filter((g) => (tag && g.tags.includes(tag)) || tricksFuer(subject, world.id).includes(g));
    const trick = lektionen.find((g) => tag && g.tags.includes(tag)) ?? lektionen.find((g) => !profile.grund[`${subject.id}/${g.id}`]) ?? lektionen[0] ?? null;
    // Level zum Üben: das schwächste, das schon offen ist
    const sterne = world.levels.map((_, l) => profile.levels[`${subject.id}/${world.id}/${l + 1}`]?.stars ?? 0);
    const offen = sterne.map((n, l) => ({ n, l })).filter(({ l }) => l === 0 || sterne[l - 1] > 0);
    const level = offen.reduce((a, b) => (b.n < a.n ? b : a)).l + 1;
    const { status, rate, total } = stats[world.id];
    return { world, status, rate, total, besser, tag, tippText: tag && subject.fehler[tag].kind, trick, level, erstTrick: !!trick && (status === 'ueben' || (!!tag && !profile.grund[`${subject.id}/${trick.id}`])) };
  });
  const rang = { ueben: 0, fast: 1, neu: 2 };
  const tipps = themen.filter((t) => t.status !== 'sitzt').sort((a, b) => rang[a.status] - rang[b.status] || (a.rate ?? 1) - (b.rate ?? 1)).slice(0, 2);
  return { themen, tipps, gespielt: runden.some((s) => s.items.some((i) => i.w !== 'grund')) };
}

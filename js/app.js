// Start der App: Navigation über die Adresse nach dem #, Rahmen mit Menü und Münzen
import { h, icon, coin, dialog, toast } from './ui/dom.js';
import { stage } from './stage.js';
import { subjects, getSubject, getWorld } from './subjects/index.js';
import { homeScreen, worldScreen, testsScreen, avatarScreen, badgesScreen, welcomeScreen } from './screens/hub.js';
import { grundScreen, lektionScreen } from './screens/grund.js';
import { koennenScreen } from './screens/koennen.js';
import { playScreen } from './screens/play.js';
import { stadtScreen } from './screens/stadt.js';
import { vorladen } from './stimme.js';
import { megaScreen } from './screens/mega.js';
import { megaRunden } from './master.js';
import { bonusScreen } from './screens/bonus.js';
import { testScreen } from './screens/test.js';
import { parentsScreen, elternOffen } from './screens/parents.js';
import * as store from './store.js';
import * as update from './update.js';
import { knopfFunken, zaehle, zaehlstand, puls } from './effekte.js';

store.load();
const root = document.getElementById('app');
let current = null, imMenue = false;
let fach = subjects[0];

const go = (hash, force) => (location.hash === hash || (hash === '#/' && !location.hash) ? force !== false && render() : (location.hash = hash));

function resolve() {
  const [name = '', a, b, c] = location.hash.replace(/^#\/?/, '').split('/');
  const p = store.profile();
  const ctx = { go, refresh: frame };
  if (!p) return { full: true, screen: () => welcomeScreen({ ...ctx, first: true }) };
  const subject = getSubject(a) ?? fach;
  const world = getWorld(subject, b);
  if (name === 'neu') return { full: true, screen: () => welcomeScreen(ctx) };
  if (name === 'spiel' && world?.levels[c - 1]) return { full: true, screen: () => playScreen({ ...ctx, subject, world, level: Number(c) }) };
  if (name === 'bonus' && world && store.bonusRounds(p, subject, world)) return { full: true, screen: () => bonusScreen({ ...ctx, subject, world }) };
  if (name === 'bonus' && world) return { tab: '', screen: () => worldScreen({ ...ctx, subject, world }) };
  if (name === 'mix') return { full: true, screen: () => playScreen({ ...ctx, subject }) };
  const test = subject.tests.find((t) => t.id === b);
  if (name === 'test' && test) return { full: true, screen: () => testScreen({ ...ctx, subject, test }) };
  if (name === 'welt' && world) return { tab: '', screen: () => worldScreen({ ...ctx, subject, world }) };
  const lektion = subject.grund?.find((g) => g.id === b);
  if (name === 'grund' && lektion) return { full: true, screen: () => lektionScreen({ ...ctx, subject, lektion, von: getWorld(subject, c) }) };
  if (name === 'grund' && subject.grund) return { tab: 'grund', screen: () => grundScreen({ ...ctx, subject }) };
  if (name === 'koennen') return { tab: 'erfolge', screen: () => koennenScreen({ ...ctx, subject }) };
  if (name === 'mega' && b === 'probe') return elternOffen() ? { full: true, screen: () => megaScreen({ ...ctx, subject, probe: true }) } : { tab: 'eltern', screen: () => parentsScreen(ctx) };
  if (name === 'mega' && megaRunden(p, subject)) return { full: true, screen: () => megaScreen({ ...ctx, subject }) };
  if (name === 'stadt' || name === 'mega') return { tab: '', screen: () => stadtScreen({ ...ctx, subject }) };
  if (name === 'tests') return { tab: 'tests', screen: () => testsScreen({ ...ctx, subject }) };
  if (name === 'figur') return { tab: 'figur', screen: () => avatarScreen({ ...ctx, teil: a }) };
  if (name === 'erfolge') return { tab: 'erfolge', screen: () => badgesScreen({ ...ctx, subject }) };
  if (name === 'eltern') return { tab: 'eltern', screen: () => parentsScreen(ctx) };
  if (name === 'fach') fach = subject;
  return { tab: '', screen: () => homeScreen({ ...ctx, subject: fach }) };
}

const MENU = [['', 'Start', 'home'], ['grund', 'Tricks', 'bulb'], ['tests', 'Tests', 'test'], ['figur', 'Figur', 'shirt'], ['erfolge', 'Erfolge', 'cup']];
const bar = h('header.topbar'), menu = h('nav.menu', { 'aria-label': 'Hauptmenü' });
let tab = '', gezeigt = null; // zuletzt gezeigter Münzstand, damit neue Münzen sichtbar dazukommen

function frame() {
  const p = store.profile();
  if (!p) return;
  const s = store.get().settings;
  const muenzen = h('b', {}, p.coins);
  bar.replaceChildren(h('a.marke', { href: '#/' }, 'KlotzQuest'),
    h('div.rechts', {}, h('a.pill', { href: '#/figur', 'aria-label': `${p.coins} Münzen, zum Shop` }, coin(), muenzen),
      h('button.iconbtn', { type: 'button', 'aria-label': s.sound ? 'Ton ausschalten' : 'Ton einschalten', onclick: () => ((s.sound = !s.sound), store.save(), frame()) }, icon(s.sound ? 'sound' : 'mute')),
      h('button.pill', { type: 'button', 'aria-label': `Spieler: ${p.name}, wechseln oder zum Elternbereich`, onclick: players }, icon('users'), h('b', {}, p.name))));
  if (gezeigt?.p === p && gezeigt.coins !== p.coins) zaehlstand(muenzen, gezeigt.coins), zaehle(muenzen, p.coins, { ms: 900 }), puls(muenzen.parentElement);
  gezeigt = { p, coins: p.coins };
  menu.replaceChildren(...MENU.map(([id, name, ic]) => h('a', { href: `#/${id}`, 'aria-current': id === tab ? 'page' : null }, icon(ic), h('span', {}, name))));
}

function players() {
  const d = dialog({ title: 'Wer spielt?', body: h('div.spieler', {}, store.profiles().map((x) => h('button.btn', { type: 'button', class: x === store.profile() ? 'go' : '', onclick: () => (store.setActive(x.id), d.close(), go('#/', true)) }, x.name)), h('button.btn', { type: 'button', onclick: () => (d.close(), go('#/neu')) }, 'Neuer Spieler'), h('button.btn.fuer-eltern', { type: 'button', onclick: () => (d.close(), go('#/eltern')) }, icon('chart'), h('span', {}, h('b', {}, 'Für Eltern'), h('small', {}, 'Ergebnisse und Einstellungen')))), actions: [{ label: 'Schließen' }] });
}

function render() {
  current?.leave?.();
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  stage.unmount();
  const r = resolve();
  imMenue = !r.full;
  if (update.laden()) return;
  if (imMenue) update.suchen().catch(() => {});
  tab = r.tab;
  current = r.screen();
  root.className = r.full ? 'voll' : 'rahmen';
  if (r.full) root.replaceChildren(current.el);
  else frame(), root.replaceChildren(bar, menu, current.el);
  scrollTo(0, 0);
  current.ready?.();
}

// Einmalige Voreinstellung über den Link, zum Beispiel ?arbeit=2027-03-01
const params = new URLSearchParams(location.search);
if (/^\d{4}-\d{2}-\d{2}$/.test(params.get('arbeit') ?? '')) {
  store.get().settings.examDate = params.get('arbeit');
  store.save();
  history.replaceState(null, '', location.pathname + location.hash);
}

knopfFunken();
if (!params.has('ohne-sw')) setTimeout(vorladen, 3000);
addEventListener('hashchange', render);
addEventListener('pagehide', () => store.save());
render();
if (!params.has('ohne-sw')) update.start(() => imMenue && !document.querySelector('dialog[open]'),
  (was) => imMenue ? was === 'laedt' && toast('Eine neue Version wird geladen …', 'save') : was === 'bereit' && toast('Neue Version ist da. Sie startet, wenn du zurück im Menü bist.', 'check'));

// Start, Welt, Tests, Figur und Erfolge
import { h, icon, coin, stars, toast, dialog } from '../ui/dom.js';
import { stage } from '../stage.js';
import { MODES, vorschau } from '../scenes.js';
import { makeWahl } from '../ui/wahl.js';
import { play as snd } from '../sound.js';
import * as fx from '../effekte.js';
import { subjects } from '../subjects/index.js';
import { naechsterSchritt, tricksFuer, streak, daysUntil } from '../stats.js';
import { LEVEL_SIZE, MIX_SIZE } from '../rounds.js';
import { testRuns } from './test.js';
import { geschafft, grundKey } from './grund.js';
import { stadtBanner } from './stadt.js';
import { masterLevel, gehoertMeister, pruefeMaster, istMaster } from '../master.js';
import { koennenBlock } from './koennen.js';
import { SPIELE } from './bonus.js';
import { BADGES, checkBadges } from '../badges.js';
import { SKINS, COLORS, HOSENFARBEN, HAARE, WAREN } from '../items.js';
import * as store from '../store.js';

export const cover = (theme, eager) => h('img.cover', { src: `assets/${theme}.webp`, alt: '', width: 640, height: 360, loading: eager ? 'eager' : 'lazy' });
const warenbild = (kind, it) => (kind === 'pet' && it.id === 'none' ? h('span.ware-bild') : h('img.ware-bild', { src: `assets/shop/${kind}-${it.id}.webp`, alt: '', width: 160, height: 160, decoding: 'sync' }));
// Lange Namen trennen wir selbst, damit auf der Karte nicht „Regenbogenflü-gel“ steht.
const silbe = (name) => name.replace(/(?<=\p{L}{5})(mütze|helm|flügel|schwert|panzer|haar|gesicht|schild|hammer|krone|ring)$/u, '\u00AD$1');
const levelbild = (world, l) => h('img.levelbild', { src: `assets/level/${world.theme}-${l.spiel}.webp`, alt: '', width: 256, height: 144, loading: 'lazy' });
const worldStars = (p, s, w) => w.levels.reduce((sum, _, i) => sum + (p.levels[`${s.id}/${w.id}/${i + 1}`]?.stars ?? 0), 0);

export function homeScreen({ subject, go }) {
  const p = store.profile();
  pruefeMaster(p);
  const next = naechsterSchritt(p, subject), stadt = stadtBanner(p, subject, go), rang = masterLevel(p);
  const tage = daysUntil(store.get().settings.examDate);
  const serie = streak(p), n = subject.grund ? geschafft(p, subject) : 0;
  const figur = h('div.hero-figur');
  const hatFehler = p.mistakes.filter((m) => m.subject === subject.id).length;
  const spielen = (nr) => h('button.btn.go.gross', { type: 'button', onclick: () => go(`#/spiel/${subject.id}/${next.world.id}/${next.level}`) }, nr && h('span.schrittnr', {}, nr), icon('play'), `Level ${next.level} spielen`);
  const trick = (cls, nr, text) => h('button.btn', { type: 'button', class: cls, onclick: () => go(`#/grund/${subject.id}/${next.trick.id}/${next.world.id}`) }, nr && h('span.schrittnr', {}, nr), icon('bulb'), text);
  return {
    el: h('main.page.start', {},
      h('div.hello', {}, h('h1', {}, `Hallo ${p.name}!`), h('div.chips', {},
        rang > 0 && h('span.chip.master', {}, icon('cup'), `${istMaster(p, subject) ? `${subject.name}-Master` : 'Master'}, Level ${rang}`),
        serie > 1 && h('span.chip', {}, icon('flame'), `${serie} Tage in Folge`),
        tage !== null && tage >= 0 && h('span.chip.wichtig', {}, icon('test'), tage === 0 ? 'Heute ist die Arbeit!' : tage === 1 ? 'Morgen ist die Arbeit' : `Noch ${tage} Tage bis zur Arbeit`))),
      // Eine einzige Empfehlung: erst der Trick, falls noch neu, dann das Level.
      next && h('section.hero', {}, cover(next.world.theme, true), figur, h('div.hero-text', {}, h('small', {}, p.sessions.length ? 'Dein nächster Schritt' : 'Dein erstes Abenteuer'), h('h2', {}, next.world.kurz ?? next.world.topic), h('p', {}, `${next.world.name}: ${next.world.levels[next.level - 1].name}`),
        next.trickNeu ? [trick('gelb gross', '1', 'Trick ansehen'), spielen('2')] : [spielen(), next.trick && trick('', null, 'Trick nochmal ansehen')])),
      koennenBlock(p, subject, go),
      subjects.length > 1 && h('div.faecher', { role: 'tablist', 'aria-label': 'Fächer' }, subjects.map((s) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(s === subject), onclick: () => go(`#/fach/${s.id}`) }, h('b', {}, s.name), h('small', {}, s.about)))),
      subject.grund && h('button.banner.grundlagen', { type: 'button', onclick: () => go(`#/grund/${subject.id}`) }, h('span.banner-ic', {}, icon('bulb')),
        h('div', {}, h('b', {}, `Die ${subject.grund.length} Tricks`), h('span', {}, 'So funktionieren die Aufgaben.')), h('span.tile-stars', {}, icon('check'), `${n} von ${subject.grund.length}`)),
      h('section', {}, h('div.welten-titel', {}, h('h2', {}, 'Welten und deine Stadt'), h('p.muted', {}, 'Jede fertige Welt baut einen Stadtteil.')), stadt.el, h('div.grid', {}, subject.worlds.map((w) => h('button.tile', { type: 'button', onclick: () => go(`#/welt/${subject.id}/${w.id}`) }, cover(w.theme), h('b', {}, w.kurz ?? w.topic), h('span', {}, w.name), h('span.tile-stars', {}, icon('star', 'on'), `${worldStars(p, subject, w)} / ${w.levels.length * 3}`))))),
      h('button.banner', { type: 'button', onclick: () => go(`#/mix/${subject.id}`) }, cover('arena'), h('div', {}, h('b', {}, 'Kniffel-Runde'), h('span', {}, hatFehler ? 'Hol dir Aufgaben zurück, die noch wackeln.' : `${MIX_SIZE} gemischte Aufgaben aus allen Welten.`)))),
    // Die eigene Figur mitten im nächsten Level. Der Text liegt links, auf schmalen Geräten unten.
    async ready() {
      stadt.zeichne();
      if (!next || !stage.ok) return;
      const wahl = makeWahl(() => {}), schmal = figur.clientWidth < 620;
      wahl.el.inert = true;
      figur.append(wahl.el);
      figur.classList.add('laedt');
      await vorschau(next.world.levels[next.level - 1].spiel, figur, p.avatar, next.world.theme, { n: 3, wahl, rand: schmal ? [10, figur.parentElement.querySelector('.hero-text').offsetHeight - 6, 0] : [14, 14, figur.clientWidth * 0.36] });
      figur.classList.remove('laedt');
    },
  };
}

export function worldScreen({ subject, world, go }) {
  const p = store.profile();
  const runden = store.bonusRounds(p, subject, world), fertig = store.worldDone(p, subject, world), rekorde = Object.values(SPIELE).map((s) => s.rekord(p.bonus[`${subject.id}/${world.id}`]) && `${s.name}, ${s.rekord(p.bonus[`${subject.id}/${world.id}`])}`).filter(Boolean).join('. ');
  const st = world.levels.map((_, i) => p.levels[`${subject.id}/${world.id}/${i + 1}`]), tricks = tricksFuer(subject, world.id);
  return {
    el: h('main.page', {},
      h('button.zurueck', { type: 'button', onclick: () => go('#/') }, icon('back'), 'Start'),
      h('section.welt', {}, cover(world.theme, true), h('div', {}, h('h1', {}, world.topic), h('p', {}, h('b', {}, world.name), `. ${world.about}`))),
      tricks.length > 0 && h('section.vorher', {}, h('h2', {}, tricks.length > 1 ? 'Zuerst die Tricks' : 'Zuerst der Trick'), h('div', {}, tricks.map((g) => h('button.level.trick', { type: 'button', onclick: () => go(`#/grund/${subject.id}/${g.id}/${world.id}`) }, h('span.zeichen', { 'aria-hidden': 'true' }, g.zeichen), h('span.level-text', {}, h('b', {}, g.name), h('small', {}, p.grund[grundKey(subject, g)] ? 'Verstanden. Du kannst ihn jederzeit nochmal ansehen.' : 'Etwa zwei Minuten')), p.grund[grundKey(subject, g)] ? h('span.haken', { role: 'img', 'aria-label': 'Verstanden' }, icon('check')) : h('span.playbtn', {}, icon('play')))))),
      tricks.length > 0 && h('h2', {}, 'Dann losspielen'),
      h('ol.levels', {}, world.levels.map((l, i) => {
        const offen = i === 0 || st[i - 1]?.stars > 0 || st[i];
        return h('li', {}, h('button.level', { type: 'button', disabled: !offen, onclick: () => go(`#/spiel/${subject.id}/${world.id}/${i + 1}`) },
          h('span.nr', {}, offen ? i + 1 : icon('lock')), levelbild(world, l), h('span.level-text', {}, h('b', {}, l.name), h('small', {}, !offen ? `Hol zuerst einen Stern in Level ${i}` : st[i] ? `${MODES[l.spiel].name}, bestes Ergebnis: ${st[i].best} von ${LEVEL_SIZE}` : `${MODES[l.spiel].name} mit ${LEVEL_SIZE} Aufgaben`)), stars(st[i]?.stars ?? 0), offen && h('span.playbtn', {}, icon('play'))));
      }), h('li', {}, h('button.level.bonus', { type: 'button', disabled: !runden, onclick: () => go(`#/bonus/${subject.id}/${world.id}`) },
        h('span.nr', {}, icon(fertig ? 'bolt' : 'lock')), h('span.level-text', {}, h('b', {}, 'Bonusspiel: Münzen-Lauf oder Baum hacken'),
          h('small', {}, !fertig ? 'Hol in allen 4 Levels einen Stern. Dann darfst du einfach nur spielen!' : runden ? `${runden === 1 ? '1 Runde' : `${runden} Runden`} frei. ${rekorde}` : `Schaffe ein Level in dieser Welt, dann gibt es eine neue Runde. ${rekorde}`)), runden > 0 && h('span.playbtn', {}, icon('play'))))),
    ),
  };
}

export function testsScreen({ subject, go }) {
  const p = store.profile();
  const run = p.running?.subject === subject.id ? p.running : null;
  const start = (t) => {
    if (run && run.test !== t.id) {
      const alt = subject.tests.find((x) => x.id === run.test);
      dialog({ title: 'Anderer Test läuft noch', body: h('p', {}, `„${alt.name}“ ist noch nicht abgegeben. Wenn du einen neuen Test startest, gehen diese Antworten verloren.`), actions: [{ label: `${alt.name} fortsetzen`, cls: 'go', run: () => go(`#/test/${subject.id}/${alt.id}`) }, { label: 'Neu starten', run: () => ((p.running = null), store.save(), go(`#/test/${subject.id}/${t.id}`)) }] });
    } else go(`#/test/${subject.id}/${t.id}`);
  };
  return {
    el: h('main.page', {}, h('h1', {}, 'Tests'), h('p.lead', {}, 'Jeder Test hat 20 Aufgaben aus allen Themen. Ohne Tipps und ohne Zeitdruck. Dein Ergebnis siehst du am Ende.'),
      h('ol.levels', {}, subject.tests.map((t) => {
        const runs = testRuns(p, subject, t), best = runs.length ? Math.max(...runs.map((r) => r.score)) : null, laeuft = run?.test === t.id;
        return h('li', {}, h('button.level', { type: 'button', onclick: () => start(t) }, h('span.nr', {}, t.id), h('span.level-text', {}, h('b', {}, t.name), h('small', {}, laeuft ? 'Angefangen, mach einfach weiter' : t.about)),
          h('span.stufe', { role: 'img', 'aria-label': `Schwierigkeit ${t.stufe} von 3` }, [1, 2, 3].map((i) => h('i', { class: i <= t.stufe ? 'an' : '' }))), h('span.best', {}, best === null ? 'Neu' : `${best} / 20`), h('span.playbtn', {}, icon('play'))));
      }))),
  };
}

export function avatarScreen({ refresh, teil }) {
  const p = store.profile();
  const box = h('div.avatar-box'), shop = h('div.shop');
  let view, tab = teil === 'master' ? 'master' : 'haare';
  // Erst anprobieren, dann kaufen: `probe` trägt die Figur nur zur Ansicht, bezahlt wird erst mit dem Knopf darunter.
  let probe = null;
  const kasse = h('div.kasse', { 'aria-live': 'polite' });
  const gehoert = (kind, it) => it.master ? gehoertMeister(p, it.master) : it.price === 0 || p.owned.includes(`${kind}:${it.id}`);
  const zeige = () => (view.update(probe ? { ...p.avatar, [probe.kind]: probe.it.id } : p.avatar), draw());
  const set = (k, v) => ((p.avatar[k] = v), hosenfarbe(k), store.save(), snd('tap'), zeige());
  // Manche Outfits geben die Beine vor. Wer dann eine Hosenfarbe wählt, bekommt dazu die einfache lange Hose, sonst sähe man nichts.
  const hosenfarbe = (k) => { if (k === 'pants' && p.avatar.hose === 'none') p.avatar.hose = 'lang'; };
  const waehle = (kind, it) => {
    const nochmal = probe?.it === it;
    probe = null;
    if (gehoert(kind, it)) return set(kind, it.id);
    if (!nochmal) probe = { kind, it };
    snd('tap');
    zeige();
  };
  const kaufen = () => {
    const { kind, it } = probe;
    if (p.coins < it.price) return;
    p.coins -= it.price;
    p.owned.push(`${kind}:${it.id}`);
    probe = null;
    checkBadges(p);
    set(kind, it.id);
    snd('buy');
    toast(`${it.name} gehört jetzt dir!`, 'check');
    refresh();
    view.jubel();
    const [x, y] = fx.mitteVon(box);
    fx.blitz(x, y, { r: 190 });
    fx.ring(x, y, { r: 190, farbe: '#ffd84a', dick: 20, dauer: 0.6 });
    fx.spritz(x, y, { n: 22, kraft: 560, r: 18, dauer: 1 });
    fx.spritz(x, y, { n: 36, art: 'konfetti', farben: fx.BUNT, kraft: 760, r: 17, dauer: 1.7 });
  };
  function kassieren() {
    if (probe?.it.master) return kasse.replaceChildren(h('div', {}, h('b', {}, probe.it.name), h('span', {}, 'Nur anprobiert')), h('p', {}, icon('lock'), ` ${['Baue die ganze Stadt', 'Hol alle Sterne', 'Besiege den Klotz-König im Mega-Spiel'][probe.it.master - 1]}, dann gehört das dir.`));
    if (!probe) return kasse.replaceChildren(h('p', {}, 'Tippe etwas an, um es anzuprobieren.'));
    const { it } = probe, fehlt = it.price - p.coins;
    kasse.replaceChildren(
      h('div', {}, h('b', {}, it.name), h('span', {}, fehlt > 0 ? `Dir fehlen noch ${fehlt} Münzen.` : 'Nur anprobiert')),
      h('button.btn', { type: 'button', onclick: () => ((probe = null), snd('tap'), zeige()) }, 'Ausziehen'),
      h('button.btn.go', { type: 'button', disabled: fehlt > 0, onclick: kaufen }, 'Jetzt kaufen', coin(), it.price));
  }
  const farben = (k, map, name) => h('fieldset.farben', {}, h('legend', {}, name), Object.entries(map).map(([id, c]) => h('button', { type: 'button', style: { '--c': c }, 'aria-label': `${name}: ${id}`, 'aria-pressed': String(p.avatar[k] === id), onclick: () => set(k, id) })));
  const waren = (kind, titel, passt = () => true) => h('section', {}, titel && h('h2', {}, titel), h('div.waren', {}, WAREN[kind].filter((it) => !it.master && passt(it)).map((it) => ware(kind, it))));
  const ware = (kind, it) => {
    const hat = gehoert(kind, it), dran = probe?.it === it, an = probe?.kind === kind ? dran : p.avatar[kind] === it.id;
    return h('button.ware', { type: 'button', 'aria-pressed': String(an), class: dran ? 'probe' : !hat && (it.master || p.coins < it.price) ? 'teuer' : '', onclick: () => waehle(kind, it) }, warenbild(kind, it), h('b', {}, silbe(it.name)), h('span', {}, an && !dran ? 'Angezogen' : it.master ? (hat ? [icon('cup'), 'Nur für Master'] : [icon('lock'), ['Ganze Stadt', 'Alle Sterne', 'Klotz-König'][it.master - 1]]) : !hat ? [coin(), it.price] : it.price ? [icon('check'), 'Gehört dir'] : 'Kostenlos'));
  };
  const meister = () => {
    const l = masterLevel(p);
    return [h('p.lead', {}, l ? `Du hast Master-Level ${l}. Diese Sachen haben nur Master.` : 'Diese Sachen kann man nicht kaufen. Man bekommt sie, wenn man Master wird.'),
      h('div.waren', {}, Object.entries(WAREN).flatMap(([kind, liste]) => liste.filter((it) => it.master).map((it) => ({ kind, it }))).sort((a, b) => a.it.master - b.it.master).map(({ kind, it }) => ware(kind, it)))];
  };
  const TABS = {
    haare: ['Haare', () => [farben('haircolor', HAARE, 'Haarfarbe'), waren('hair')]],
    gesicht: ['Gesicht', () => [farben('skin', SKINS, 'Haut'), waren('face', 'Gesicht'), waren('beard', 'Bart')]],
    brillen: ['Brillen', () => waren('glasses')],
    huete: ['Hüte', () => waren('hat')],
    ohren: ['Ohren', () => waren('ears')],
    kleidung: ['Kleidung', () => [waren('outfit', 'Coole T-Shirts', (it) => it.druck), farben('shirt', COLORS, 'Shirt'), waren('outfit', 'Outfits', (it) => !it.druck)]],
    hosen: ['Hosen', () => [farben('pants', HOSENFARBEN, 'Farbe der Hose'), waren('hose')]],
    hand: ['Ausrüstung', () => [waren('hand', 'Schwerter und mehr'), waren('shield', 'Schilde')]],
    ruecken: ['Flügel', () => waren('back')],
    tiere: ['Tiere', () => waren('pet')],
    schimmer: ['Schimmer', () => waren('glow')],
    master: ['Master', meister],
  };
  // Was auf dem Rücken sitzt, sieht man nur von hinten.
  const oeffne = (k) => {
    if (k === tab) return;
    tab = k;
    probe = null;
    snd('tap');
    zeige();
    view.dreh(k === 'ruecken' ? Math.PI - 0.6 : 0.35);
    tabs.children[Object.keys(TABS).indexOf(k)].scrollIntoView({ inline: 'center', block: 'nearest' });
    // Jede Abteilung beginnt oben.
    if (seite.getBoundingClientRect().top < tabs.getBoundingClientRect().bottom) scrollTo(0, scrollY + seite.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom - 12);
  };
  const tabs = h('div.tabs', { role: 'tablist' }, Object.entries(TABS).map(([k, [name]]) => h('button', { type: 'button', role: 'tab', onclick: () => oeffne(k) }, name)));
  const seite = h('div.avatar-grid', {}, h('div.anprobe', {}, box, kasse), shop);
  function draw() {
    kassieren();
    Object.keys(TABS).forEach((k, i) => tabs.children[i].setAttribute('aria-selected', String(k === tab)));
    shop.replaceChildren(...[TABS[tab][1]()].flat());
  }
  draw();
  return { el: h('main.page.avatar', {}, h('h1', {}, 'Deine Figur'), tabs, seite), ready() {
    view = stage.avatar(box, p.avatar);
    tabs.children[Object.keys(TABS).indexOf(tab)].scrollIntoView({ inline: 'center', block: 'nearest' });
  } };
}

export function badgesScreen({ subject, go }) {
  const p = store.profile();
  const n = BADGES.filter((b) => p.badges[b.id]).length;
  return { el: h('main.page', {}, h('h1', {}, 'Erfolge'), koennenBlock(p, subject, go), h('div.hello', {}, h('h2', {}, 'Abzeichen'), h('span.chip', {}, icon('cup'), `${n} von ${BADGES.length} gesammelt`)), h('ul.badges', {}, BADGES.map((b) => h('li', { class: p.badges[b.id] ? 'da' : '', style: { '--c': b.color } }, h('span', {}, icon(p.badges[b.id] ? b.ic : 'lock')), h('div', {}, h('b', {}, b.name), h('small', {}, b.text)))))) };
}

export function welcomeScreen({ go, first }) {
  const look = { hair: 'kurz', haircolor: 'braun', shirt: 'blau', skin: 'sand', pants: 'nacht' };
  const box = h('div.avatar-box');
  let view;
  const name = h('input.name', { id: 'name', maxlength: '20', autocomplete: 'off', placeholder: 'Zum Beispiel Blitz', required: '' });
  const farben = (k, map, label) => {
    const f = h('fieldset.farben', {}, h('legend', {}, label));
    const draw = () => f.replaceChildren(h('legend', {}, label), ...Object.entries(map).map(([id, c]) => h('button', { type: 'button', style: { '--c': c }, 'aria-label': `${label}: ${id}`, 'aria-pressed': String(look[k] === id), onclick: () => ((look[k] = id), view.update({ ...store.DEFAULT_AVATAR, ...look }), draw()) })));
    draw();
    return f;
  };
  const frisuren = h('fieldset.frisuren');
  const zeichne = () => frisuren.replaceChildren(h('legend', {}, 'Frisur'), ...WAREN.hair.filter((x) => !x.price).map((x) => h('button', { type: 'button', 'aria-label': `Frisur: ${x.name}`, 'aria-pressed': String(look.hair === x.id), onclick: () => ((look.hair = x.id), view.update({ ...store.DEFAULT_AVATAR, ...look }), zeichne()) }, warenbild('hair', x))));
  zeichne();
  return {
    el: h('main.page.welcome', {}, h('div.avatar-grid', {}, box, h('form', {
      onsubmit: (e) => {
        e.preventDefault();
        if (!name.value.trim()) return name.focus();
        store.addProfile(name.value, look);
        // Bittet den Browser, den Lernstand nicht von selbst aufzuräumen.
        navigator.storage?.persist?.().catch(() => {});
        snd('win');
        go('#/', true);
      },
    }, h('p.marke', {}, 'KlotzQuest'), h('h1', {}, first ? 'Wie heißt dein Held?' : 'Neuer Spieler'), h('label', { for: 'name' }, 'Spielername'), name, frisuren, farben('haircolor', HAARE, 'Haarfarbe'), farben('skin', SKINS, 'Haut'), farben('shirt', COLORS, 'Shirt'), h('p.lead', {}, 'Später kannst du alles ändern und noch viel mehr ausprobieren.'), h('button.btn.go.gross', { type: 'submit' }, icon('play'), 'Los geht’s'), !first && h('button.btn', { type: 'button', onclick: () => go('#/') }, 'Abbrechen')))),
    ready() { view = stage.avatar(box, { ...store.DEFAULT_AVATAR, ...look }); },
  };
}

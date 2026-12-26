// Was in der 3D-Welt passiert, wenn eine Aufgabe gelöst ist. Jede Szene liefert { hop, oops, finish }:
// hop() bei jeder gelösten Aufgabe, oops() bei einem Fehler, finish() am Ende der Runde.
import * as T from '../vendor/three.js';
import { stage, THEMES, DECO, PET, box, cyl, group, makeAvatar, platform, pose } from './stage.js';

export const MODES = {
  huepfen: { name: 'Hüpf-Parcours', text: 'Hüpf bis zum Pokal!' },
  turm: { name: 'Turm bauen', text: 'Bau den höchsten Turm!' },
  rakete: { name: 'Rakete bauen', text: 'Bau die Rakete und flieg los!' },
  rennen: { name: 'Wettrennen', text: 'Überhol das andere Auto!' },
  tiere: { name: 'Tiere befreien', text: 'Hol alle Tiere aus den Käfigen!' },
  riese: { name: 'Klotz-Riese', text: 'Triff den Riesen, bis er lacht!' },
};

const BUNT = ['#ff4d4d', '#ff8a2b', '#ffc533', '#2fc46b', '#3bc7ff', '#3b82ff', '#8d6bff', '#ff6fb5'];
const ease = (x) => 1 - (1 - x) ** 3;
const huepf = (k) => Math.sin(k * Math.PI);
const RUHE = { hop: async () => {}, oops: async () => {}, finish: async () => {} };
const V = (x, y, z) => new T.Vector3(x, y, z);

// Kamera so weit weg, dass ein Bereich von w × h ins Bild passt, egal ob hoch- oder querformatig.
function rahmen(mitte, w, h, dir) {
  const tan = Math.tan((stage.cam.fov * Math.PI) / 360);
  const weit = Math.max(h / 2 / tan, w / 2 / (tan * stage.cam.aspect));
  stage.cam.position.copy(dir).normalize().multiplyScalar(weit).add(mitte);
  stage.cam.lookAt(mitte);
}

function kulisse(scene, themeId) {
  const theme = THEMES[themeId];
  scene.background = new T.Color(theme.sky);
  scene.fog = new T.Fog(theme.fog, 24, 70);
  const see = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshLambertMaterial({ color: theme.floor, emissive: theme.floor, emissiveIntensity: themeId === 'vulkan' ? 0.5 : 0 }));
  see.rotation.x = -Math.PI / 2;
  see.position.set(0, -5, -20);
  scene.add(see);
  for (let i = 0; i < 9; i++) {
    const w = (i / 8) * Math.PI * 0.9 + 0.05 * Math.PI, r = 11 + (i % 3) * 3;
    const insel = group(box(3, 0.4, 3, theme.top, 0, -0.2, 0, 0.12), box(2.6, 1, 2.6, theme.side, 0, -0.8, 0, 0.16), DECO[theme.deco[i % theme.deco.length]]());
    insel.position.set(Math.cos(w) * r, -1.5 + (i % 2) * 0.6, -Math.sin(w) * r);
    scene.add(insel);
  }
  return theme;
}

function held(scene, look, x, y, z, dreh = 0) {
  const av = makeAvatar({ ...look, pet: 'none' });
  av.position.set(x, y, z);
  av.rotation.y = dreh;
  scene.add(av);
  return av;
}

function konfetti(ort, n = 36) {
  const scene = stage.scene;
  if (!scene) return;
  const teile = Array.from({ length: n }, (_, i) => {
    const m = box(0.2, 0.2, 0.05, BUNT[i % BUNT.length], ort.x, ort.y, ort.z, 0.02);
    m.v = V((Math.random() - 0.5) * 7, 4 + Math.random() * 5, (Math.random() - 0.5) * 5);
    scene.add(m);
    return m;
  });
  let alt = 0;
  stage.tween(2.2, (k) => {
    const dt = (k - alt) * 2.2;
    alt = k;
    for (const m of teile) m.v.y -= 9 * dt, m.position.addScaledVector(m.v, dt), (m.rotation.x += dt * 7), (m.rotation.z += dt * 5);
  }).then(() => scene.remove(...teile));
}

const wackel = (obj, stark = 0.1) => stage.tween(0.5, (k) => (obj.rotation.z = Math.sin(k * Math.PI * 5) * (1 - k) * stark));
async function schreck(av) {
  av.setMood('oops');
  await stage.tween(0.5, (k) => (av.head.rotation.y = Math.sin(k * Math.PI * 5) * (1 - k) * 0.6));
  av.setMood('calm');
}

/* ---------- Turm: Jeder Klotz schiebt sich unter die Figur ---------- */
function turm(el, look, themeId, steps) {
  let av, saule, n = 0, hoch = 0, air = 0, cheer = 0, blick = 1.4, ganz = 0;
  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId);
    scene.add(platform(theme, true));
    saule = group();
    av = held(saule, look, 0, 0.08, 0, 0.35);
    scene.add(saule);
    stage.tick = (t, dt) => {
      pose(av, t, { air, cheer });
      blick += (hoch + 1.1 - blick) * (1 - Math.exp(-dt * 4));
      // Am Ende fährt die Kamera zurück, bis der ganze Turm zu sehen ist.
      rahmen(V(0, blick + (hoch / 2 + 1 - blick) * ganz, 0), 4.8, 6 + (hoch + 0.5) * ganz, V(0.5, 0.35, 1));
      stage.sunAt(V(0, hoch, 0));
    };
  });
  return {
    async hop() {
      const y = hoch, seite = n % 2 ? -1 : 1;
      const klotz = group(box(1.9, 0.8, 1.9, BUNT[n % BUNT.length], 0, 0.4, 0, 0.1), box(1.94, 0.16, 1.94, '#ffffff', 0, 0.4, 0, 0.04));
      klotz.position.y = y;
      klotz.rotation.y = seite * 0.12;
      saule.add(klotz);
      n++;
      hoch += 0.8;
      av.setMood('happy');
      await stage.tween(0.7, (k) => {
        klotz.position.x = seite * 7 * (1 - ease(Math.min(1, k * 1.5)));
        av.position.y = y + 0.08 + 0.8 * k + huepf(k) * 1.5;
        air = huepf(k);
      });
      air = 0;
      stage.tween(0.3, (k) => (klotz.scale.y = 1 - huepf(k) * 0.12)).then(() => av.setMood('calm'));
    },
    oops: () => Promise.all([wackel(saule, 0.07), schreck(av)]),
    async finish(gut) {
      cheer = gut ? 1 : 0.4;
      av.setMood('happy');
      const fahne = group(box(0.1, 1.7, 0.1, '#ffffff', 0, 0.85), box(0.8, 0.5, 0.05, '#ff4d4d', 0.42, 1.4, 0, 0.02));
      fahne.position.set(-0.75, hoch, -0.6);
      saule.add(fahne);
      konfetti(V(0, hoch + 2, 0));
      await stage.tween(1.2, (k) => (ganz = ease(k)));
    },
  };
}

/* ---------- Rakete: Teil für Teil, am Ende Start ---------- */
function rakete(el, look, themeId, steps) {
  const TEILE = [
    () => cyl(0.55, 0.8, 0.5, '#4a5063', 0, 0.45, 0, 20),
    () => cyl(0.95, 0.95, 0.9, '#eef1f6', 0, 1.15, 0, 24),
    () => group(box(0.7, 1.2, 0.16, '#ff4d4d', 1.15, 0.9, 0, 0.06), box(0.7, 1.2, 0.16, '#ff4d4d', -1.15, 0.9, 0, 0.06)),
    () => cyl(0.96, 0.96, 0.3, '#3b82ff', 0, 1.75, 0, 24),
    () => cyl(0.95, 0.95, 1, '#eef1f6', 0, 2.4, 0, 24),
    () => { const g = group(cyl(0.44, 0.44, 0.14, '#ffc533', 0, 0, 0, 24), cyl(0.33, 0.33, 0.18, '#8fe3ff', 0, 0, 0, 24, 0.4)); g.rotation.x = Math.PI / 2; g.position.set(0, 2.45, 0.95); return g; },
    () => cyl(0.96, 0.96, 0.3, '#3b82ff', 0, 3.05, 0, 24),
    () => cyl(0.5, 0.95, 0.8, '#ff4d4d', 0, 3.6, 0, 24),
    () => cyl(0.02, 0.5, 0.7, '#ff4d4d', 0, 4.35, 0, 24),
    () => group(box(0.08, 0.5, 0.08, '#aeb7c9', 0, 4.9), box(0.2, 0.2, 0.2, '#ffc533', 0, 5.2, 0, 0.08, 0.6)),
  ];
  let av, ship, n = 0, cheer = 0, air = 0, flug = 0, feuer;
  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId), platz = platform(theme, true);
    platz.scale.x = 1.35;
    scene.add(platz, box(2.6, 0.3, 2.6, '#5d6472', 0.9, 0.15, 0, 0.08));
    ship = group();
    ship.position.set(0.9, 0.2, 0);
    scene.add(ship);
    av = held(scene, look, -1.7, 0.08, 0.7, 0.5);
    feuer = group(cyl(0.45, 0.05, 1.3, '#ffb52e', 0, -0.4, 0, 14, 0.9), cyl(0.25, 0.02, 0.8, '#fff3c9', 0, -0.2, 0.05, 14, 1));
    feuer.visible = false;
    ship.add(feuer);
    stage.tick = (t) => {
      pose(av, t, { cheer, air });
      feuer.scale.y = 1 + Math.sin(t * 40) * 0.2;
      if (flug) ship.position.x = 0.9 + Math.sin(t * 1.5) * 0.12;
      rahmen(V(0, 2.7 + flug, 0), 5.6, 6.6, V(0.15, 0.22, 1));
      stage.sunAt(V(0, flug, 0));
    };
  });
  return {
    async hop() {
      const von = Math.round((n * TEILE.length) / steps), neu = group(...TEILE.slice(von, Math.round((++n * TEILE.length) / steps)).map((f) => f()));
      ship.add(neu);
      cheer = 1;
      av.setMood('happy');
      await stage.tween(0.7, (k) => {
        neu.position.y = 5 * (1 - ease(k));
        neu.rotation.y = (1 - ease(k)) * 5;
      });
      await stage.tween(0.25, (k) => ship.scale.setScalar(1 + huepf(k) * 0.05));
      cheer = 0;
      av.setMood('calm');
    },
    oops: () => Promise.all([wackel(ship, 0.06), schreck(av)]),
    async finish() {
      av.setMood('happy');
      const von = av.position.clone(), ziel = V(0.9, 2.2, 0.6);
      await stage.tween(0.8, (k) => {
        av.position.lerpVectors(von, ziel, k).y += huepf(k) * 1.6;
        av.scale.setScalar(Math.max(0.01, 1 - k * 0.72));
        air = huepf(k);
      });
      // Die Figur schaut jetzt aus dem Fenster.
      av.visible = false;
      ship.add(av.head);
      av.head.position.set(0, 2.18, 0.9);
      av.head.scale.setScalar(0.75);
      air = 0;
      feuer.visible = true;
      await stage.tween(0.6, (k) => (ship.rotation.z = Math.sin(k * 40) * 0.015));
      await stage.tween(3, (k) => ((flug = k * k * 26), (ship.position.y = 0.2 + flug)));
      konfetti(V(0.9, flug + 5, 0));
    },
  };
}

/* ---------- Wettrennen ---------- */
function auto(farbe, streifen) {
  const g = group(box(1.5, 0.5, 2.6, farbe, 0, 0.5, 0, 0.14), box(0.3, 0.52, 2.62, streifen, 0, 0.5, 0, 0.06), box(1.5, 0.3, 0.3, streifen, 0, 1.05, 1.15, 0.06), box(1.2, 0.4, 0.1, '#8fe3ff', 0, 0.9, -0.55, 0.04));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const rad = cyl(0.36, 0.36, 0.3, '#20222b', x * 0.8, 0.36, z * 0.85, 16);
    rad.rotation.z = Math.PI / 2;
    g.add(rad);
  }
  return g;
}
function rennen(el, look, themeId, steps) {
  let av, ich, er, ziel, n = 0, fehler = 0, abstand = -2.4, soll = -2.4, tempo = 7, extra = 0, cheer = 0, vorbei = false;
  const strasse = [];
  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId);
    for (let i = 0; i < 14; i++) {
      const s = group(box(5.4, 0.3, 4, i % 2 ? theme.top : theme.side, 0, -0.15, 0, 0.04), box(0.18, 0.04, 1.8, '#ffffff', 0, 0.02, 0, 0.01), box(0.3, 0.4, 4, i % 2 ? '#ffffff' : '#ff4d4d', 2.7, 0.1, 0, 0.04), box(0.3, 0.4, 4, i % 2 ? '#ffffff' : '#ff4d4d', -2.7, 0.1, 0, 0.04));
      s.position.z = 10 - i * 4;
      scene.add(s);
      strasse.push(s);
    }
    ich = auto('#3b82ff', '#ffffff');
    ich.position.x = -1.25;
    av = held(ich, look, 0, 0.1, 0.35, Math.PI);
    av.legL.visible = av.legR.visible = false;
    av.scale.setScalar(0.85);
    er = auto('#ff4d4d', '#ffc533');
    er.position.x = 1.25;
    const robo = PET.robot();
    robo.scale.setScalar(1.6);
    robo.position.set(0, 0.6, 0.3);
    robo.rotation.y = Math.PI;
    er.add(robo);
    ziel = group(box(0.3, 4, 0.3, '#ffffff', -2.9, 2), box(0.3, 4, 0.3, '#ffffff', 2.9, 2));
    for (let i = 0; i < 20; i++) ziel.add(box(0.6, 0.5, 0.2, (i + Math.floor(i / 10)) % 2 ? '#20222b' : '#ffffff', -2.7 + (i % 10) * 0.6, 3.6 + Math.floor(i / 10) * 0.5, 0, 0.02));
    ziel.position.z = -200;
    scene.add(ich, er, ziel);
    stage.tick = (t, dt) => {
      const v = tempo + extra;
      for (const s of strasse) if ((s.position.z += v * dt) > 12) s.position.z -= 56;
      abstand += (soll - abstand) * (1 - Math.exp(-dt * 2.5));
      er.position.z = abstand + Math.sin(t * 1.3) * 0.15;
      ich.position.y = Math.abs(Math.sin(t * 13)) * 0.03;
      er.position.y = Math.abs(Math.sin(t * 12)) * 0.03;
      pose(av, t, { cheer });
      if (!cheer) av.armL.rotation.x = av.armR.rotation.x = -1.2;
      if (vorbei) ziel.position.z += v * dt;
      rahmen(V(0, 1, -1.2), 6.6, 7.4, V(0.32, 0.6, 1));
      stage.sunAt(V(0, 0, 0));
    };
  });
  return {
    async hop() {
      n++;
      soll = -2.4 + (n / steps) * 6.4 - Math.min(fehler, 3) * 0.3;
      av.setMood('happy');
      await stage.tween(1, (k) => {
        extra = huepf(k) * 26;
        ich.rotation.x = huepf(k) * 0.12;
      });
      extra = 0;
      av.setMood('calm');
    },
    async oops() {
      fehler++;
      soll -= 0.6;
      await Promise.all([schreck(av), stage.tween(0.6, (k) => (ich.rotation.y = Math.sin(k * Math.PI * 4) * (1 - k) * 0.18))]);
    },
    async finish() {
      soll = Math.max(soll, 2.6);
      ziel.position.z = -26;
      vorbei = true;
      await stage.tween(1.4, (k) => (extra = 14 * (1 - k)));
      await stage.tween(1, (k) => (tempo = 7 * (1 - k)));
      vorbei = false;
      cheer = 1;
      av.setMood('happy');
      av.rotation.y = 0.3;
      konfetti(V(-1.2, 3, -1));
    },
  };
}

/* ---------- Tiere befreien ---------- */
function tiere(el, look, themeId, steps) {
  const ARTEN = ['cat', 'chick', 'robot', 'dragon'];
  const alle = [];
  let av, n = 0, cheer = 0, fest = 0;
  const breite = 7.6;
  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId), platz = platform(theme, true);
    platz.scale.set(2.1, 1, 1.35);
    scene.add(platz);
    av = held(scene, look, 0, 0.08, -0.2, 0.2);
    const oben = Math.ceil(steps / 2);
    for (let i = 0; i < steps; i++) {
      const links = i % 2 === 0, reihe = Math.floor(i / 2);
      const x = (links ? -1 : 1) * (1.35 + (reihe % 2) * 1.35), z = -1.7 + (Math.floor(reihe / 2) / Math.max(1, Math.ceil(oben / 2) - 1)) * 1.7;
      const tier = PET[ARTEN[i % 4]](), kaefig = group(box(1.05, 0.1, 1.05, '#8b93a5', 0, 1.15, 0, 0.03), box(1.05, 0.1, 1.05, '#8b93a5', 0, 0.05, 0, 0.03));
      for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) kaefig.add(box(0.08, 1.1, 0.08, '#cfd6e4', a * 0.46, 0.6, b * 0.46, 0.02));
      const ort = V(x, 0.08, z);
      tier.position.copy(ort);
      kaefig.position.copy(ort);
      scene.add(tier, kaefig);
      alle.push({ tier, kaefig, ort, ziel: V((i - (steps - 1) / 2) * (breite / steps), 0.08, 2.2), frei: false });
    }
    stage.tick = (t) => {
      pose(av, t, { cheer });
      alle.forEach((a, i) => {
        if (a.frei) a.tier.position.y = 0.08 + Math.abs(Math.sin(t * (fest ? 7 : 3) + i)) * (fest ? 0.9 : 0.12);
        else if (!a.laeuft) a.tier.rotation.y = Math.sin(t * 1.5 + i) * 0.5;
      });
      rahmen(V(0, 0.9, 0.2), 9.6, 5.4, V(0, 0.55, 1));
      stage.sunAt(V(0, 0, 0));
    };
  });
  return {
    async hop() {
      const a = alle[n++];
      if (!a) return;
      a.laeuft = true;
      av.setMood('happy');
      av.rotation.y = Math.atan2(a.ort.x, a.ort.z + 3);
      cheer = 1;
      await stage.tween(0.4, (k) => {
        a.kaefig.position.y = 0.08 + ease(k) * 5;
        a.kaefig.rotation.y = k * 3;
        a.kaefig.scale.setScalar(Math.max(0.01, 1 - k));
      });
      stage.scene?.remove(a.kaefig);
      await stage.tween(0.7, (k) => {
        a.tier.position.lerpVectors(a.ort, a.ziel, k).y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.9;
        a.tier.rotation.y = k * Math.PI * 2;
      });
      a.frei = true;
      cheer = 0;
      av.setMood('calm');
    },
    oops: () => Promise.all([schreck(av), alle[n] && wackel(alle[n].kaefig, 0.15)]),
    async finish() {
      fest = cheer = 1;
      av.setMood('happy');
      konfetti(V(0, 2.5, 1));
    },
  };
}

/* ---------- Klotz-Riese: Bälle werfen, bis er gute Laune hat ---------- */
function riese(el, look, themeId, steps) {
  const PLATZ = [[-1.75, 2.5, 0.2], [1.75, 2.5, 0.2], [0, 4.75, 0], [0, 3.95, 0], [-0.85, 3.85, 0.2], [0.85, 3.85, 0.2], [-1.75, 1.6, 0.4], [1.75, 1.6, 0.4], [-0.75, 0.6, 1.35], [0.75, 0.6, 1.35]];
  const klotze = [];
  let av, boss, koerper, brauen, mund, n = 0, wurf = 0, cheer = 0, lach = 0, freund = false;
  const farbe = { insel: '#8d6bff', fabrik: '#3b82ff', turm: '#ff8a2b', eis: '#8d6bff', zucker: '#3bc7ff', vulkan: '#2fc46b', arena: '#8d6bff' }[themeId];
  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId), a = platform(theme, true), b = platform(theme, true);
    a.position.set(1.5, 0, -1.4);
    b.position.set(-2.6, 0, 1.4);
    b.scale.setScalar(0.62);
    scene.add(a, b);
    const auge = (x) => group(box(0.62, 0.66, 0.1, '#ffffff', x, 2.65, 1.23, 0.06), box(0.24, 0.3, 0.1, '#20222b', x * 0.86, 2.58, 1.29, 0.04));
    brauen = group(box(0.8, 0.18, 0.14, '#20222b', -0.56, 3.12, 1.27, 0.03), box(0.8, 0.18, 0.14, '#20222b', 0.56, 3.12, 1.27, 0.03));
    brauen.children[0].rotation.z = -0.38;
    brauen.children[1].rotation.z = 0.38;
    mund = group(box(1.3, 0.42, 0.1, '#20222b', 0, 1.62, 1.23, 0.05), ...[-0.4, 0, 0.4].map((x) => box(0.24, 0.18, 0.1, '#ffffff', x, 1.73, 1.27, 0.02)));
    koerper = group(box(2.8, 2.9, 2.4, farbe, 0, 1.95, 0, 0.22), auge(-0.56), auge(0.56), brauen, mund, box(0.8, 0.6, 0.9, farbe, -0.75, 0.3, 0.1, 0.12), box(0.8, 0.6, 0.9, farbe, 0.75, 0.3, 0.1, 0.12));
    boss = group(koerper);
    for (let i = 0; i < steps; i++) {
      const [x, y, z] = PLATZ[i % PLATZ.length], k = box(0.8, 0.8, 0.8, BUNT[i % BUNT.length], x, y, z, 0.1);
      boss.add(k);
      klotze.push(k);
    }
    boss.position.set(1.5, 0.08, -1.4);
    boss.rotation.y = -0.45;
    scene.add(boss);
    av = held(scene, look, -2.6, 0.08, 1.4, Math.PI * 0.72);
    stage.tick = (t) => {
      pose(av, t, { cheer });
      if (wurf) av.armR.rotation.x = -3 + wurf * 2.6;
      koerper.scale.y = 1 + Math.sin(t * 2) * 0.015;
      boss.position.y = 0.08 + (freund ? Math.abs(Math.sin(t * 5)) * 0.8 : lach * Math.abs(Math.sin(t * 16)) * 0.35);
      rahmen(V(-0.2, 2.3, 0), 7.6, 6.4, V(-0.12, 0.28, 1));
      stage.sunAt(V(0, 0, 0));
    };
  });
  return {
    async hop() {
      const k = klotze[n++];
      if (!k) return;
      av.setMood('happy');
      const ball = box(0.42, 0.42, 0.42, '#ffc533', 0, 0, 0, 0.16, 0.3), von = V(-2.3, 2, 1.2), nach = k.getWorldPosition(V(0, 0, 0));
      await stage.tween(0.22, (x) => (wurf = Math.max(0.01, x)));
      stage.scene?.add(ball);
      await stage.tween(0.42, (x) => (ball.position.lerpVectors(von, nach, x).y += huepf(x) * 1.2, (ball.rotation.x = x * 9)));
      wurf = 0;
      stage.scene?.remove(ball);
      stage.scene?.attach(k);
      const o = k.position.clone(), seite = o.x > 1.5 ? 1 : -1;
      stage.tween(0.35, (x) => (koerper.rotation.x = -huepf(x) * 0.16));
      await stage.tween(0.8, (x) => {
        k.position.set(o.x + seite * x * 4, o.y + x * 4.5 - x * x * 11, o.z + x * 1.5);
        k.rotation.set(x * 7, x * 5, 0);
      });
      stage.scene?.remove(k);
      av.setMood('calm');
    },
    async oops() {
      lach = 1;
      await Promise.all([schreck(av), stage.tween(0.8, () => {})]);
      lach = 0;
    },
    async finish() {
      // Der Riese bekommt gute Laune und wird klein und freundlich.
      konfetti(V(1.5, 3, -0.5));
      for (const b of brauen.children) b.rotation.z *= -0.6;
      koerper.remove(mund);
      koerper.add(group(box(1.1, 0.2, 0.1, '#20222b', 0, 1.6, 1.23, 0.05), box(0.22, 0.3, 0.1, '#20222b', -0.55, 1.75, 1.23, 0.05), box(0.22, 0.3, 0.1, '#20222b', 0.55, 1.75, 1.23, 0.05), box(0.3, 0.2, 0.08, '#ff8fb8', -1.05, 2.05, 1.23, 0.04), box(0.3, 0.2, 0.08, '#ff8fb8', 1.05, 2.05, 1.23, 0.04)));
      await stage.tween(0.8, (k) => {
        boss.scale.setScalar(1 - 0.42 * ease(k));
        boss.position.x = 1.5 - k * 0.9;
        boss.position.z = -1.4 + k * 1.2;
        av.rotation.y = Math.PI * 0.72 - k * (Math.PI * 0.72 - 0.3);
      });
      freund = true;
      cheer = 1;
      av.setMood('happy');
    },
  };
}

const SZENEN = { turm, rakete, rennen, tiere, riese, huepfen: (...a) => stage.course(...a) };
export function startScene(mode, el, look, themeId, steps) {
  if (!stage.ok) return RUHE;
  return (SZENEN[mode] ?? SZENEN.huepfen)(el, look, themeId, steps);
}

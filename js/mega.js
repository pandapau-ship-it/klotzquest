// Mega-Spiel für Master: frei über die große Wiese mitten in der eigenen Stadt laufen, sammeln, Schätze finden
// und am Ende im Goldregen den Klotz-König besiegen. Steuerung und Anzeigen stehen in js/screens/mega.js.
import * as T from '../vendor/three.js';
import { stage, DECO, box, cyl, group, makeAvatar, pose } from './stage.js';
import { stadtteil, masterTurm, verschmelze, himmel, wolken } from './stadt.js';
import { makeRng } from './rng.js';

export const WIESE = 46; // Radius der Wiese
export const DAUER = 90, FINALE = 30; // Sekunden, davon das Finale
export const KRAFT = {
  magnet: { name: 'Magnet', farbe: '#ff5f57', dauer: 9 },
  turbo: { name: 'Turbo', farbe: '#5cf2ff', dauer: 8 },
  riese: { name: 'Riese', farbe: '#7dffb8', dauer: 9 },
  doppelt: { name: 'Doppelte Punkte', farbe: '#ffd84a', dauer: 10 },
};
export const PUNKTE = { coin: 10, gem: 50, schleim: 100, truhe: 250, koenig: 500, sieg: 2500 };
/** So viele Münzen gibt es für die Punkte. Viel mehr als sonst, aber gedeckelt. */
export const muenzenFuer = (punkte) => Math.min(400, 60 + Math.round(punkte / 150));

const glatt = (x, a, b) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Höhe der Wiese an einer Stelle: sanfte Hügel, flach in der Mitte und am Ufer */
export function hoehe(x, z) {
  const r = Math.hypot(x, z);
  if (r > WIESE) return Math.max(-3.4, (WIESE - r) * 0.7);
  const huegel = 1.7 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) + Math.sin(x * 0.05 - z * 0.13 + 2) + 1.1;
  return Math.max(-0.4, huegel) * glatt(r, 7, 15) * (1 - glatt(r, WIESE - 9, WIESE - 1));
}
const mix = (a, b, k) => a + (b - a) * k;

export function startMega(el, look, themen, { seed = Date.now(), dauer = DAUER, on = {} } = {}) {
  const rng = makeRng(seed), zufall = (a, b) => a + rng.next() * (b - a);
  const wind = { value: 0 }, held = { value: new T.Vector3() };
  const o3 = new T.Object3D(), v = new T.Vector3();
  let av, truhe, strahl, pfeil, koenig = null, muenzMesh, edelMesh, meer;
  let laeuft = false, flieg = false, nah = 0, zeit = dauer, finale = false, ende = false, flug = 0, regnet = 0;
  const p = { x: 0, y: 0, z: 13, vx: 0, vz: 0, vy: 0, blick: Math.PI, boden: true, spruenge: 0, gr: 1, taumel: 0, schutz: 0, schritt: 0, stauch: 0 };
  const lenk = { x: 0, z: 0 };
  let kamera = Math.PI, serie = 0, punkte = 0;
  const kraft = {}, dinge = [], schleime = [], hindernis = [], pilze = [];
  const mal = () => Math.min(5, 1 + Math.floor(serie / 10)) * (kraft.doppelt > 0 ? 2 : 1) * (finale ? 2 : 1);
  const boden = (x, z) => hoehe(x, z);

  /* ---------- Welt bauen ---------- */

  function gelaende(scene) {
    const g = new T.PlaneGeometry(116, 116, 150, 150).rotateX(-Math.PI / 2), pos = g.attributes.position, farben = [], c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z), y = boden(x, z);
      pos.setY(i, y);
      const w = Math.atan2(z, x), weg = Math.min(Math.abs(r - 24 - Math.sin(w * 5) * 2), r > 5 && r < WIESE ? Math.abs(Math.sin(w * 3)) * r * 0.34 : 9);
      if (r > WIESE - 1.6) c.set('#f3dc9a');
      else if (weg < 1.15) c.set('#e2c07c');
      else c.set('#49b845').lerp(new T.Color(Math.sin(x * 0.7) * Math.sin(z * 0.6) > 0 ? '#62d04f' : '#3da940'), 0.45).lerp(new T.Color('#a6e85a'), Math.max(0, y) * 0.17);
      farben.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(farben, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    m.eigen = true;
    scene.add(m);
  }
  const aufWeg = (x, z) => { const r = Math.hypot(x, z), w = Math.atan2(z, x); return Math.abs(r - 24 - Math.sin(w * 5) * 2) < 1.5 || Math.abs(Math.sin(w * 3)) * r * 0.34 < 1.5; };

  // Gras aus vielen kleinen Büscheln. Der Wind und die Schritte der Figur biegen es in der Grafikkarte.
  function gras(scene) {
    const pos = [], col = [];
    for (let i = 0; i < 6; i++) {
      const w = i * 1.05, dx = Math.cos(w) * 0.16, dz = Math.sin(w) * 0.16, l = 0.42 + (i % 3) * 0.14, q = 0.055;
      pos.push(dx - Math.sin(w) * q, 0, dz + Math.cos(w) * q, dx + Math.sin(w) * q, 0, dz - Math.cos(w) * q, dx * 1.9, l, dz * 1.9);
      col.push(0.12, 0.46, 0.1, 0.12, 0.46, 0.1, 0.4, 0.8, 0.17);
    }
    const g = new T.BufferGeometry(), n = 4200;
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.wind = wind;
      s.uniforms.held = held;
      s.vertexShader = `uniform float wind; uniform vec3 held;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 fuss = instanceMatrix[3].xyz;
        float biegt = position.y * position.y * 1.6;
        transformed.x += sin(wind * 2.1 + fuss.x * 0.35 + fuss.z * 0.2) * biegt * 0.34;
        transformed.z += cos(wind * 1.7 + fuss.z * 0.3) * biegt * 0.2;
        vec2 weg = fuss.xz - held.xz;
        float nah = max(0.0, 1.0 - length(weg) / 1.5);
        transformed.xz += normalize(weg + 0.001) * nah * biegt * 1.6;
        transformed.y *= 1.0 - nah * 0.55;`);
      // Halme bekommen von beiden Seiten Licht, sonst wirken die Rückseiten schwarz
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
    };
    const halme = new T.InstancedMesh(g, m, n);
    let i = 0;
    while (i < n) {
      const w = zufall(0, Math.PI * 2), r = Math.sqrt(rng.next()) * (WIESE - 2.4), x = Math.cos(w) * r, z = Math.sin(w) * r;
      if (r < 5.4 || aufWeg(x, z)) continue;
      o3.position.set(x, boden(x, z) - 0.02, z);
      o3.rotation.set(0, 0, 0);
      o3.scale.setScalar(zufall(0.8, 1.5));
      o3.updateMatrix();
      halme.setMatrixAt(i++, o3.matrix);
    }
    halme.receiveShadow = true;
    halme.frustumCulled = false;
    halme.eigen = true;
    scene.add(halme);
    // Blumen
    const FARBEN = ['#ffffff', '#ffd84a', '#ff6fb5', '#b79bff', '#ff8a5c'].map((f) => new T.Color(f));
    const bluete = new T.InstancedMesh(new T.CylinderGeometry(0.15, 0.09, 0.08, 6), new T.MeshLambertMaterial(), 420);
    for (let k = 0; k < 420; k++) {
      const w = zufall(0, Math.PI * 2), r = zufall(7, WIESE - 3), x = Math.cos(w) * r, z = Math.sin(w) * r;
      o3.position.set(x, boden(x, z) + zufall(0.24, 0.44), z);
      o3.rotation.set(zufall(-0.4, 0.4), 0, zufall(-0.4, 0.4));
      o3.scale.setScalar(zufall(0.8, 1.5));
      o3.updateMatrix();
      bluete.setMatrixAt(k, o3.matrix);
      bluete.setColorAt(k, FARBEN[k % 5]);
    }
    bluete.frustumCulled = false;
    scene.add(bluete);
  }

  function kulisse(scene) {
    himmel(scene, '#2f9df0', '#dff4ff');
    scene.fog = new T.Fog('#cfeaff', 55, 150);
    // Meer mit wandernden Wellen
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    (x.fillStyle = '#2f9fe6'), x.fillRect(0, 0, 128, 128), (x.strokeStyle = '#7fd0ff'), (x.lineWidth = 3), (x.lineCap = 'round');
    for (const [a, b, l] of [[10, 20, 26], [70, 44, 34], [24, 76, 30], [84, 100, 24], [50, 118, 18]]) x.beginPath(), x.moveTo(a, b), x.quadraticCurveTo(a + l / 2, b - 7, a + l, b), x.stroke();
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = 1000; // RepeatWrapping
    t.repeat.set(60, 60);
    t.colorSpace = T.SRGBColorSpace;
    meer = new T.Mesh(new T.PlaneGeometry(420, 420), new T.MeshLambertMaterial({ map: t }));
    meer.rotation.x = -Math.PI / 2;
    meer.position.y = -1.1;
    scene.add(meer);
    gelaende(scene);
    gras(scene);
    // Die eigene Stadt steht rundherum, der Master-Turm in der Mitte.
    themen.forEach((th, i) => {
      const w = ((i + 0.5) / themen.length) * Math.PI * 2, r = WIESE + 9.5, g = stadtteil(th, false, true);
      g.scale.setScalar(2.5);
      g.position.set(Math.cos(w) * r, 0.35, Math.sin(w) * r);
      g.rotation.y = Math.atan2(-Math.cos(w), -Math.sin(w));
      scene.add(g);
    });
    const turm = masterTurm(false);
    turm.position.y = 0.2;
    scene.add(turm);
    hindernis.push([0, 0, 3.5]);
    // Bäume, Felsen und Pilze zum Hochspringen
    const alles = group();
    for (let i = 0; i < 46; i++) {
      const w = zufall(0, Math.PI * 2), r = zufall(11, WIESE - 4), bx = Math.cos(w) * r, bz = Math.sin(w) * r;
      if (aufWeg(bx, bz) || Math.hypot(bx, bz - 13) < 9 || hindernis.some(([hx, hz]) => Math.hypot(hx - bx, hz - bz) < 4.5)) continue;
      const art = ['tree', 'tree', 'pine', 'rock', 'tree'][i % 5], d = DECO[art](), s = art === 'rock' ? 1.1 : zufall(1.1, 1.7);
      d.scale.setScalar(s);
      d.rotation.y = zufall(0, 6);
      d.position.set(bx, boden(bx, bz) - 0.08, bz);
      alles.add(d);
      hindernis.push([bx, bz, art === 'rock' ? 1.1 : 0.55 * s]);
    }
    for (let i = 0; i < 7; i++) {
      const w = (i / 7) * Math.PI * 2 + 0.35, r = i % 2 ? 16 : 32, px = Math.cos(w) * r, pz = Math.sin(w) * r, y = boden(px, pz);
      const kappe = verschmelze(group(cyl(0.7, 1.15, 0.5, '#ff4d4d', 0, 0, 0, 18), cyl(0.4, 0.7, 0.18, '#ff4d4d', 0, 0.32, 0, 18), ...[0, 1, 2, 3, 4].map((k) => cyl(0.17, 0.17, 0.08, '#ffffff', Math.cos(k * 1.257) * 0.66, 0.26, Math.sin(k * 1.257) * 0.66, 10)), cyl(0.2, 0.2, 0.08, '#ffffff', 0, 0.42, 0, 10)));
      kappe.position.set(px, y + 0.75, pz);
      scene.add(kappe);
      alles.add(cyl(0.38, 0.48, 0.8, '#fff3dc', px, y + 0.3, pz, 14));
      pilze.push({ x: px, z: pz, y: y + 1, kappe, feder: 0 });
    }
    scene.add(verschmelze(alles));
    wolken(scene, 16, 90, 20, -50).forEach((w, i) => (w.scale.setScalar(2.2), i % 2 && (w.position.z *= -1)));
  }

  /* ---------- Dinge zum Sammeln ---------- */

  const MAX = 300;
  function lege(x, z, hoch, art = 'coin', mehr = {}) {
    if (dinge.length >= MAX || Math.hypot(x, z) > WIESE - 2.5) return;
    if (hindernis.some(([hx, hz, hr]) => Math.hypot(hx - x, hz - z) < hr + 0.6)) return;
    dinge.push({ x, z, y: boden(x, z) + hoch, art, alter: 0, dreh: x + z, ...mehr });
  }
  // Eine Spur aus Münzen: Bogen, Kreis, Sprungbogen oder eine Säule über einem Pilz
  function spur(fern = 0) {
    let x, z, n = 0;
    do {
      const w = zufall(0, Math.PI * 2), r = zufall(8, WIESE - 7);
      (x = Math.cos(w) * r), (z = Math.sin(w) * r);
    } while (Math.hypot(x - p.x, z - p.z) < fern && n++ < 20);
    const art = rng.int(0, 4), w = zufall(0, Math.PI * 2);
    if (art === 0) for (let i = 0; i < 8; i++) lege(x + Math.cos(w + i * 0.785) * 2.4, z + Math.sin(w + i * 0.785) * 2.4, 0.9);
    else if (art === 1) for (let i = 0; i < 7; i++) lege(x + Math.cos(w) * i * 1.4, z + Math.sin(w) * i * 1.4, 0.9 + Math.sin((i / 6) * Math.PI) * 1.9);
    else if (art === 2) {
      const pilz = rng.pick(pilze);
      if (dinge.some((d) => Math.hypot(d.x - pilz.x, d.z - pilz.z) < 1)) return;
      for (let i = 0; i < 5; i++) dinge.push({ x: pilz.x, z: pilz.z, y: pilz.y + 1.6 + i * 1.15, art: i === 4 ? 'gem' : 'coin', alter: 0, dreh: i });
    } else for (let i = 0; i < 9; i++) lege(x + Math.cos(w + i * 0.2) * i * 1.35, z + Math.sin(w + i * 0.2) * i * 1.35, 0.9, i === 8 ? 'gem' : 'coin');
  }
  // Münzen, die herausspringen und liegen bleiben
  function fontaene(x, y, z, n, wucht = 6, edel = 5) {
    for (let i = 0; i < n; i++) {
      const w = zufall(0, Math.PI * 2), k = zufall(0.4, 1) * wucht;
      if (dinge.length < MAX) dinge.push({ x, y, z, vx: Math.cos(w) * k, vz: Math.sin(w) * k, vy: zufall(7, 12), art: i % edel === edel - 1 ? 'gem' : 'coin', alter: 0, dreh: i, frei: true });
    }
  }

  /* ---------- Truhe, Schleime, König ---------- */

  function baueTruhe(scene) {
    const deckel = group(box(1.5, 0.5, 1, '#c9822e', 0, 0.2, 0.5, 0.12), box(1.54, 0.14, 1.04, '#ffc533', 0, 0.1, 0.5, 0.03, 0.3), box(0.3, 0.36, 0.12, '#ffe48a', 0, 0.02, 1.02, 0.04, 0.6));
    deckel.position.set(0, 0.8, -0.5);
    truhe = group(box(1.5, 0.8, 1, '#a9642a', 0, 0.4, 0, 0.06), box(1.54, 0.14, 1.04, '#ffc533', 0, 0.12, 0, 0.03, 0.3), ...[-0.6, 0.6].map((x) => box(0.16, 0.82, 1.05, '#ffc533', x, 0.4, 0, 0.03, 0.3)), box(1.2, 0.1, 0.7, '#fff3b8', 0, 0.8, 0, 0.03, 1), deckel);
    truhe.deckel = deckel;
    strahl = new T.Mesh(new T.CylinderGeometry(0.7, 1.3, 34, 16, 1, true), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide, fog: false }));
    pfeil = group(cyl(0, 0.34, 0.6, '#ffd84a', 0, 0, 0.3, 4, 0.8), box(0.22, 0.12, 0.5, '#ffd84a', 0, 0, -0.2, 0.03, 0.8));
    pfeil.children[0].rotation.x = Math.PI / 2;
    pfeil.traverse((m) => (m.castShadow = false));
    scene.add(truhe, strahl, pfeil);
    setzeTruhe();
  }
  let truheNr = 0;
  const REIHENFOLGE = ['turbo', 'magnet', 'riese', 'doppelt'];
  function setzeTruhe() {
    let x, z, n = 0;
    do {
      const w = zufall(0, Math.PI * 2), r = zufall(14, WIESE - 7);
      (x = Math.cos(w) * r), (z = Math.sin(w) * r);
    } while ((Math.hypot(x - p.x, z - p.z) < (truheNr ? 20 : 12) || Math.hypot(x - p.x, z - p.z) > 40 || hindernis.some(([hx, hz, r2]) => Math.hypot(hx - x, hz - z) < r2 + 1.6)) && n++ < 60);
    truhe.offen = 0;
    truhe.deckel.rotation.x = 0;
    truhe.position.set(x, boden(x, z), z);
    truhe.rotation.y = Math.atan2(p.x - x, p.z - z);
    truhe.scale.setScalar(1.15);
    strahl.position.set(x, 17, z);
    truhe.visible = strahl.visible = pfeil.visible = true;
  }
  const baueSchleim = (f, gold) => {
    const k = verschmelze(group(box(1.15, 0.9, 1.05, f, 0, 0.45, 0, 0.26), ...[-0.24, 0.24].flatMap((x) => [box(0.26, 0.3, 0.06, '#ffffff', x, 0.58, 0.52, 0.05), box(0.12, 0.17, 0.05, '#20222b', x, 0.56, 0.56, 0.03)]), box(0.36, 0.08, 0.05, '#20222b', 0, 0.3, 0.53, 0.02),
      ...(gold ? [box(0.8, 0.2, 0.8, '#ff4d88', 0, 0.96, 0, 0.04), ...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]].map(([x, z]) => cyl(0.01, 0.13, 0.34, '#ffd84a', x * 0.32, 1.2, z * 0.32, 6))] : [box(0.1, 0.2, 0.1, f, 0, 0.98, 0, 0.03), box(0.18, 0.18, 0.18, '#ffffff', 0, 1.12, 0, 0.07)])));
    return k;
  };
  function neuerSchleim(i) {
    const s = { mesh: baueSchleim(['#5fd06a', '#b46bff', '#ff8a4c', '#4cc3ff'][i % 4]), takt: zufall(0, 6), platt: 0 };
    platziere(s);
    schleime.push(s);
    stage.scene.add(s.mesh);
  }
  function platziere(s) {
    let n = 0;
    do {
      const w = zufall(0, Math.PI * 2), r = zufall(12, WIESE - 5);
      (s.x = Math.cos(w) * r), (s.z = Math.sin(w) * r);
    } while (Math.hypot(s.x - p.x, s.z - p.z) < 16 && n++ < 20);
    s.blick = zufall(0, 6);
    s.platt = 0;
    s.neu = 0;
  }

  /* ---------- Aufbau ---------- */

  stage.mount(el, (scene) => {
    kulisse(scene);
    baueTruhe(scene);
    const gold = verschmelze(group(cyl(0.42, 0.42, 0.12, '#ffc533', 0, 0, 0, 18), cyl(0.27, 0.27, 0.16, '#ffe99a', 0, 0, 0, 18))).children[0].geometry.rotateX(Math.PI / 2);
    const kristall = verschmelze(group(cyl(0, 0.36, 0.42, '#7df3ff', 0, 0.2, 0, 6), cyl(0.36, 0, 0.5, '#29b6ee', 0, -0.26, 0, 6))).children[0].geometry;
    muenzMesh = new T.InstancedMesh(gold, new T.MeshLambertMaterial({ vertexColors: true, emissive: '#b06a00', emissiveIntensity: 0.45 }), MAX);
    edelMesh = new T.InstancedMesh(kristall, new T.MeshLambertMaterial({ vertexColors: true, emissive: '#0a6f9e', emissiveIntensity: 0.6 }), MAX);
    for (const m of [muenzMesh, edelMesh]) (m.frustumCulled = false), (m.castShadow = true), (m.count = 0), scene.add(m);
    for (let i = 0; i < 15; i++) spur();
    // Eine Spur gleich vor der Nase zeigt, worum es geht.
    for (let i = 0; i < 8; i++) lege(Math.sin(i * 0.5) * 1.2, 16.5 + i * 1.5, 0.9);
    for (let i = 0; i < 8; i++) neuerSchleim(i);
    av = makeAvatar({ ...look, pet: 'none', glow: look.glow });
    scene.add(av);
    p.blick = 0;
    kamera = 0;
    stage.sun.shadow.mapSize.set(1536, 1536);
    Object.assign(stage.sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, far: 60 });
    stage.cam.far = 260;
    stage.tick = tick;
    tick(0, 0);
  });

  /* ---------- Ereignisse ---------- */

  const ort = (x, y, z) => stage.ort(x, y, z);
  function gibPunkte(art, x, y, z) {
    const n = PUNKTE[art] * mal();
    punkte += n;
    on.punkte?.({ n, art, punkte, serie, mal: mal(), ort: ort(x, y, z) });
  }
  function treffer(vonX, vonZ) {
    if (p.schutz > 0 || kraft.riese > 0) return;
    const w = Math.atan2(p.x - vonX, p.z - vonZ);
    (p.vx = Math.sin(w) * 11), (p.vz = Math.cos(w) * 11), (p.vy = 6);
    p.boden = false;
    p.taumel = 0.55;
    p.schutz = 1.8;
    serie = 0;
    av.setMood('oops');
    stage.beben(0.3);
    on.autsch?.({ ort: ort(p.x, p.y + 1.6, p.z) });
  }
  function starteFinale() {
    finale = true;
    himmel(stage.scene, '#ff8a3c', '#ffe9a8');
    stage.scene.fog.color.set('#ffdf9e');
    stage.sun.color.set('#ffd9a0');
    truhe.visible = strahl.visible = pfeil.visible = false;
    for (const s of schleime.splice(0)) fontaene(s.x, boden(s.x, s.z) + 0.6, s.z, 3), stage.scene.remove(s.mesh);
    // Der König landet ein Stück vor der Figur.
    const w = kamera, kx = p.x + Math.sin(w) * 11, kz = p.z + Math.cos(w) * 11, r = Math.hypot(kx, kz), f = r > WIESE - 9 ? (WIESE - 9) / r : 1;
    koenig = { mesh: baueSchleim('#ffc533', true), x: kx * f, z: kz * f, y: 26, vy: 0, leben: 7, takt: 0, wut: 0, da: false, dx: 0, dz: 0, blick: 0 };
    if (Math.hypot(koenig.x, koenig.z) < 7) koenig.x += 9;
    koenig.mesh.scale.setScalar(3.1);
    stage.scene.add(koenig.mesh);
    on.finale?.();
  }

  /* ---------- Ein Bild weiter ---------- */

  function tick(t, dt) {
    wind.value = t;
    meer.material.map.offset.set(t * 0.012, t * 0.02);
    if (laeuft) {
      zeit -= dt;
      for (const k in kraft) if (kraft[k] > 0 && (kraft[k] -= dt) <= 0) on.kraftWeg?.(k);
      if (!finale && zeit <= FINALE) starteFinale();
      on.zeit?.(Math.max(0, zeit), kraft);
      if (zeit <= 0) schluss();
    }
    bewege(t, dt);
    sammle(t, dt);
    if (laeuft || !ende) monster(t, dt);
    if (koenig) derKoenig(t, dt);
    dieTruhe(t, dt);
    for (const q of pilze) {
      q.feder *= Math.exp(-dt * 4);
      const s = Math.sin(q.feder * 16) * q.feder * 0.5;
      q.kappe.scale.set(1 - s, 1 + s, 1 - s);
    }
    blickfuehrung(t, dt);
  }

  function bewege(t, dt) {
    const riese = kraft.riese > 0;
    p.gr += ((riese ? 2.6 : 1) - p.gr) * (1 - Math.exp(-dt * 6));
    p.taumel -= dt;
    p.schutz -= dt;
    const kann = laeuft && p.taumel <= 0, staerke = kann ? Math.min(1, Math.hypot(lenk.x, lenk.z)) : 0;
    const tempo = (kraft.turbo > 0 ? 15 : 9.2) * (riese ? 1.15 : 1);
    // Die Richtung gilt so, wie man sie auf dem Bildschirm sieht.
    const w = Math.atan2(lenk.x, lenk.z) + kamera, zx = Math.sin(w) * staerke * tempo, zz = Math.cos(w) * staerke * tempo;
    const griff = 1 - Math.exp(-dt * (p.taumel > 0 ? 1.5 : p.boden ? 9 : 4));
    p.vx += (zx - p.vx) * griff;
    p.vz += (zz - p.vz) * griff;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    for (const [hx, hz, hr] of hindernis) {
      const dx = p.x - hx, dz = p.z - hz, d = Math.hypot(dx, dz), r = hr + 0.45;
      if (d < r && p.y < boden(hx, hz) + 3.4 && !(riese && hr < 2)) (p.x = hx + (dx / (d || 1)) * r), (p.z = hz + (dz / (d || 1)) * r);
    }
    const r = Math.hypot(p.x, p.z);
    if (r > WIESE - 1.4) (p.x *= (WIESE - 1.4) / r), (p.z *= (WIESE - 1.4) / r);
    const h = boden(p.x, p.z), fiel = p.vy;
    p.vy -= 25 * dt;
    p.y += p.vy * dt;
    // Pilze schleudern hoch.
    for (const q of pilze) if (p.vy < 0 && Math.hypot(p.x - q.x, p.z - q.z) < 1.35 && p.y < q.y + 0.25 && p.y > q.y - 1.1) {
      p.vy = 16.5;
      p.y = q.y + 0.2;
      p.spruenge = 1;
      p.boden = false;
      q.feder = 1;
      on.pilz?.({ ort: ort(q.x, q.y, q.z) });
    }
    if (p.y <= h || (p.boden && p.vy <= 0 && p.y < h + 0.35)) {
      if (!p.boden && fiel < -5) (p.stauch = 1), on.landung?.({ ort: ort(p.x, h + 0.1, p.z), riese }), riese && stage.beben(0.16);
      p.y = h;
      p.vy = 0;
      p.boden = true;
      p.spruenge = 0;
    } else p.boden = false;
    const v2 = Math.hypot(p.vx, p.vz);
    if (staerke > 0.05) {
      const d = ((Math.atan2(p.vx, p.vz) - p.blick + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      p.blick += d * (1 - Math.exp(-dt * 11));
      p.neig = mix(p.neig ?? 0, -Math.max(-0.35, Math.min(0.35, d * 0.9)), 1 - Math.exp(-dt * 8));
    } else p.neig = (p.neig ?? 0) * Math.exp(-dt * 8);
    p.schritt += dt * v2 * 1.25 / p.gr;
    p.stauch = Math.max(0, p.stauch - dt * 5);
    const lang = 1 + (p.boden ? 0 : Math.min(0.14, Math.abs(p.vy) * 0.015)) - p.stauch * 0.22;
    av.position.set(p.x, p.y + 0.02, p.z);
    av.rotation.set(0, p.blick, 0);
    av.body.rotation.set(Math.min(0.24, v2 * 0.016), 0, p.neig);
    av.scale.set((2 - lang) * p.gr, lang * p.gr, (2 - lang) * p.gr);
    if (v2 > 0.6 || !p.boden) {
      const s = Math.sin(p.schritt) * Math.min(1, v2 / 6), luft = !p.boden;
      av.armL.rotation.set(luft ? -2.5 : s * 1.15, 0, -0.1);
      av.armR.rotation.set(luft ? -2.5 : -s * 1.15, 0, 0.1);
      av.legL.rotation.x = luft ? 0.7 : -s * 1.05;
      av.legR.rotation.x = luft ? -0.6 : s * 1.05;
    } else pose(av, t, { cheer: ende ? 1 : 0 });
    if (p.taumel <= 0 && p.taumel + dt > 0) av.setMood('happy');
    av.visible = p.schutz <= 0 || Math.floor(t * 12) % 2 === 0 || !laeuft;
    if (laeuft && p.boden && v2 > 7 && (p.staub = (p.staub ?? 0) + dt) > (kraft.turbo > 0 ? 0.045 : 0.13)) (p.staub = 0), on.staub?.({ ort: ort(p.x - p.vx * 0.05, p.y + 0.15, p.z - p.vz * 0.05), turbo: kraft.turbo > 0 });
    held.value.set(p.x, p.y, p.z);
  }

  function sammle(t, dt) {
    const weit = kraft.riese > 0 ? 3.4 : 1.25, zieh = kraft.magnet > 0 ? 9 : finale ? 3.2 : 2.1, mitte = p.y + 1.1 * p.gr;
    let nC = 0, nG = 0;
    if (finale && laeuft && (regnet += dt) > 0.05) {
      regnet = 0;
      // Goldregen rund um die Figur, vor allem in Laufrichtung
      const w = zufall(0, Math.PI * 2), r = zufall(1, 15), x = p.x + p.vx * 1.1 + Math.cos(w) * r, z = p.z + p.vz * 1.1 + Math.sin(w) * r;
      if (Math.hypot(x, z) < WIESE - 3 && dinge.length < MAX - 40) dinge.push({ x, z, y: 17, vx: 0, vz: 0, vy: -4, art: rng.chance(0.14) ? 'gem' : 'coin', alter: 0, dreh: w, frei: true, kurz: true });
    }
    for (let i = dinge.length - 1; i >= 0; i--) {
      const d = dinge[i];
      d.alter += dt;
      if (d.frei) {
        d.vy -= 20 * dt;
        d.x += d.vx * dt, d.y += d.vy * dt, d.z += d.vz * dt;
        const h = boden(d.x, d.z) + 0.75;
        if (d.y < h && d.vy < 0) {
          d.y = h;
          d.vy = Math.abs(d.vy) > 4 ? -d.vy * 0.42 : 0;
          d.vx *= 0.5, d.vz *= 0.5;
          if (!d.vy) d.frei = false;
        }
      }
      const dx = p.x - d.x, dy = mitte - d.y, dz = p.z - d.z, fl = Math.hypot(dx, dz);
      if (laeuft && (!d.frei || d.alter > 0.45)) {
        if (fl < zieh + weit * 0.5 && Math.abs(dy) < (kraft.magnet > 0 ? 7 : 2 * p.gr)) {
          const k = 1 - Math.exp(-dt * (kraft.magnet > 0 ? 9 : 7));
          (d.x += dx * k), (d.y += dy * k), (d.z += dz * k);
        }
        if (fl < weit && Math.abs(dy) < 1.5 * p.gr) {
          serie++;
          gibPunkte(d.art, d.x, d.y, d.z);
          dinge.splice(i, 1);
          continue;
        }
      }
      if (d.kurz && d.alter > 9) { dinge.splice(i, 1); continue; }
      const edel = d.art === 'gem', m = edel ? edelMesh : muenzMesh;
      o3.position.set(d.x, d.y + (d.frei ? 0 : Math.sin(t * 2.6 + d.dreh) * 0.12), d.z);
      o3.rotation.set(0, t * (edel ? 1.6 : 2.8) + d.dreh, 0);
      o3.scale.setScalar(Math.min(1, d.alter * 4 + 0.2) * (d.kurz && d.alter > 7.5 && Math.floor(t * 8) % 2 ? 0.5 : 1) * (edel ? 1.15 : 1));
      o3.updateMatrix();
      m.setMatrixAt(edel ? nG++ : nC++, o3.matrix);
    }
    (muenzMesh.count = nC), (edelMesh.count = nG);
    muenzMesh.instanceMatrix.needsUpdate = edelMesh.instanceMatrix.needsUpdate = true;
    if (laeuft && !finale && dinge.length < 95) spur(16);
  }

  function monster(t, dt) {
    for (const s of schleime) {
      if (s.platt > 0) {
        s.platt -= dt;
        s.mesh.scale.set(1.7, Math.max(0.05, s.platt * 0.5), 1.7);
        if (s.platt <= 0) platziere(s);
        continue;
      }
      s.neu = Math.min(1, s.neu + dt * 2);
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), jagt = laeuft && d < 10 && p.schutz <= 0;
      if (jagt) s.blick = Math.atan2(dx, dz) + (kraft.riese > 0 ? Math.PI : 0);
      else if (rng.chance(dt * 0.4)) s.blick += zufall(-1.4, 1.4);
      s.takt += dt * (jagt ? 6.5 : 4);
      const hupf = Math.max(0, Math.sin(s.takt)), v = hupf > 0 ? (jagt ? 5.2 : 2.4) : 0;
      s.x += Math.sin(s.blick) * v * dt;
      s.z += Math.cos(s.blick) * v * dt;
      const r = Math.hypot(s.x, s.z);
      if (r > WIESE - 4 || r < 5) (s.blick = Math.atan2(-s.x, -s.z) + (r < 5 ? Math.PI : 0)), (s.x += Math.sin(s.blick) * dt * 4), (s.z += Math.cos(s.blick) * dt * 4);
      const y = boden(s.x, s.z), q = Math.sin(s.takt) < 0 ? Math.sin(s.takt) * 0.16 : hupf * 0.14;
      s.mesh.position.set(s.x, y + hupf * 0.75, s.z);
      s.mesh.rotation.y = s.blick;
      s.mesh.scale.set((1 - q) * s.neu, (1 + q) * s.neu, (1 - q) * s.neu);
      if (!laeuft || d > 1.05 + 0.45 * p.gr || p.y > y + 2.2) continue;
      // Von oben oder als Riese: platt. Von der Seite: autsch.
      if (kraft.riese > 0 || (p.vy < 0 && p.y > y + 0.45)) {
        s.platt = 0.5;
        if (!(kraft.riese > 0)) (p.vy = 10.5), (p.spruenge = 1), (p.boden = false);
        s.mesh.position.y = y;
        serie++;
        gibPunkte('schleim', s.x, y + 1, s.z);
        fontaene(s.x, y + 0.6, s.z, 4, 4);
      } else treffer(s.x, s.z);
    }
  }

  function derKoenig(t, dt) {
    const k = koenig, m = k.mesh, y = boden(k.x, k.z);
    if (k.leben <= 0) return;
    k.wut -= dt;
    if (!k.da) {
      k.vy -= 30 * dt;
      k.y += k.vy * dt;
      if (k.y <= y) (k.da = true), (k.y = y), (k.platt = 1), stage.beben(0.7), fontaene(k.x, y + 1, k.z, 14, 9), on.koenigDa?.({ ort: ort(k.x, y, k.z) });
    } else if (laeuft) {
      // Er hüpft immer wieder los, mal zur Figur, mal weg.
      const alt = Math.sin(k.takt);
      k.takt += dt * 3.1;
      const s = Math.sin(k.takt);
      if (alt <= 0 && s > 0) {
        const w = Math.atan2(p.x - k.x, p.z - k.z) + zufall(-0.9, 0.9);
        (k.dx = Math.sin(w) * 5), (k.dz = Math.cos(w) * 5), (k.blick = w);
      }
      if (s > 0) {
        k.x += k.dx * dt, k.z += k.dz * dt;
        const r = Math.hypot(k.x, k.z);
        if (r > WIESE - 6) (k.x *= (WIESE - 6) / r), (k.z *= (WIESE - 6) / r);
        if (r < 8) (k.x *= 8 / r), (k.z *= 8 / r);
      }
      if (alt > 0 && s <= 0) (k.platt = 0.7), stage.beben(0.14), on.stampf?.();
      k.y = y + Math.max(0, s) * 1.7;
    }
    k.platt = Math.max(0, (k.platt ?? 0) - dt * 3);
    const q = k.platt * 0.3, f = 3.1 * (k.wut > 0 ? 1 + Math.sin(k.wut * 40) * 0.05 : 1);
    m.position.set(k.x, k.y, k.z);
    m.rotation.y += ((((k.blick - m.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI)) * (1 - Math.exp(-dt * 6));
    m.scale.set(f * (1 + q), f * (1 - q), f * (1 + q));
    if (!laeuft || !k.da) return;
    const d = Math.hypot(p.x - k.x, p.z - k.z), oben = p.y - k.y;
    if (d > 1.9 + 0.4 * p.gr || oben > 3.4) return;
    // Jeder Sprung auf oder gegen ihn zählt. Nur wer hineinläuft, prallt ab.
    if (oben > 0.9 || (!p.boden && p.y > y + 0.9) || kraft.riese > 0) {
      if (k.wut > 0) return;
      k.wut = 0.6;
      k.leben--;
      k.platt = 1.4;
      serie += 2;
      const w = Math.atan2(p.x - k.x, p.z - k.z);
      (p.vy = 12.5), (p.vx = Math.sin(w) * 5), (p.vz = Math.cos(w) * 5), (p.spruenge = 1), (p.boden = false), (p.schutz = 0);
      stage.halt(0.09);
      stage.beben(0.45);
      gibPunkte('koenig', k.x, k.y + 3.2, k.z);
      fontaene(k.x, k.y + 2.6, k.z, 9, 7);
      on.koenigTreffer?.({ leben: k.leben, ort: ort(k.x, k.y + 2.2, k.z) });
      if (k.leben <= 0) {
        stage.scene.remove(m);
        gibPunkte('sieg', k.x, k.y + 3, k.z);
        fontaene(k.x, k.y + 1.6, k.z, 80, 13, 3);
        stage.halt(0.2);
        stage.beben(1);
        on.koenigBesiegt?.({ ort: ort(k.x, k.y + 2, k.z) });
      }
    } else if (d < 1.9) treffer(k.x, k.z);
  }

  function dieTruhe(t, dt) {
    if (!truhe.visible) return;
    const { x, y, z } = truhe.position;
    strahl.material.opacity = truhe.offen ? Math.max(0, 0.32 - truhe.offen * 0.4) : 0.24 + Math.sin(t * 3) * 0.08;
    const w = Math.atan2(x - p.x, z - p.z), d = Math.hypot(x - p.x, z - p.z);
    pfeil.visible = laeuft && !truhe.offen && d > 6;
    pfeil.position.set(p.x + Math.sin(w) * 1.9 * p.gr, p.y + 0.35 + Math.sin(t * 5) * 0.08, p.z + Math.cos(w) * 1.9 * p.gr);
    pfeil.rotation.y = w;
    if (truhe.offen) {
      truhe.offen += dt;
      truhe.deckel.rotation.x = -Math.min(1.9, truhe.offen * 9);
      if (truhe.offen > 1.3) setzeTruhe();
      return;
    }
    truhe.scale.setScalar(1.15 + Math.sin(t * 5) * 0.03);
    if (laeuft && d < 1.5 + 0.5 * p.gr && p.y < y + 2.4) {
      truhe.offen = 0.01;
      const k = REIHENFOLGE[truheNr++ % 4];
      kraft[k] = KRAFT[k].dauer;
      serie += 3;
      gibPunkte('truhe', x, y + 1.4, z);
      fontaene(x, y + 1, z, 14, 6, 4);
      on.truhe?.({ kraft: k, ort: ort(x, y + 1, z) });
    }
  }

  function blickfuehrung(t, dt) {
    const v2 = Math.hypot(p.vx, p.vz), schmal = stage.cam.aspect < 0.9;
    // Die Kamera schwenkt langsam hinter die Figur. Wer auf die Kamera zuläuft, dreht sie nicht.
    if (laeuft && v2 > 1) {
      const d = ((p.blick - kamera + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      kamera += Math.sin(d) * dt * 1.5 * Math.min(1, v2 / 8);
    }
    if (ende) {
      // Zum Schluss dreht sich die Kamera nach innen und zeigt die Figur von vorne
      const aussen = Math.hypot(p.x, p.z) > 12 ? Math.atan2(p.x, p.z) + Math.sin(t * 0.4) * 0.5 : kamera + 0.3;
      kamera += Math.sin(aussen - kamera) * dt * 1.6;
      p.blick = kamera + Math.PI;
    }
    let weit = (schmal ? 11.5 : 8.8) * (1 + (p.gr - 1) * 0.42) * (ende ? 0.8 : 1), hoch = (schmal ? 5.6 : 4.3) * (1 + (p.gr - 1) * 0.4);
    // Steht ein Baum zwischen Kamera und Figur, rückt die Kamera davor.
    const sx = Math.sin(kamera), sz = Math.cos(kamera);
    let frei = 1;
    for (const [hx, hz, hr] of hindernis) {
      const l = (p.x - hx) * sx + (p.z - hz) * sz, q = Math.abs((p.x - hx) * sz - (p.z - hz) * sx);
      if (l > 1.2 && l < weit + 1.2 && q < (hr > 3 ? 3 : hr + 1.5)) frei = Math.min(frei, Math.max(0.42, (l - (hr > 3 ? 3 : 1.7)) / weit));
    }
    nah += (1 - frei - nah) * (1 - Math.exp(-dt * 7));
    weit *= 1 - nah;
    hoch += nah * 1.2;
    let cx = p.x - Math.sin(kamera) * weit, cz = p.z - Math.cos(kamera) * weit;
    let cy = Math.max(p.y * 0.75 + boden(p.x, p.z) * 0.25 + hoch, boden(cx, cz) + 1.4);
    // Anflug über die ganze Stadt
    flug = laeuft || ende ? 1 : flieg ? Math.min(1, flug + dt / 3.4) : 0;
    const k = glatt(flug, 0, 1);
    if (k < 1) (cx = mix(Math.sin(t * 0.12) * 58, cx, k)), (cy = mix(34, cy, k)), (cz = mix(Math.cos(t * 0.12) * 58, cz, k));
    const c = stage.cam, zieht = dt && k === 1 ? 1 - Math.exp(-dt * 9) : 1;
    c.position.set(mix(c.position.x, cx, zieht), mix(c.position.y, cy, zieht), mix(c.position.z, cz, zieht));
    c.lookAt(p.x + Math.sin(kamera) * 2.4 * k, p.y * k + 1.5 * p.gr, p.z + Math.cos(kamera) * 2.4 * k);
    const fov = 50 + (kraft.turbo > 0 ? 13 : 0) + (finale ? 3 : 0);
    if (Math.abs(fov - c.fov) > 0.05) (c.fov += (fov - c.fov) * (dt ? 1 - Math.exp(-dt * 4) : 1)), c.updateProjectionMatrix();
    v.set(p.x + Math.sin(kamera) * 5 * k, p.y, p.z + Math.cos(kamera) * 5 * k);
    stage.sun.position.set(v.x + 11, v.y + 24, v.z + 13);
    stage.sun.target.position.copy(v);
  }

  function schluss() {
    laeuft = false;
    ende = true;
    lenk.x = lenk.z = 0;
    for (const k in kraft) kraft[k] = 0;
    if (koenig) stage.scene.remove(koenig.mesh);
    dinge.splice(0);
    truhe.visible = strahl.visible = pfeil.visible = false;
    av.setMood('happy');
    on.ende?.({ punkte, muenzen: muenzenFuer(punkte), koenig: koenig?.leben === 0 });
  }

  return {
    anflug: () => (flieg = true),
    go: () => (laeuft = true),
    // x nach rechts, z nach vorne, jeweils -1 bis 1
    lenke: (x, z) => ((lenk.x = -x), (lenk.z = z)),
    springe: () => {
      if (!laeuft || p.taumel > 0 || p.spruenge > 1) return false;
      p.vy = p.spruenge ? 9.6 : 10.4;
      p.spruenge++;
      p.boden = false;
      return p.spruenge;
    },
    // Für Karte und Prüfung
    lage: () => ({ x: p.x, y: p.y, z: p.z, kamera, zeit, finale, punkte, serie, laeuft, kraft, dinge, schleime, truhe: truhe.visible && !truhe.offen ? truhe.position : null, koenig: koenig?.leben > 0 ? koenig : null, pilze }),
  };
}

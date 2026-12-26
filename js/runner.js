// Münzen-Lauf: das Bonusspiel. Drei Spuren, Münzen sammeln, Hindernissen ausweichen oder drüberspringen.
import * as T from '../vendor/three.js';
import { stage, THEMES, DECO, box, group, makeAvatar, makeCoin, platform, pose } from './stage.js';
import { makeRng } from './rng.js';
import * as fx from './effekte.js';

const SPUR = 1.9;
const WEIT = -58; // hier tauchen neue Reihen auf
const ABSTAND = 8;

export function startRunner(el, look, themeId, { seconds = 45, seed = Date.now(), onCoin, onHit, onLand, onTime, onEnd }) {
  const rng = makeRng(seed);
  let av, theme, lane = 0, x = 0, y = 0, vy = 0, left = seconds, speed = 11, stumble = 0, safe = 0, running = false, nextRow = -26, frei = 0, serie = 0, stauch = 0, spur = 0, funkel = 0;
  const boden = [], inseln = [], dinge = [];

  stage.mount(el, (scene) => {
    theme = THEMES[themeId];
    scene.background = new T.Color(theme.sky);
    scene.fog = new T.Fog(theme.fog, 22, 56);
    const see = new T.Mesh(new T.PlaneGeometry(260, 200), new T.MeshLambertMaterial({ color: theme.floor, emissive: theme.floor, emissiveIntensity: themeId === 'vulkan' ? 0.5 : 0 }));
    see.rotation.x = -Math.PI / 2;
    see.position.set(0, -4.5, -40);
    scene.add(see);
    for (let i = 0; i < 12; i++) {
      const p = group(...[-1, 0, 1].map((s) => {
        const t = platform(theme);
        t.position.x = s * SPUR;
        t.scale.set(0.88, 1, 2.75);
        return t;
      }));
      p.position.z = 6 - i * 6;
      scene.add(p);
      boden.push(p);
    }
    for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1;
      const insel = group(box(3, 0.4, 3, theme.top, 0, -0.2, 0, 0.12), box(2.6, 1, 2.6, theme.side, 0, -0.8, 0, 0.16), DECO[theme.deco[i % theme.deco.length]]());
      insel.position.set(s * (6.4 + (i % 3)), -1.2, 4 - i * 4.6);
      scene.add(insel);
      inseln.push(insel);
    }
    av = makeAvatar({ ...look, pet: 'none' });
    av.rotation.y = Math.PI;
    scene.add(av);
    stage.tick = tick;
    tick(0, 0);
  });

  function row(z) {
    const add = (mesh, spur, art, hoch = 0) => {
      mesh.position.set(spur * SPUR, hoch, z);
      stage.scene.add(mesh);
      dinge.push({ mesh, spur, art, hoch });
      return mesh;
    };
    // Mindestens eine Spur bleibt immer frei, und zwar nahe an der letzten freien.
    frei = Math.max(-1, Math.min(1, frei + rng.int(-1, 1)));
    for (const s of [-1, 0, 1]) {
      if (s === frei) continue;
      const w = rng.next();
      if (w < 0.36) add(group(box(1.5, 2.3, 0.8, theme.side, 0, 1.15, 0, 0.1), box(1.56, 0.3, 0.86, theme.accent, 0, 1.7, 0, 0.05)), s, 'hoch');
      else if (w < 0.72) {
        add(group(box(1.5, 0.7, 0.7, '#ff4d4d', 0, 0.35, 0, 0.1), box(0.4, 0.72, 0.72, '#ffffff', 0, 0.35, 0, 0.04)), s, 'tief');
        if (rng.chance(0.5)) add(makeCoin(), s, 'coin', 2.1);
      }
    }
    for (let k = 0; k < 3; k++) {
      const c = add(makeCoin(), frei, 'coin', 0.9);
      c.position.z = z - (k - 1) * 1.7;
    }
  }

  function tick(t, dt) {
    const v = !running ? 0 : stumble > 0 ? speed * 0.4 : speed;
    if (running) {
      left -= dt;
      speed = 11 + (1 - left / seconds) * 7;
      onTime?.(Math.max(0, left / seconds));
      if (left <= 0) {
        running = false;
        av.setMood('happy');
        for (const o of dinge.splice(0)) stage.scene.remove(o.mesh); // freie Bühne zum Jubeln
        onEnd?.();
      }
    }
    stumble -= dt;
    safe -= dt;
    x += (lane * SPUR - x) * (1 - Math.exp(-dt * 13));
    vy -= 24 * dt;
    y = Math.max(0, y + vy * dt);
    if (y === 0 && vy < -4) {
      stauch = 1;
      fx.spritz(...stage.ort(x, 0.1, 0.3), { n: 8, art: 'licht', farben: ['#ffffff'], kraft: 240, r: 16, zug: 0, dauer: 0.4, breite: 2.8 });
      onLand?.();
    }
    // In der Luft lang, bei der Landung kurz und breit
    stauch = Math.max(0, stauch - dt * 5);
    const hoehe = 1 + Math.min(0.16, Math.abs(vy) * 0.018) * (y > 0.05 ? 1 : 0) - stauch * 0.24;
    av.scale.set(2 - hoehe, hoehe, 2 - hoehe);
    if (y === 0) vy = Math.max(vy, 0);
    av.position.set(x, 0.1 + y, 0);
    if (v) {
      const s = Math.sin(t * speed * 0.95), luft = y > 0.05;
      av.armL.rotation.set(luft ? -2.4 : s * 1.1, 0, -0.08);
      av.armR.rotation.set(luft ? -2.4 : -s * 1.1, 0, 0.08);
      av.legL.rotation.x = luft ? 0.6 : -s;
      av.legR.rotation.x = luft ? -0.5 : s;
    } else {
      pose(av, t, { cheer: left <= 0 ? 1 : 0 });
      if (left <= 0) av.rotation.y += (0.3 - av.rotation.y) * (1 - Math.exp(-dt * 5));
    }
    if (running) {
      // Bei langer Serie zieht die Figur einen bunten Schweif, und die Münzen funkeln schon von Weitem.
      if (serie >= 10 && (spur += dt) > 0.05) {
        spur = 0;
        const [sx, sy] = stage.ort(x + (Math.random() - 0.5) * 0.9, 0.3 + y + Math.random() * 1.2, 0.5);
        fx.spritz(sx, sy, { n: 1, art: serie >= 20 ? 'stern' : 'licht', farben: serie >= 20 ? fx.BUNT : fx.GOLD, kraft: 170, r: 15, zug: 0, dauer: 0.55, winkel: Math.PI / 2, breite: 1.2 });
      }
      if ((funkel += dt) > 0.14) {
        funkel = 0;
        const m = dinge.filter((o) => o.art === 'coin' && o.mesh.position.z > -26 && o.mesh.position.z < -3);
        const c = m[Math.floor(Math.random() * m.length)]?.mesh.position;
        if (c) fx.glitzer(...stage.ort(c.x + 0.2, c.y + 0.25, c.z), { r: 60 / (4 - c.z * 0.5) + 6 });
      }
    }
    av.visible = safe <= 0 || Math.floor(t * 12) % 2 === 0 || !running;

    const d = v * dt;
    for (const b of boden) if ((b.position.z += d) > 12) b.position.z -= 72;
    for (const b of inseln) if ((b.position.z += d) > 9) b.position.z -= 64.4;
    nextRow += d;
    while (nextRow > WEIT && left > 0) row(nextRow -= ABSTAND);
    for (let i = dinge.length - 1; i >= 0; i--) {
      const o = dinge[i], m = o.mesh;
      m.position.z += d;
      if (o.art === 'coin') m.rotation.y = t * 3;
      const nah = Math.abs(m.position.z) < 0.7 && Math.abs(m.position.x - x) < 1;
      let weg = m.position.z > 8;
      if (running && nah) {
        if (o.art === 'coin') {
          if (Math.abs(o.hoch - (y + 1.1)) < 1.15) weg = true, onCoin?.({ ort: stage.ort(m.position.x, m.position.y, m.position.z), serie: ++serie });
        } else if (safe <= 0 && y < (o.art === 'tief' ? 0.55 : 2.1)) {
          stumble = 0.6;
          safe = 1.6;
          av.setMood('oops');
          stage.beben(0.28);
          onHit?.({ ort: stage.ort(x, y + 2, 0.4), serie });
          serie = 0;
        }
      }
      if (weg) stage.scene.remove(m), dinge.splice(i, 1);
    }
    if (stumble <= 0 && stumble + dt > 0) av.setMood('happy');
    // Je schneller, desto weiter der Blick
    const weit = 38 + (running ? (speed - 11) * 1.3 : 0);
    if (Math.abs(weit - stage.cam.fov) > 0.05) (stage.cam.fov += (weit - stage.cam.fov) * (1 - Math.exp(-dt * 4))), stage.cam.updateProjectionMatrix();
    const breit = Math.min(1.4, Math.max(0.75, stage.cam.aspect));
    stage.cam.position.set(x * 0.45, 4.3, 5.2 + 4.2 / breit);
    stage.cam.lookAt(x * 0.35, 1.2, -5);
    stage.sunAt(new T.Vector3(0, 0, -3));
  }

  return {
    go: () => (running = true),
    move: (dir) => { if (running) lane = Math.max(-1, Math.min(1, lane + dir)); },
    jump: () => {
      if (!running || y > 0.05) return false;
      vy = 9;
      return true;
    },
    // Für die Prüfung im Browser: was kommt als Nächstes?
    peek: () => ({ lane, left, running, dinge: dinge.map((o) => ({ spur: o.spur, art: o.art, z: o.mesh.position.z })) }),
  };
}

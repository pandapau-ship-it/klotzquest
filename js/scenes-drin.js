// Levels, die ganz in der 3D-Welt spielen: Die Antworten stehen auf Toren oder Bausteinen.
// frage(n, weg) stellt n Antworten auf, `weg` sind schon probierte falsche. hop(i, zaehlt) spielt die richtige Antwort,
// oops(i) eine falsche. `wahl.platz` (js/ui/wahl.js) legt die antippbaren Schilder über die 3D-Dinge.
import { stage, THEMES, DECO, box, cyl, group, makeCoin, platform, pose } from './stage.js';
import * as T from '../vendor/three.js';
import { ease, huepf, V, rahmen, kulisse, held, konfetti, wackel, schreck } from './scene-kit.js';

const TOR = ['#3b82ff', '#ff8a2b', '#8d6bff'];
const GRAU = '#6b7180';
const plaetze = (n, abstand) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * abstand);
const bis = (dauer, fn) => stage.tween(dauer, fn);

/* ---------- Tore-Lauf ---------- */
const NAH = 5.2; // so weit steht die Figur vor den Toren
const STRECKE = 17; // so weit geht es nach dem Tor bis zur nächsten Reihe

function tor(farbe, x) {
  const fluegel = (s) => {
    const f = group(box(0.95, 2.1, 0.16, farbe, -s * 0.475, 1.05, 0, 0.05), box(0.6, 0.3, 0.18, '#ffffff', -s * 0.475, 1.3, 0, 0.04));
    f.position.x = s * 0.97;
    return f;
  };
  const l = fluegel(-1), r = fluegel(1);
  const g = group(box(0.26, 2.5, 0.36, '#ffffff', -1.06, 1.25), box(0.26, 2.5, 0.36, '#ffffff', 1.06, 1.25), box(2.5, 1.1, 0.42, farbe, 0, 2.9, 0, 0.12), l, r);
  g.position.x = x;
  return Object.assign(g, { l, r });
}

export function tore(el, look, themeId, steps, wahl) {
  let av, theme, reihe = null, x = 0, y = 0, z = 0, lauf = 0, cheer = 0, takt = 0;
  const boden = [], inseln = [], dinge = [];

  stage.mount(el, (scene) => {
    theme = THEMES[themeId];
    scene.background = new T.Color(theme.sky);
    scene.fog = new T.Fog(theme.fog, 26, 62);
    const see = new T.Mesh(new T.PlaneGeometry(260, 200), new T.MeshLambertMaterial({ color: theme.floor, emissive: theme.floor, emissiveIntensity: themeId === 'vulkan' ? 0.5 : 0 }));
    see.rotation.x = -Math.PI / 2;
    see.position.set(0, -4.5, -40);
    scene.add(see);
    for (let i = 0; i < 13; i++) {
      const p = group(box(8.4, 0.5, 5.9, i % 2 ? theme.top : theme.side, 0, -0.25, 0, 0.08), box(0.4, 0.5, 5.9, '#ffffff', 4.2, 0, 0, 0.06), box(0.4, 0.5, 5.9, '#ffffff', -4.2, 0, 0, 0.06));
      p.position.z = 6 - i * 6;
      scene.add(p);
      boden.push(p);
    }
    for (let i = 0; i < 14; i++) {
      const insel = group(box(3, 0.4, 3, theme.top, 0, -0.2, 0, 0.12), box(2.6, 1, 2.6, theme.side, 0, -0.8, 0, 0.16), DECO[theme.deco[i % theme.deco.length]]());
      insel.position.set((i % 2 ? 1 : -1) * (7.4 + (i % 3)), -1, 4 - i * 4.6);
      scene.add(insel);
      inseln.push(insel);
    }
    av = held(scene, look, 0, 0.02, 0, Math.PI);
    stage.tick = (t, dt) => {
      takt += dt * 11;
      if (lauf) {
        const s = Math.sin(takt), luft = y > 0.1;
        av.armL.rotation.set(luft ? -2.4 : s * 1.1, 0, -0.08);
        av.armR.rotation.set(luft ? -2.4 : -s * 1.1, 0, 0.08);
        av.legL.rotation.x = luft ? 0.6 : -s;
        av.legR.rotation.x = luft ? -0.5 : s;
      } else pose(av, t, { cheer });
      av.position.set(x, 0.02 + y, z);
      for (const d of dinge) if (d.muenze) d.rotation.y = t * 3;
      rahmen(V(x * 0.12, 1.5, -2.6), 9, 6, V(0, 0.36, 1));
      stage.sunAt(V(0, 0, -4));
      reihe?.tore.forEach((g, i) => wahl?.platz(i, V(g.position.x, 0, reihe.position.z), 2.5, 3.5, reihe.position.z > -14));
    };
  });

  // Die Welt kommt der Figur entgegen.
  function weiter(d) {
    for (const b of boden) if ((b.position.z += d) > 12) b.position.z -= 78;
    for (const b of inseln) if ((b.position.z += d) > 9) b.position.z -= 64.4;
    if (reihe) reihe.position.z += d;
    for (let i = dinge.length - 1; i >= 0; i--) {
      const o = dinge[i];
      o.position.z += d;
      if (o.muenze && o.position.z > -0.3) stage.scene?.remove(o), dinge.splice(i, 1);
      else if (o.position.z > 9) stage.scene?.remove(o), dinge.splice(i, 1);
    }
  }
  async function renne(weg, dauer, neben) {
    let alt = 0;
    lauf = 1;
    await bis(dauer, (k) => {
      weiter((k - alt) * weg);
      alt = k;
      neben?.(k);
    });
    lauf = 0;
  }
  function reiheAuf(n, bei) {
    if (reihe) stage.scene?.remove(reihe);
    const alle = plaetze(n, 2.75).map((px, i) => tor(TOR[i % 3], px));
    reihe = Object.assign(group(...alle), { tore: alle, n });
    reihe.position.z = bei;
    stage.scene?.add(reihe);
  }

  let kommt = false; // die nächste Reihe steht schon vorne
  return {
    frage(n, weg) {
      if (!kommt || reihe?.n !== n) reiheAuf(n, -NAH);
      kommt = false;
      x = z = y = 0;
      reihe.tore.forEach((g, i) => weg.has(i) && zu(g));
    },
    async hop(i) {
      const g = reihe.tore[i], von = x, ziel = g.position.x, n = reihe.n;
      av.setMood('happy');
      bis(0.35, (k) => (x = von + (ziel - von) * ease(k)));
      await renne(NAH - 1.1, 0.55, (k) => {
        const auf = Math.max(0, k * 2 - 1) * 1.9;
        g.l.rotation.y = -auf;
        g.r.rotation.y = auf;
      });
      konfetti(V(ziel, 2.4, -1.4), 26);
      // Hinter dem Tor: Münzen, ein Baumstamm zum Drüberspringen und schon die nächsten Tore.
      const alt = reihe, holz = cyl(0.36, 0.36, 7.4, '#8a5a34', 0, 0.36, -STRECKE * 0.55, 14);
      holz.rotation.z = Math.PI / 2;
      for (let k = 0; k < 5; k++) {
        const m = Object.assign(makeCoin(), { muenze: true });
        m.position.set(ziel * (1 - k / 4), k === 2 ? 2.2 : 1, -3.4 - k * 2.9);
        dinge.push(m);
      }
      dinge.push(holz);
      stage.scene?.add(...dinge);
      dinge.push(alt);
      reihe = null;
      wahl?.leer();
      reiheAuf(n, -STRECKE - NAH);
      await renne(STRECKE, 1.75, (k) => {
        x = ziel * (1 - ease(Math.max(0, (k - 0.15) / 0.85)));
        const s = (k - 0.42) / 0.3;
        y = s > 0 && s < 1 ? huepf(s) * 1.7 : 0;
      });
      y = 0;
      kommt = true;
      av.setMood('calm');
    },
    async oops(i) {
      const g = reihe.tore[i], von = x, ziel = g.position.x;
      lauf = 1;
      await bis(0.6, (k) => {
        x = von + (ziel - von) * ease(Math.min(1, k * 1.6));
        z = -k * k * (NAH - 0.6);
      });
      lauf = 0;
      av.setMood('oops');
      // Das Tor ist aus Gummi: Es beult sich ein und schleudert die Figur zurück.
      bis(0.7, (k) => (g.l.position.z = g.r.position.z = -Math.sin(k * Math.PI * 4) * (1 - k) * 0.7));
      await bis(0.75, (k) => {
        z = -(NAH - 0.6) * (1 - ease(k));
        y = huepf(k) * 2.2;
        av.rotation.x = -ease(k) * Math.PI * 2;
      });
      av.rotation.x = y = z = 0;
      zu(g);
      await wackel(av, 0.2);
      av.setMood('calm');
      const da = x;
      await bis(0.25, (k) => (x = da * (1 - k)));
    },
    async finish(gut) {
      wahl?.leer();
      if (reihe) stage.scene?.remove(reihe), (reihe = null);
      const bogen = group(box(0.4, 4, 0.4, '#ffffff', -4, 2), box(0.4, 4, 0.4, '#ffffff', 4, 2));
      for (let i = 0; i < 24; i++) bogen.add(box(0.7, 0.5, 0.2, (i + Math.floor(i / 12)) % 2 ? '#20222b' : '#ffffff', -3.85 + (i % 12) * 0.7, 3.7 + Math.floor(i / 12) * 0.5, 0, 0.02));
      bogen.position.z = -9;
      dinge.push(bogen);
      stage.scene?.add(bogen);
      await renne(6.5, 0.9);
      av.setMood('happy');
      konfetti(V(0, 4, -1), 50);
      await bis(0.5, (k) => {
        av.rotation.y = Math.PI - (Math.PI - 0.25) * ease(k);
        cheer = gut ? k : k * 0.4;
      });
    },
  };

  function zu(g) {
    if (g.zu) return;
    g.zu = true;
    const kreuz = group(box(1.7, 0.24, 0.12, '#ff4d4d', 0, 1.15, 0.2, 0.04), box(1.7, 0.24, 0.12, '#ff4d4d', 0, 1.15, 0.2, 0.04));
    kreuz.children[0].rotation.z = 0.7;
    kreuz.children[1].rotation.z = -0.7;
    g.add(kreuz);
    for (const f of [g.l, g.r]) f.children[0].material = box(1, 1, 1, GRAU).material;
    g.children[2].material = box(1, 1, 1, GRAU).material;
  }
}

/* ---------- Haus und Burg: Der richtige Baustein fliegt an seinen Platz ---------- */
const fenster = (x, y, z, dreh = 0) => {
  const g = group(box(0.9, 0.9, 0.1, '#ffffff', 0, 0, 0, 0.04), Object.assign(box(0.7, 0.7, 0.12, '#8fe3ff', 0, 0, 0.01, 0.03), { licht: true }), box(0.08, 0.7, 0.14, '#ffffff', 0, 0, 0.01, 0.01), box(0.7, 0.08, 0.14, '#ffffff', 0, 0, 0.01, 0.01));
  g.position.set(x, y, z);
  g.rotation.y = dreh;
  return g;
};
const dachstufen = (von, n, farbe, y) => group(...Array.from({ length: n }, (_, i) => box(von - i * 0.8, 0.42, 4 - i * 0.62, farbe, 0, y + i * 0.4, 0, 0.06)));
const HAUS = (theme) => [
  () => group(box(5, 0.3, 4, '#8b93a5', 0, 0.15, 0, 0.06), box(1.4, 0.16, 0.8, '#b9c0cf', 0, 0.08, 2.3, 0.04)),
  () => group(box(0.3, 1.9, 3.4, '#ffe3b0', -2.1, 1.25), box(0.3, 1.9, 3.4, '#ffe3b0', 2.1, 1.25), box(4.4, 1.9, 0.3, '#ffe3b0', 0, 1.25, -1.6)),
  () => group(box(1.7, 1.9, 0.3, '#ffd08a', -1.35, 1.25, 1.6), box(1.7, 1.9, 0.3, '#ffd08a', 1.35, 1.25, 1.6), box(1.2, 0.4, 0.3, '#ffd08a', 0, 2, 1.6)),
  () => group(box(0.96, 1.5, 0.16, '#b5532a', 0, 1.05, 1.66, 0.04), box(0.12, 0.12, 0.12, '#ffc533', 0.3, 1.05, 1.78, 0.04), fenster(-1.35, 1.35, 1.78), fenster(1.35, 1.35, 1.78)),
  () => group(box(4.7, 0.24, 3.7, '#ffffff', 0, 2.3, 0, 0.05), box(3.7, 1.1, 2.8, '#ffe3b0', 0, 2.95, 0), fenster(0, 2.95, 1.42)),
  () => dachstufen(4.6, 5, theme.accent === '#ffc533' ? '#ff4d4d' : theme.accent, 3.6),
  () => group(box(0.6, 1.6, 0.6, '#b5532a', 1.35, 4.5, -0.5), box(0.74, 0.2, 0.74, '#ffffff', 1.35, 5.3, -0.5, 0.04)),
  () => {
    const zaun = Array.from({ length: 5 }, (_, i) => box(0.16, 0.7, 0.12, '#ffffff', -3.4 + i * 0.36, 0.35, 2.5, 0.03));
    const baum = DECO.tree();
    baum.position.set(3.5, 0, 0.6);
    baum.scale.setScalar(0.95);
    return group(baum, ...zaun, box(1.7, 0.12, 0.08, '#ffffff', -2.7, 0.45, 2.5, 0.02), box(0.36, 0.36, 0.36, '#ff6fb5', 2, 0.25, 2.4, 0.12), box(0.36, 0.36, 0.36, '#ffd84a', 2.5, 0.25, 2.5, 0.12));
  },
];
const zinnen = (x, y, z, b) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].filter((k) => i || k).map((k) => box(b * 0.24, 0.32, b * 0.24, '#c6ccda', x + i * b * 0.38, y, z + k * b * 0.38, 0.03)));
const rundturm = (x, z) => group(cyl(0.72, 0.8, 3.2, '#aeb7c9', x, 1.6, z, 18), cyl(0.84, 0.84, 0.3, '#c6ccda', x, 3.25, z, 18), box(0.2, 0.55, 0.1, '#20222b', x, 2.2, z + 0.76, 0.03));
const BURG = (theme) => [
  () => box(6.2, 0.3, 4.2, '#7c8699', 0, 0.15, 0, 0.06),
  () => rundturm(-2.4, 1.2),
  () => rundturm(2.4, 1.2),
  () => group(box(1.4, 2, 0.6, '#c6ccda', -1.2, 1.1, 1.2), box(1.4, 2, 0.6, '#c6ccda', 1.2, 1.1, 1.2), box(1.2, 0.6, 0.6, '#c6ccda', 0, 1.9, 1.2), ...[-1.6, -0.8, 0, 0.8, 1.6].map((x) => box(0.42, 0.36, 0.6, '#c6ccda', x, 2.3, 1.2, 0.03))),
  () => group(box(1.1, 1.5, 0.2, '#8a5a34', 0, 0.95, 1.42, 0.05), box(1.14, 0.12, 0.22, '#4a5063', 0, 0.6, 1.44, 0.02), box(1.14, 0.12, 0.22, '#4a5063', 0, 1.3, 1.44, 0.02)),
  () => group(box(2.6, 4, 2.2, '#aeb7c9', 0, 2.1, -1), fenster(-0.55, 3.2, 0.14), fenster(0.55, 3.2, 0.14), ...zinnen(0, 4.24, -1, 2.6)),
  () => group(cyl(0.02, 1.05, 1.5, '#ff4d4d', -2.4, 4.15, 1.2, 18), cyl(0.02, 1.05, 1.5, '#ff4d4d', 2.4, 4.15, 1.2, 18)),
  () => group(box(0.12, 2, 0.12, '#ffffff', 0, 5.1, -1), box(1.2, 0.7, 0.06, theme.accent, 0.62, 5.7, -1, 0.02), ...[-2.4, 2.4].map((x) => box(0.2, 0.2, 0.2, '#ffc533', x, 4.95, 1.2, 0.06, 0.5))),
];

const baustelle = (plan) => (el, look, themeId, steps, wahl) => {
  const teile = plan(THEMES[themeId]);
  let av, bau, steine = [], n = 0, cheer = 0, air = 0, zoom = 0;
  const FARBEN = ['#3b82ff', '#ff8a2b', '#8d6bff'];
  stage.mount(el, (scene) => {
    const theme = kulisse(scene, themeId);
    const grund = platform(theme, true);
    grund.scale.set(2.3, 1, 2.3);
    grund.position.z = 0.4;
    scene.add(grund);
    bau = group();
    bau.position.set(0.4, 0.05, -2);
    scene.add(bau);
    av = held(scene, look, -3.7, 0.08, 0.6, 0.5);
    stage.tick = (t) => {
      pose(av, t, { cheer, air });
      // Solange gefragt wird, ist der Blick auf die Bausteine vorne gerichtet, am Ende auf das Bauwerk.
      rahmen(V(0, 2.3 + zoom * 0.2, 3.2 - zoom * 3.6), 9.2, 7.4, V(0, 0.36, 1));
      stage.sunAt(V(0, 0, 0));
      steine.forEach((s, i) => s.visible && wahl?.platz(i, V(s.position.x, s.position.y, s.position.z + 0.6), 2.5, 1.5, true));
    };
  });

  function broesel(s) {
    const ort = s.position.clone(), stuecke = Array.from({ length: 12 }, (_, i) => {
      const m = box(0.45, 0.45, 0.45, i % 3 ? s.farbe : '#ffffff', ort.x + ((i % 4) - 1.5) * 0.55, ort.y + 0.3 + Math.floor(i / 4) * 0.4, ort.z, 0.06);
      m.v = V((Math.random() - 0.5) * 4, 2 + Math.random() * 3, 1 + Math.random() * 2);
      stage.scene?.add(m);
      return m;
    });
    let alt = 0;
    return bis(0.8, (k) => {
      const dt = (k - alt) * 0.8;
      alt = k;
      for (const m of stuecke) m.v.y -= 12 * dt, m.position.addScaledVector(m.v, dt), (m.rotation.x += dt * 6), m.scale.setScalar(Math.max(0.01, 1 - k * k));
    }).then(() => stage.scene?.remove(...stuecke));
  }

  return {
    frage(anzahl, weg) {
      stage.scene?.remove(...steine);
      steine = plaetze(anzahl, 2.95).map((x, i) => {
        const s = group(box(2.5, 1.5, 1.2, FARBEN[i % 3], 0, 0.75, 0, 0.12), ...[-0.75, 0, 0.75].map((k) => cyl(0.24, 0.24, 0.16, FARBEN[i % 3], k, 1.56, 0, 16)));
        s.position.set(x, 0.08, 3.6);
        s.visible = !weg.has(i);
        s.farbe = FARBEN[i % 3];
        stage.scene?.add(s);
        return s;
      });
      const neu = steine;
      bis(0.45, (k) => neu.forEach((s, i) => (s.position.y = 0.08 + 6 * (1 - ease(Math.min(1, k * (1.5 - i * 0.2)))))));
    },
    async hop(i, zaehlt = true) {
      const s = steine[i], von = s.position.clone(), fertig = () => (stage.scene?.remove(s), (s.visible = false), wahl?.leer());
      av.setMood('happy');
      const start = Math.round((n * teile.length) / steps), neu = zaehlt ? teile.slice(start, Math.round((++n * teile.length) / steps)).map((f) => f()) : [];
      const nach = zaehlt ? V(0.4, Math.min(4.4, 0.6 + start * 0.55), -1.4) : von;
      await bis(0.7, (k) => {
        s.position.lerpVectors(von, nach, ease(k)).y += huepf(k) * 3;
        s.rotation.y = k * Math.PI * 2;
        s.scale.setScalar(1 - k * 0.55);
        air = huepf(k) * 0.6;
        av.position.y = 0.08 + huepf(k) * 0.7;
      });
      fertig();
      const teil = group(...neu);
      bau.add(teil);
      konfetti(nach.clone().setZ(0.4), 18);
      const drumherum = steine.filter((o) => o !== s && o.visible);
      await bis(0.55, (k) => {
        teil.position.y = (1 - ease(k)) * 1.6;
        teil.scale.setScalar(0.7 + 0.3 * ease(k) + huepf(k) * 0.1);
        drumherum.forEach((o) => o.scale.setScalar(Math.max(0.01, 1 - k)));
      });
      teil.scale.setScalar(1);
      av.setMood('calm');
      await bis(0.25, () => {});
    },
    async oops(i) {
      const s = steine[i];
      await wackel(s, 0.12);
      s.visible = false;
      await Promise.all([broesel(s), schreck(av)]);
    },
    async finish(gut) {
      wahl?.leer();
      stage.scene?.remove(...steine);
      steine = [];
      cheer = gut ? 1 : 0.4;
      av.setMood('happy');
      // Drinnen geht das Licht an.
      const warm = box(1, 1, 1, '#ffd45e', 0, 0, 0, 0, 0.9).material;
      bau.traverse((m) => m.licht && (m.material = warm));
      konfetti(V(0, 5, 0), 60);
      const von = av.position.clone(), nach = V(-0.6, 0.08, 2.6);
      await bis(0.9, (k) => {
        av.position.lerpVectors(von, nach, ease(k)).y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.8;
        av.rotation.y = 0.5 - 0.35 * k;
        zoom = ease(k);
      });
    },
  };
};
export const haus = baustelle(HAUS);
export const burg = baustelle(BURG);

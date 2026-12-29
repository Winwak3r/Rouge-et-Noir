"use client";

import { useEffect, useRef } from "react";
import type { AnimKey } from "@/lib/animated-wallpapers";
import { soirDeMatch } from "./soir-de-match";
import { fete } from "./fete";
import { projecteurs } from "./projecteurs";
import { drawHat, skyStars } from "./noel";

// Fonds d'écran animés (boutique des Triskells) : un canevas fixe derrière tout le contenu, sans clic possible.
// Léger : nombre de particules selon la taille de l'écran, pause quand l'onglet est caché, image fixe si le joueur
// a demandé moins d'animations (réglage du téléphone ou de l'ordinateur).


type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; top?: number; dpr?: number; surf?: Surf[] };
type Scene = { step: (c: Ctx) => void; reset?: () => void };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Haut d'un élément du site (tuile, carte, accordéon) sur lequel la neige, la pluie et les confettis tombent. */
type Surf = { el: object; x: number; y: number; w: number; h: number };

/** L'élément dont la particule (qui descend de y0 à y1 en x) vient de toucher le haut, s'il y en a un.
 *  Les particules lointaines ne se posent pas : elles passent derrière les éléments et réapparaissent dessous. */
function hit(surf: Surf[] | undefined, px: number, y0: number, y1: number): Surf | null {
  if (!surf) return null;
  for (const s of surf) if (px >= s.x && px <= s.x + s.w && y0 < s.y && y1 >= s.y) return s;
  return null;
}

/** Disque flou (flocon, goutte) dessiné une fois, puis copié */
function softDot(color: string) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 32;
  const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, color.replace("A", "1"));
  gr.addColorStop(0.45, color.replace("A", "0.85"));
  gr.addColorStop(1, color.replace("A", "0"));
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return cv;
}

/**
 * Neige de Noël : flocons à plusieurs profondeurs (les proches sont plus gros, plus rapides, plus nets), qui
 * dérivent avec un vent changeant. Les flocons proches se posent sur le haut des tuiles et des cartes et y forment
 * une couche qui s'épaissit ; tous forment un tas en bas de l'écran, qui fond doucement quand il devient haut.
 */
function neige(): Scene {
  type Flake = { x: number; y: number; z: number; p: number; ps: number };
  let flakes: Flake[] = [];
  const N = 240;
  let pile = new Float32Array(N);
  let melting = false;
  let t = 0;
  const COL = 3;
  const caps = new WeakMap<object, Float32Array>();
  const dots = new Map<boolean, HTMLCanvasElement>();
  const stars = skyStars();
  // Bonnets de Père Noël : deux tuiles choisies une fois (elles gardent leur bonnet quand la page défile)
  let hats: { el: object; side: number }[] = [];
  const capOf = (s: Surf) => {
    const n = Math.max(2, Math.ceil(s.w / COL));
    let c = caps.get(s.el);
    if (!c || c.length !== n) {
      c = new Float32Array(n);
      caps.set(s.el, c);
    }
    return c;
  };
  return {
    reset: () => {
      flakes = [];
      pile = new Float32Array(N);
    },
    step: ({ x, w, h, dark, bottom, surf }) => {
      t++;
      let dot = dots.get(dark);
      if (!dot) dots.set(dark, (dot = softDot(dark ? "rgba(240,244,248,A)" : "rgba(160,178,198,A)")));
      const ground = h - bottom;
      const max = Math.min(70, h * 0.09);
      const want = Math.round((w * h) / 4200);
      const wind = Math.sin(t * 0.0021) * 0.35 + Math.sin(t * 0.0057 + 1.3) * 0.15;
      // Quelques points lumineux dans le ciel (derrière les flocons)
      stars(x, w, ground, dark, t);
      for (let k = 0; k < 3 && flakes.length < want; k++) flakes.push({ x: rnd(-40, w + 40), y: -8, z: Math.pow(Math.random(), 0.8), p: rnd(0, 6), ps: rnd(0.01, 0.03) });
      flakes = flakes.filter((f) => {
        const y0 = f.y;
        f.y += 0.3 + f.z * 0.95;
        f.p += f.ps;
        f.x += Math.sin(f.p) * (0.25 + f.z * 0.45) + wind * (0.4 + f.z * 0.8);
        const r = 0.7 + f.z * 2.8;
        // Sur un élément du site : les flocons proches s'y posent, les lointains passent derrière
        const hh = f.z > 0.4 ? hit(surf, f.x, y0, f.y) : null;
        if (hh) {
          {
            const c = capOf(hh);
            const i = Math.floor((f.x - hh.x) / COL);
            const capMax = 9 + 3 * Math.sin(i * 0.3);
            for (let k = -3; k <= 3; k++) {
              const j = i + k;
              if (j < 0 || j >= c.length) continue;
              const edge = Math.min(1, (Math.min(j, c.length - 1 - j) * COL) / 14); // moins de neige près des coins arrondis
              c[j] = Math.min(capMax * edge, c[j] + 1.5 * f.z * Math.exp(-(k * k) / 3));
            }
          }
          return false;
        }
        if (f.y >= ground - pile[Math.max(0, Math.min(N - 1, Math.round((f.x / w) * (N - 1))))]) {
          const i = Math.max(0, Math.min(N - 1, Math.round((f.x / w) * (N - 1))));
          if (!melting) for (let k = -4; k <= 4; k++) if (i + k >= 0 && i + k < N) pile[i + k] = Math.min(max, pile[i + k] + 1.6 * f.z * (1 - Math.abs(k) / 5));
          return false;
        }
        if (f.x < -60 || f.x > w + 60) return false;
        x.globalAlpha = 0.45 + f.z * 0.55;
        x.drawImage(dot!, f.x - r * 1.6, f.y - r * 1.6, r * 3.2, r * 3.2);
        return true;
      });
      x.globalAlpha = 1;

      const snow = dark ? "#eef2f6" : "#ffffff";
      const rim = dark ? "rgba(180,195,210,0.55)" : "rgba(150,170,192,0.75)";
      // Couches de neige sur les tuiles et les cartes (elles suivent la page quand elle défile)
      for (const s of surf ?? []) {
        const c = caps.get(s.el);
        if (!c || c.length !== Math.max(2, Math.ceil(s.w / COL))) continue;
        for (let i = 0; i < c.length; i++) c[i] = Math.max(0, c[i] - 0.0004); // fonte très lente
        x.beginPath();
        x.moveTo(s.x, s.y + 1);
        for (let i = 0; i < c.length; i++) x.lineTo(s.x + i * COL + COL / 2, s.y + 1 - c[i]);
        x.lineTo(s.x + s.w, s.y + 1);
        x.closePath();
        x.fillStyle = snow;
        x.fill();
        x.strokeStyle = rim;
        x.lineWidth = 1;
        x.stroke();
      }

      // Bonnets : sur le coin gauche d'une tuile et le coin droit d'une autre, plus bas dans la page.
      // Seulement là où rien n'est posé juste au-dessus du coin (titre, texte, bouton) : sinon le bonnet,
      // dessiné derrière le site, passerait derrière ce texte.
      const hatSize = (s: Surf) => Math.max(26, Math.min(42, s.w * 0.09));
      const cornerFree = (s: Surf, side: number) => {
        if (typeof document === "undefined" || !(s.el instanceof Element)) return true;
        const size = hatSize(s);
        const cx = side < 0 ? s.x + size * 0.7 : s.x + s.w - size * 0.7;
        for (const [dx, dy] of [
          [0, -size * 0.5],
          [-size * 0.5, -size * 0.25],
          [size * 0.5, -size * 0.25],
          [side * size * 0.75, -size * 0.6],
        ]) {
          const hit = document.elementFromPoint(cx + dx, s.y + dy);
          // libre : rien, ou seulement un conteneur qui englobe la tuile (page, section…)
          if (hit && !hit.contains(s.el)) return false;
        }
        return true;
      };
      hats = hats.filter((hh) => !(hh.el instanceof Element) || hh.el.isConnected);
      // De temps en temps, un bonnet qui se retrouve sous un texte (page qui a changé) est déplacé
      if (t % 60 === 0) {
        hats = hats.filter((hh) => {
          const s = surf?.find((o) => o.el === hh.el);
          return !s || cornerFree(s, hh.side);
        });
      }
      if (hats.length < 2 && surf && t % 15 === 0) {
        for (const s of surf) {
          if (hats.length >= 2) break;
          if (s.w < 180 || hats.some((hh) => hh.el === s.el)) continue;
          if (!cornerFree(s, hats.length === 0 ? -1 : 1)) continue;
          if (hats.length === 1) {
            const first = surf.find((o) => o.el === hats[0].el);
            if (first && Math.abs(first.y - s.y) < 120) continue; // pas deux bonnets côte à côte
          }
          hats.push({ el: s.el, side: hats.length === 0 ? -1 : 1 });
        }
      }
      for (const hh of hats) {
        const s = surf?.find((o) => o.el === hh.el);
        if (!s) continue;
        const size = hatSize(s);
        const c = caps.get(s.el);
        const i = hh.side < 0 ? 6 : (c?.length ?? 1) - 7;
        const lift = c && i >= 0 && i < c.length ? c[i] : 0; // posé sur la couche de neige
        drawHat(x, hh.side < 0 ? s.x + size * 0.7 : s.x + s.w - size * 0.7, s.y + 1 - lift, size, hh.side, t);
      }

      // Le tas du bas fond quand il atteint sa hauteur maximale, puis se reforme
      let top = 0;
      for (let i = 0; i < N; i++) top = Math.max(top, pile[i]);
      if (top >= max * 0.98) melting = true;
      if (melting) {
        for (let i = 0; i < N; i++) pile[i] = Math.max(0, pile[i] - 0.06);
        if (top < max * 0.3) melting = false;
      }
      x.beginPath();
      x.moveTo(0, ground);
      for (let i = 0; i < N; i++) x.lineTo((i / (N - 1)) * w, ground - pile[i]);
      x.lineTo(w, ground);
      x.closePath();
      x.fillStyle = snow;
      x.fill();
      x.strokeStyle = rim;
      x.stroke();
    },
  };
}

/**
 * Crachin breton : pluie fine à plusieurs profondeurs, poussée par un vent qui forcit par rafales. Les gouttes
 * proches éclatent sur le haut des tuiles et des cartes (couronne et gouttelettes qui rebondissent) ; en bas,
 * éclaboussures et ronds dans les flaques.
 */
function crachin(): Scene {
  type Drop = { x: number; y: number; z: number };
  type Bit = { x: number; y: number; vx: number; vy: number; floor: number; life: number };
  type Crown = { x: number; y: number; t: number; z: number };
  let drops: Drop[] = [];
  let bits: Bit[] = [];
  let crowns: Crown[] = [];
  let rings: { x: number; r: number; a: number }[] = [];
  let t = 0;
  const splash = (px: number, py: number, z: number, wind: number) => {
    crowns.push({ x: px, y: py, t: 0, z });
    const n = 2 + Math.floor(Math.random() * 3 * z + 1);
    for (let k = 0; k < n; k++) bits.push({ x: px, y: py - 1, vx: rnd(-1.3, 1.3) + wind * 0.25, vy: -rnd(0.8, 2.2) * z, floor: py, life: 40 });
  };
  return {
    reset: () => {
      drops = [];
      bits = [];
      crowns = [];
      rings = [];
    },
    step: ({ x, w, h, dark, bottom, surf }) => {
      t++;
      const gust = Math.max(0, Math.sin(t * 0.004) * Math.sin(t * 0.0013 + 1));
      const wind = -(0.18 + 0.12 * Math.sin(t * 0.0017) + gust * 0.35); // pente de la pluie (vers la gauche)
      const per = Math.max(1, Math.round(w / 220));
      for (let k = 0; k < per; k++) drops.push({ x: rnd(0, w + 160), y: rnd(-30, -6), z: Math.pow(Math.random(), 0.7) });
      const rgb = dark ? "150,172,198" : "120,146,176";
      const ground = h - bottom - 8;
      x.lineCap = "round";
      drops = drops.filter((d) => {
        const v = 5 + d.z * 6;
        const y0 = d.y;
        d.y += v;
        d.x += v * wind;
        const len = 5 + d.z * 11;
        x.strokeStyle = `rgba(${rgb},${(0.18 + d.z * 0.5).toFixed(2)})`;
        x.lineWidth = 0.6 + d.z * 0.8;
        x.beginPath();
        x.moveTo(d.x, d.y);
        x.lineTo(d.x - wind * len, d.y - len);
        x.stroke();
        const hh = d.z > 0.45 ? hit(surf, d.x, y0, d.y) : null;
        if (hh) {
          splash(d.x, hh.y, d.z, wind);
          return false;
        }
        if (d.y > ground) {
          if (d.z > 0.5) splash(d.x, ground, d.z * 0.8, wind);
          if (Math.random() < 0.1) rings.push({ x: d.x, r: 1, a: 0.9 });
          return false;
        }
        return d.x > -40;
      });
      // Couronnes : petite gerbe aplatie au point d'impact
      x.lineWidth = 1;
      crowns = crowns.filter((c) => {
        c.t++;
        const k = c.t / 9;
        x.strokeStyle = `rgba(${rgb},${(0.7 * (1 - k) * c.z).toFixed(2)})`;
        x.beginPath();
        x.ellipse(c.x, c.y, 1 + k * 5 * c.z, 0.6 + k * 1.6 * c.z, 0, Math.PI, Math.PI * 2);
        x.stroke();
        return c.t < 9;
      });
      // Gouttelettes : montent, retombent sur la surface et disparaissent
      x.fillStyle = `rgba(${rgb},0.75)`;
      bits = bits.filter((b) => {
        b.vy += 0.16;
        b.x += b.vx;
        b.y += b.vy;
        b.life--;
        if (b.y > b.floor || b.life <= 0) return false;
        x.fillRect(b.x - 0.6, b.y - 0.6, 1.3, 1.3);
        return true;
      });
      x.strokeStyle = `rgba(${rgb},0.6)`;
      rings = rings.filter((r) => {
        r.r += 0.6;
        r.a -= 0.018;
        x.globalAlpha = Math.max(0, r.a);
        x.beginPath();
        x.ellipse(r.x, ground + 4, r.r * 2.2, r.r * 0.6, 0, 0, Math.PI * 2);
        x.stroke();
        x.globalAlpha = 1;
        return r.a > 0;
      });
    },
  };
}

/**
 * Confettis de victoire : papiers rectangles, ronds et serpentins rouges et noirs (blancs en thème sombre), qui
 * tournoient et flottent dans l'air (freinage, battement d'un côté à l'autre, faces qui brillent en se retournant).
 * De temps en temps, deux canons tirent une gerbe depuis les coins du bas. Les confettis se posent à plat sur
 * le haut des tuiles et des cartes, et en bas de l'écran, puis s'effacent au bout d'un moment.
 */
function confettis(): Scene {
  type Conf = { x: number; y: number; vx: number; vy: number; drag: number; rot: number; vr: number; flip: number; vf: number; ph: number; c: number; shape: 0 | 1 | 2 };
  type Rest = { dx: number; c: number; shape: 0 | 1 | 2; tilt: number; age: number };
  let conf: Conf[] = [];
  let t = 0;
  const rested = new WeakMap<object, Rest[]>();
  let groundRest: Rest[] = [];
  const colors = (dark: boolean) => (dark ? ["#e1001a", "#ff2e43", "#f2f2f2", "#c9a227"] : ["#e1001a", "#b8001a", "#111111", "#c9a227"]);
  const make = (px: number, py: number, vx: number, vy: number): Conf => {
    const r = Math.random();
    return {
      x: px,
      y: py,
      vx,
      vy,
      drag: rnd(0.025, 0.05),
      rot: rnd(0, 6.28),
      vr: rnd(-0.08, 0.08),
      flip: rnd(0, 6.28),
      vf: rnd(0.06, 0.22),
      ph: rnd(0, 6.28),
      c: Math.random() < 0.55 ? 0 : Math.random() < 0.3 ? 1 : Math.random() < 0.8 ? 2 : 3,
      shape: r < 0.68 ? 0 : r < 0.85 ? 1 : 2,
    };
  };
  const shapeAt = (shape: 0 | 1 | 2, flat: number) => {
    if (shape === 0) x0.fillRect(-4, -2.2 * flat, 8, 4.4 * flat);
    else if (shape === 1) {
      x0.beginPath();
      x0.ellipse(0, 0, 2.8, Math.max(0.2, 2.8 * flat), 0, 0, Math.PI * 2);
      x0.fill();
    } else x0.fillRect(-7, -1.2 * flat, 14, 2.4 * flat);
  };
  let x0: CanvasRenderingContext2D;
  return {
    reset: () => {
      conf = [];
      groundRest = [];
    },
    step: ({ x, w, h, dark, bottom, surf }) => {
      x0 = x;
      t++;
      const pal = colors(dark);
      const ground = h - bottom;
      const want = Math.round((w * h) / 6500);
      for (let k = 0; k < 2 && conf.length < want; k++) conf.push(make(rnd(0, w), -10, rnd(-0.3, 0.3), rnd(0.5, 1.2)));
      // Coups de canon depuis les deux coins du bas
      if (t % 720 === 200) {
        const n = Math.round(Math.min(70, w / 14));
        for (let k = 0; k < n; k++) {
          const a = rnd(0.95, 1.35),
            sp = rnd(7, 12) * Math.min(1, h / 700 + 0.25);
          conf.push(make(4, ground - 4, Math.cos(a) * sp * 0.75, -Math.sin(a) * sp));
          conf.push(make(w - 4, ground - 4, -Math.cos(a) * sp * 0.75, -Math.sin(a) * sp));
        }
      }
      const wind = Math.sin(t * 0.002) * 0.25;
      const land = (list: Rest[], dx: number, p: Conf, cap: number) => {
        list.push({ dx, c: p.c, shape: p.shape, tilt: rnd(-0.35, 0.35), age: 0 });
        if (list.length > cap) list.shift();
      };
      conf = conf.filter((p) => {
        const y0 = p.y;
        // gravité, freinage de l'air (vitesse limite), battement d'un côté à l'autre
        p.vy += 0.06;
        p.vy -= p.vy * Math.abs(p.vy) * p.drag;
        p.vx -= p.vx * Math.abs(p.vx) * p.drag * 0.6;
        p.ph += 0.05;
        p.x += p.vx + wind + Math.sin(p.ph) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        p.flip += p.vf;
        if (p.vy > 0) {
          const hh = hit(surf, p.x, y0, p.y);
          if (hh && p.x - hh.x > 6 && p.x - hh.x < hh.w - 6) {
            let list = rested.get(hh.el);
            if (!list) rested.set(hh.el, (list = []));
            land(list, p.x - hh.x, p, Math.floor(hh.w / 7));
            return false;
          }
          if (p.y >= ground - 1) {
            land(groundRest, p.x, p, Math.floor(w / 3));
            return false;
          }
        }
        if (p.x < -30 || p.x > w + 30) return false;
        const cf = Math.cos(p.flip);
        x.save();
        x.translate(p.x, p.y);
        x.rotate(p.rot);
        x.fillStyle = pal[p.c];
        shapeAt(p.shape, cf);
        // face qui se détourne : plus sombre ; face bien en face : reflet
        const shade = 1 - Math.abs(cf);
        x.fillStyle = Math.abs(cf) > 0.92 ? "rgba(255,255,255,0.35)" : `rgba(0,0,0,${(shade * 0.35).toFixed(2)})`;
        shapeAt(p.shape, cf);
        x.restore();
        return true;
      });
      // Confettis posés : vus de face, ce ne sont plus que de fines lamelles sur le bord des éléments
      const drawRest = (list: Rest[], ox: number, oy: number) => {
        for (let i = list.length - 1; i >= 0; i--) {
          const r = list[i];
          r.age++;
          const fade = r.age > 2400 ? 1 - (r.age - 2400) / 300 : 1;
          if (fade <= 0) {
            list.splice(i, 1);
            continue;
          }
          x.save();
          x.globalAlpha = fade;
          x.translate(ox + r.dx, oy - 1.2);
          x.rotate(r.tilt * 0.3);
          x.fillStyle = pal[r.c];
          shapeAt(r.shape, 0.3);
          x.restore();
        }
      };
      for (const s of surf ?? []) {
        const list = rested.get(s.el);
        if (list) drawRest(list, s.x, s.y);
      }
      drawRest(groundRest, 0, ground);
    },
  };
}

/** Fumigènes : deux torches allumées dans les coins du bas. Flamme vive qui crépite, étincelles, lueur au sol,
 *  et une fumée épaisse en volutes : elle sort vite de la torche, ralentit, s'élargit, tourbillonne, dérive avec
 *  une brise changeante et passe du rouge vif au rouge sombre en se dissipant. */
function fumis(): Scene {
  type Puff = { x: number; y: number; vx: number; vy: number; r: number; grow: number; life: number; max: number; rot: number; vr: number; seed: number; side: number; v: number };
  type Spark = { x: number; y: number; vx: number; vy: number; life: number };
  let puffs: Puff[] = [];
  let sparks: Spark[] = [];
  let t = 0;
  const sprites = new Map<string, HTMLCanvasElement[]>();
  // Volutes de fumée : trois formes irrégulières (un cœur flou entouré de bosses floues), tirées au hasard
  const sprite = (color: string) => {
    let list = sprites.get(color);
    if (list) return list;
    list = [];
    for (let n = 0; n < 3; n++) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 128;
      const g = cv.getContext("2d")!;
      const blob = (cx: number, cy: number, r: number, a: number) => {
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        gr.addColorStop(0, color.replace("A", a.toFixed(3)));
        gr.addColorStop(0.35, color.replace("A", (a * 0.75).toFixed(3)));
        gr.addColorStop(0.7, color.replace("A", (a * 0.28).toFixed(3)));
        gr.addColorStop(1, color.replace("A", "0"));
        g.fillStyle = gr;
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
      };
      blob(64, 64, 46, 0.32);
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2,
          d = rnd(6, 28);
        blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, rnd(12, 30), rnd(0.12, 0.3));
      }
      list.push(cv);
    }
    sprites.set(color, list);
    return list;
  };
  return {
    reset: () => {
      puffs = [];
      sparks = [];
    },
    step: ({ x, w, h, dark, bottom }) => {
      t++;
      const ground = h - bottom;
      const scale = Math.max(0.6, Math.min(1.2, w / 1200));
      const hot = sprite(dark ? "rgba(255,40,45,A)" : "rgba(235,20,35,A)");
      const cool = sprite(dark ? "rgba(150,40,52,A)" : "rgba(225,120,135,A)");
      const breeze = Math.sin(t * 0.0023) * 0.006 + Math.sin(t * 0.0009 + 2) * 0.004; // brise qui tourne lentement
      const sources = [
        { x: w * 0.05, side: 1 },
        { x: w * 0.95, side: -1 },
      ];
      for (const s of sources) {
        // Lueur rouge de la torche sur le sol, qui vacille
        const flick = 0.75 + Math.random() * 0.25;
        const glow = x.createRadialGradient(s.x, ground, 0, s.x, ground, 170 * scale);
        glow.addColorStop(0, dark ? `rgba(255,60,40,${0.28 * flick})` : `rgba(255,60,40,${0.16 * flick})`);
        glow.addColorStop(1, "rgba(255,60,40,0)");
        x.fillStyle = glow;
        x.fillRect(s.x - 180 * scale, ground - 180 * scale, 360 * scale, 200 * scale);
        // Émission de fumée : un jet dense et chaud à la sortie de la torche (moins dense sur petit écran)
        const rate = 0.6 * scale;
        for (let e = 0; e < 2; e++) {
          if (Math.random() > rate / 2) continue;
          puffs.push({
            x: s.x + rnd(-4, 4),
            y: ground - 12,
            vx: s.side * rnd(0, 0.18) + rnd(-0.2, 0.2),
            vy: -rnd(2.4, 3.4),
            r: rnd(5, 9) * scale,
            grow: rnd(0.22, 0.4) * scale,
            life: 0,
            max: rnd(650, 950),
            rot: rnd(0, 6.28),
            vr: rnd(-0.008, 0.008),
            seed: rnd(0, 100),
            side: s.side,
            v: Math.floor(rnd(0, 3)),
          });
        }
        // Étincelles
        if (Math.random() < 0.5) sparks.push({ x: s.x + rnd(-3, 3), y: ground - 8, vx: rnd(-0.8, 0.8), vy: -rnd(1.5, 3.2), life: 1 });
      }
      // Fumée : sortie rapide qui ralentit, puis montée lente et régulière (fumée chaude), freinage de l'air,
      // tourbillons qui dépendent de la hauteur (les volutes voisines bougent ensemble), brise qui tourne
      x.save();
      puffs = puffs.filter((p) => {
        p.life++;
        const k = p.life / p.max;
        const climb = -0.75 * (1 - k * 0.5);
        p.vy += (climb - p.vy) * 0.022;
        const swirl = Math.sin(p.y * 0.011 + t * 0.009 + p.seed * 0.05) * 0.03 + Math.sin(p.y * 0.031 - t * 0.017 + p.seed) * 0.015;
        p.vx = p.vx * 0.985 + breeze * Math.min(1, k * 3) + swirl * Math.min(1, k * 4);
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.grow * (1 - k * 0.7);
        p.rot += p.vr;
        const fadeIn = Math.min(1, p.life / 10);
        const alpha = fadeIn * Math.pow(1 - k, 1.3) * (dark ? 0.34 : 0.24);
        if (alpha > 0.01) {
          const size = p.r * 2.6;
          x.save();
          x.translate(p.x, p.y);
          x.rotate(p.rot);
          // rouge vif et dense à la sortie, puis rouge plus sombre et grisé en se diluant
          const old = Math.min(1, k * 1.6);
          x.globalAlpha = alpha * (1 - old);
          x.drawImage(hot[p.v], -size / 2, -size / 2, size, size);
          x.globalAlpha = alpha * old;
          x.drawImage(cool[p.v], -size / 2, -size / 2, size, size);
          x.restore();
        }
        return k < 1 && p.y > -p.r * 2;
      });
      x.restore();
      x.globalAlpha = 1;
      // Étincelles et flamme de la torche (dessinées par-dessus la fumée)
      x.save();
      x.globalCompositeOperation = "lighter";
      sparks = sparks.filter((sp) => {
        sp.vy += 0.06;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.03;
        x.fillStyle = `rgba(255,${150 + Math.round(80 * sp.life)},80,${sp.life})`;
        x.fillRect(sp.x, sp.y, 1.6, 1.6);
        return sp.life > 0 && sp.y < ground;
      });
      for (const s of sources) {
        const r = (9 + Math.random() * 4) * scale;
        const fl = x.createRadialGradient(s.x, ground - 8, 0, s.x, ground - 8, r * 2.2);
        fl.addColorStop(0, "rgba(255,250,220,1)");
        fl.addColorStop(0.25, "rgba(255,170,60,0.9)");
        fl.addColorStop(0.6, "rgba(255,40,30,0.5)");
        fl.addColorStop(1, "rgba(255,0,0,0)");
        x.fillStyle = fl;
        x.beginPath();
        x.arc(s.x, ground - 8, r * 2.2, 0, Math.PI * 2);
        x.fill();
      }
      x.restore();
    },
  };
}

/** « Soir de match » : la scène a besoin du haut libre (sous l'en-tête) et de la densité de pixels */
function soir(logo?: string | null): Scene {
  const s = soirDeMatch(logo ?? undefined);
  return { reset: s.reset, step: (c: Ctx) => s.step({ ...c, top: c.top ?? 0, dpr: c.dpr ?? 1 }) };
}

const SCENES: Record<AnimKey, () => Scene> = {
  "anim-neige": neige,
  "anim-crachin": crachin,
  "anim-confettis": confettis,
  "anim-fumis": fumis,
  "anim-soir": () => soir(),
  "anim-fete": fete,
  "anim-projecteurs": projecteurs,
};

/** Scène d'un thème animé ; « Soir de match » reçoit l'écusson du club pour la bannière centrale. */
function makeScene(kind: AnimKey, logo?: string | null): Scene {
  return kind === "anim-soir" ? soir(logo) : SCENES[kind]();
}


export function AnimatedWallpaper({ kind, logo, className = "" }: { kind: AnimKey; logo?: string | null; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const x = canvas.getContext("2d");
    if (!x) return;
    const scene = makeScene(kind, logo);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dpr = 1;
    let w = 0;
    let h = 0;
    let raf = 0;
    const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";
    // Le « sol » : le haut du pied de page quand il est à l'écran (fin de la page), sinon le haut du menu du bas
    // (téléphone) ou le bas de l'écran. Neige, pluie et fumigènes s'arrêtent ou partent de là.
    const bottom = () => {
      const nav = (document.querySelector(".bottom-nav") as HTMLElement | null)?.offsetHeight ?? 0;
      const footerTop = document.querySelector("footer")?.getBoundingClientRect().top ?? Infinity;
      const ground = Math.min(h - nav, footerTop);
      return Math.max(0, h - ground);
    };

    // Le haut : sous l'en-tête du site quand il est à l'écran (projecteurs et drapeaux de « Soir de match »)
    const top = () => Math.max(0, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0);
    // Les éléments du site où la neige, la pluie et les confettis se posent : le haut des tuiles et des cartes
    // (pas celles rangées dans une autre carte), visibles sous l'en-tête et au-dessus du sol.
    const SEL = ".card, .match-head, .bonus-card";
    let els: Element[] = [];
    let frame = 0;
    const surfaces = (b: number, tp: number): Surf[] => {
      if (frame++ % 30 === 0) els = Array.from(document.querySelectorAll(SEL)).filter((e) => !e.parentElement?.closest(SEL) && !e.closest("[role=dialog]"));
      const out: Surf[] = [];
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.width < 60 || r.top < tp || r.top > h - b - 4) continue;
        out.push({ el, x: r.left, y: r.top, w: r.width, h: r.height });
      }
      return out;
    };
    const resize = () => {
      dpr = Math.min(kind === "anim-soir" ? 1.5 : 2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene.reset?.();
    };
    const draw = () => {
      x.clearRect(0, 0, w, h);
      const b = bottom();
      // Rien n'est dessiné sous le sol (pied de page, menu du bas)
      x.save();
      x.beginPath();
      x.rect(0, 0, w, h - b);
      x.clip();
      const tp = top();
      scene.step({ x, w, h, dark: isDark(), bottom: b, top: tp, dpr, surf: surfaces(b, tp) });
      x.restore();
    };
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce) {
        // Moins d'animations : une image arrêtée, calculée d'avance
        for (let i = 0; i < 500; i++) {
          x.clearRect(0, 0, w, h);
          scene.step({ x, w, h, dark: isDark(), bottom: bottom(), top: top(), dpr, surf: surfaces(bottom(), top()) });
        }
        draw();
      } else if (!document.hidden) raf = requestAnimationFrame(loop);
    };

    resize();
    start();
    const onResize = () => {
      resize();
      start();
    };
    const onVisible = () => (document.hidden ? cancelAnimationFrame(raf) : start());
    // Changement de thème : l'image arrêtée est recalculée (l'animation, elle, s'adapte d'elle-même)
    const mo = new MutationObserver(() => reduce && start());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [kind, logo]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 h-full w-full ${className}`} style={{ zIndex: -1 }} />;
}

const TILE_KINDS: AnimKey[] = ["anim-neige", "anim-crachin", "anim-confettis"];

/** Aperçu animé (boutique, Mon compte) : la même scène dans un petit cadre, version claire puis sombre. */
function MiniScene({ kind, dark, logo }: { kind: AnimKey; dark: boolean; logo?: string | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const x = canvas?.getContext("2d");
    if (!canvas || !x) return;
    const scene = makeScene(kind, logo);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 120;
    const h = canvas.clientHeight || 80;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = true;
    // Neige, pluie et confettis : une fausse tuile montre ce qui se pose sur les éléments du site
    const tile = TILE_KINDS.includes(kind) ? [{ el: {}, x: Math.round(w * 0.16), y: Math.round(h * 0.58), w: Math.round(w * 0.68), h: Math.round(h * 0.3) }] : undefined;
    const draw = () => {
      x.clearRect(0, 0, w, h);
      scene.step({ x, w, h, dark, bottom: 0, dpr, surf: tile });
      if (tile) {
        const t0 = tile[0];
        x.fillStyle = dark ? "#1c1c1c" : "#f1f1f1";
        x.strokeStyle = dark ? "#2c2c2c" : "#e2e2e2";
        x.beginPath();
        x.roundRect(t0.x + 0.5, t0.y + 0.5, t0.w - 1, t0.h - 1, 6);
        x.fill();
        x.stroke();
      }
    };
    // Avance un peu la scène pour que l'aperçu soit tout de suite parlant
    for (let i = 0; i < 240; i++) {
      x.clearRect(0, 0, w, h);
      scene.step({ x, w, h, dark, bottom: 0, dpr, surf: tile });
    }
    draw();
    const loop = () => {
      if (visible && !document.hidden) draw();
      raf = requestAnimationFrame(loop);
    };
    if (!reduce) raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [kind, dark, logo]);
  return <canvas ref={ref} aria-hidden className="block h-full w-full" style={{ background: dark ? "#0a0a0a" : "#ffffff" }} />;
}

export function AnimatedSwatch({ kind, className = "", logo }: { kind: AnimKey; className?: string; logo?: string | null }) {
  // « Soir de match » n'existe qu'en thème sombre : un seul grand aperçu
  if (kind === "anim-soir")
    return (
      <span aria-hidden className={`block overflow-hidden rounded-xl border border-neutral-200 ${className}`}>
        <MiniScene kind={kind} dark logo={logo} />
      </span>
    );
  return (
    <span aria-hidden className={`grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-200 ${className}`}>
      <MiniScene kind={kind} dark={false} />
      <MiniScene kind={kind} dark />
    </span>
  );
}

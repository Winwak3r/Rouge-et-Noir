"use client";

import { useEffect, useRef } from "react";
import type { AnimKey } from "@/lib/animated-wallpapers";
import { soirDeMatch } from "./soir-de-match";

// Fonds d'écran animés (boutique des Triskells) : un canevas fixe derrière tout le contenu, sans clic possible.
// Léger : nombre de particules selon la taille de l'écran, pause quand l'onglet est caché, image fixe si le joueur
// a demandé moins d'animations (réglage du téléphone ou de l'ordinateur).


type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; top?: number; dpr?: number };
type Scene = { step: (c: Ctx) => void; reset?: () => void };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Neige de Noël : les flocons tombent et forment un tas en bas, qui fond doucement quand il devient haut. */
function neige(): Scene {
  let flakes: { x: number; y: number; r: number; v: number; p: number }[] = [];
  const N = 240;
  let pile = new Float32Array(N);
  let melting = false;
  return {
    reset: () => {
      flakes = [];
      pile = new Float32Array(N);
    },
    step: ({ x, w, h, dark, bottom }) => {
      const max = Math.min(70, h * 0.09);
      const want = Math.round((w * h) / 5000);
      for (let k = 0; k < 2 && flakes.length < want; k++) flakes.push({ x: rnd(0, w), y: -6, r: rnd(1.2, 3), v: rnd(0.4, 1.1), p: rnd(0, 6) });
      x.fillStyle = dark ? "rgba(232,237,242,0.85)" : "rgba(170,186,204,0.75)";
      const ground = h - bottom;
      flakes = flakes.filter((f) => {
        f.y += f.v;
        f.p += 0.02;
        f.x += Math.sin(f.p) * 0.35;
        const i = Math.max(0, Math.min(N - 1, Math.round((f.x / w) * (N - 1))));
        if (f.y >= ground - pile[i]) {
          if (!melting) for (let k = -4; k <= 4; k++) if (i + k >= 0 && i + k < N) pile[i + k] = Math.min(max, pile[i + k] + 1.5 * (1 - Math.abs(k) / 5));
          return false;
        }
        x.beginPath();
        x.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        x.fill();
        return true;
      });
      // Le tas fond quand il atteint sa hauteur maximale, puis se reforme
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
      x.lineTo(w, h);
      x.lineTo(0, h);
      x.closePath();
      x.fill();
    },
  };
}

/** Crachin breton : pluie fine en biais et ronds dans les flaques en bas. */
function crachin(): Scene {
  let drops: { x: number; y: number; v: number }[] = [];
  let rings: { x: number; r: number; a: number }[] = [];
  return {
    reset: () => {
      drops = [];
      rings = [];
    },
    step: ({ x, w, h, dark, bottom }) => {
      const per = Math.max(1, Math.round(w / 300));
      for (let k = 0; k < per; k++) drops.push({ x: rnd(0, w + 80), y: -12, v: rnd(5, 7.5) });
      x.strokeStyle = dark ? "rgba(90,112,138,0.7)" : "rgba(150,172,196,0.7)";
      x.lineWidth = 1;
      const ground = h - bottom - 10;
      drops = drops.filter((d) => {
        d.y += d.v;
        d.x -= d.v * 0.25;
        x.beginPath();
        x.moveTo(d.x, d.y);
        x.lineTo(d.x + 2.5, d.y - 10);
        x.stroke();
        if (d.y > ground) {
          if (Math.random() < 0.12) rings.push({ x: d.x, r: 1, a: 1 });
          return false;
        }
        return true;
      });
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

/** Confettis rouges et noirs (blancs en thème sombre) qui tombent en tournoyant. */
function confettis(): Scene {
  let conf: { x: number; y: number; v: number; a: number; s: number; red: boolean }[] = [];
  return {
    reset: () => {
      conf = [];
    },
    step: ({ x, w, h, dark, bottom }) => {
      const want = Math.round((w * h) / 14000);
      if (conf.length < want) conf.push({ x: rnd(0, w), y: -10, v: rnd(0.7, 1.6), a: rnd(0, 6), s: rnd(0.04, 0.12), red: Math.random() < 0.6 });
      conf = conf.filter((p) => {
        p.y += p.v;
        p.a += p.s;
        p.x += Math.sin(p.a) * 0.7;
        x.save();
        x.translate(p.x, p.y);
        x.rotate(p.a);
        x.scale(1, Math.cos(p.a * 1.7));
        x.fillStyle = p.red ? (dark ? "rgba(225,0,26,0.75)" : "rgba(225,0,26,0.55)") : dark ? "rgba(242,242,242,0.6)" : "rgba(17,17,17,0.45)";
        x.fillRect(-4, -2, 8, 4);
        x.restore();
        return p.y < h - bottom + 6;
      });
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
      scene.step({ x, w, h, dark: isDark(), bottom: b, top: top(), dpr });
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
        for (let i = 0; i < 500; i++) scene.step({ x, w, h, dark: isDark(), bottom: bottom(), top: top(), dpr });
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
    const draw = () => {
      x.clearRect(0, 0, w, h);
      scene.step({ x, w, h, dark, bottom: 0, dpr });
    };
    // Avance un peu la scène pour que l'aperçu soit tout de suite parlant
    for (let i = 0; i < 240; i++) scene.step({ x, w, h, dark, bottom: 0, dpr });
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

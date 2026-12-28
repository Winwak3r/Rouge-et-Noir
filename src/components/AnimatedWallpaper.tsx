"use client";

import { useEffect, useRef } from "react";
import type { AnimKey } from "@/lib/animated-wallpapers";

// Fonds d'écran animés (boutique des Triskells) : un canevas fixe derrière tout le contenu, sans clic possible.
// Léger : nombre de particules selon la taille de l'écran, pause quand l'onglet est caché, image fixe si le joueur
// a demandé moins d'animations (réglage du téléphone ou de l'ordinateur).


type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number };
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

/** Fumigènes : deux foyers, dans les coins en bas à gauche et à droite ; les nuages rouges montent haut dans l'écran. */
function fumis(): Scene {
  let puffs: { x: number; y: number; r: number; v: number; a: number; dx: number }[] = [];
  return {
    reset: () => {
      puffs = [];
    },
    step: ({ x, w, h, dark, bottom }) => {
      const ground = h - bottom;
      for (const side of [0, 1]) {
        if (Math.random() < 0.05) {
          const left = side === 0;
          puffs.push({
            x: left ? rnd(-30, w * 0.28) : rnd(w * 0.72, w + 30),
            y: ground + 10,
            r: rnd(22, 42),
            v: rnd(0.5, 1.1),
            a: dark ? 0.16 : 0.11,
            dx: left ? rnd(0.05, 0.35) : -rnd(0.05, 0.35),
          });
        }
      }
      x.fillStyle = dark ? "#c4001f" : "#e1001a";
      puffs = puffs.filter((p) => {
        p.y -= p.v;
        p.x += p.dx;
        p.r += 0.12;
        p.a -= dark ? 0.00016 : 0.00011; // s'estompe lentement : la fumée monte jusqu'aux deux tiers de l'écran
        x.globalAlpha = Math.max(0, p.a);
        x.beginPath();
        x.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        x.fill();
        x.globalAlpha = 1;
        return p.a > 0 && p.y > -p.r;
      });
    },
  };
}

const SCENES: Record<AnimKey, () => Scene> = {
  "anim-neige": neige,
  "anim-crachin": crachin,
  "anim-confettis": confettis,
  "anim-fumis": fumis,
};


export function AnimatedWallpaper({ kind }: { kind: AnimKey }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const x = canvas.getContext("2d");
    if (!x) return;
    const scene = SCENES[kind]();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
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
      scene.step({ x, w, h, dark: isDark(), bottom: b });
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
        for (let i = 0; i < 500; i++) scene.step({ x, w, h, dark: isDark(), bottom: bottom() });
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
  }, [kind]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 h-full w-full" style={{ zIndex: -1 }} />;
}

/** Aperçu animé (boutique, Mon compte) : la même scène dans un petit cadre, version claire puis sombre. */
function MiniScene({ kind, dark }: { kind: AnimKey; dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const x = canvas?.getContext("2d");
    if (!canvas || !x) return;
    const scene = SCENES[kind]();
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
      scene.step({ x, w, h, dark, bottom: 0 });
    };
    // Avance un peu la scène pour que l'aperçu soit tout de suite parlant
    for (let i = 0; i < 240; i++) scene.step({ x, w, h, dark, bottom: 0 });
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
  }, [kind, dark]);
  return <canvas ref={ref} aria-hidden className="block h-full w-full" style={{ background: dark ? "#0a0a0a" : "#ffffff" }} />;
}

export function AnimatedSwatch({ kind, className = "" }: { kind: AnimKey; className?: string }) {
  return (
    <span aria-hidden className={`grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-200 ${className}`}>
      <MiniScene kind={kind} dark={false} />
      <MiniScene kind={kind} dark />
    </span>
  );
}

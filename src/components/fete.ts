// Thème animé « Fête Rouge & Noir » : bandes obliques rouge et noir dans deux coins, trames de points rouges dans
// les deux autres, et une pluie de confettis carrés qui tournoient. En thème sombre : fumigènes rouge et gris qui
// ondulent en bas de l'écran et un projecteur allumé en haut à droite. Le décor fixe est dessiné une seule fois.

type FeteCtx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; dpr?: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);


/** Trame de points rouges dont les points grossissent vers (cx, cy), sur un rayon R */
export function dotsCorner(g: CanvasRenderingContext2D, w: number, h: number, U: number, dark: boolean, cx: number, cy: number, R: number) {
  const step = 13 * U;
  g.fillStyle = "#e1001a";
  for (let yy = -R; yy <= R; yy += step)
    for (let xx = -R; xx <= R; xx += step) {
      const px = cx + xx + ((Math.abs(Math.round(yy / step)) % 2) * step) / 2,
        py = cy + yy;
      if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue;
      const d = Math.hypot(px - cx, py - cy) / R;
      if (d >= 1) continue;
      const r = (1 - d) * (1 - d) * 5.2 * U;
      if (r < 0.5) continue;
      g.globalAlpha = dark ? 0.95 : 0.85 * (1 - d * 0.5);
      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fill();
    }
  g.globalAlpha = 1;
}

/** Bandes obliques rouge, noir et gris dans le coin haut gauche (0) ou bas droit (1) */
export function bandsCorner(g: CanvasRenderingContext2D, w: number, h: number, U: number, dark: boolean, corner: 0 | 1) {
  g.save();
  if (corner === 1) {
    g.translate(w, h);
    g.rotate(Math.PI);
  }
  const list: [number, number, string][] = dark
    ? [
        [0, 34, "#e1001a"],
        [40, 16, "#1c1c1c"],
        [62, 6, "#9a9a9a"],
        [118, 5, "#c8001a"],
      ]
    : [
        [0, 34, "#e1001a"],
        [40, 16, "#151515"],
        [62, 10, "#d9d9d9"],
        [118, 5, "#e1001a"],
      ];
  for (const [off, wd, col] of list) {
    const o = (off * 1.3 + 90) * U,
      ww = wd * 1.3 * U;
    const lg = g.createLinearGradient(0, 0, o * 1.6, o * 1.6);
    lg.addColorStop(0, col);
    lg.addColorStop(0.75, col);
    lg.addColorStop(1, dark ? "rgba(0,0,0,0)" : "rgba(255,255,255,0)");
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(o, 0);
    g.lineTo(o + ww, 0);
    g.lineTo(0, o + ww);
    g.lineTo(0, o);
    g.closePath();
    g.fill();
  }
  g.restore();
}

/** Volute de fumée floue (plusieurs disques flous), dessinée une fois par couleur */
const puffs = new Map<string, HTMLCanvasElement>();
export function smokePuff(rgb: string) {
  let cv = puffs.get(rgb);
  if (cv) return cv;
  cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  for (let i = 0; i < 10; i++) {
    const cx = 64 + rnd(-22, 22),
      cy = 64 + rnd(-22, 22),
      r = rnd(22, 40);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(${rgb},0.22)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  puffs.set(rgb, cv);
  return cv;
}

export function fete() {
  type Conf = { x: number; y: number; z: number; vy: number; ph: number; rot: number; vr: number; flip: number; vf: number; c: number };
  let conf: Conf[] = [];
  let t = 0;
  let key = "";
  let decor: HTMLCanvasElement | null = null;
  const puff = smokePuff;
  const blobs = Array.from({ length: 14 }, (_, i) => ({ side: i < 8 ? 0 : 1, u: Math.random(), v: Math.random(), s: rnd(0.8, 1.4), ph: rnd(0, 6.28), sp: rnd(0.002, 0.005) }));

  /** Décor fixe : fond, bandes obliques, trames de points, projecteur (sombre) */
  const paint = (w: number, h: number, dark: boolean, dpr: number) => {
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const m = Math.min(w, h),
      U = Math.max(0.55, Math.min(1.4, m / 700));
    // fond
    if (dark) {
      const bg = g.createRadialGradient(w * 0.55, h * 0.4, 0, w * 0.55, h * 0.4, Math.max(w, h) * 0.8);
      bg.addColorStop(0, "#17171a");
      bg.addColorStop(1, "#060607");
      g.fillStyle = bg;
    } else {
      const bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#f7f7f7");
      bg.addColorStop(0.5, "#ffffff");
      bg.addColorStop(1, "#efefef");
      g.fillStyle = bg;
    }
    g.fillRect(0, 0, w, h);
    // reflets obliques (clair) : grandes traînées blanches à peine visibles
    if (!dark) {
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-0.5);
      for (let i = -4; i <= 4; i++) {
        const lg = g.createLinearGradient(0, i * 120 * U - 60 * U, 0, i * 120 * U + 60 * U);
        lg.addColorStop(0, "rgba(255,255,255,0)");
        lg.addColorStop(0.5, i % 2 ? "rgba(225,225,228,0.45)" : "rgba(255,255,255,0.9)");
        lg.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = lg;
        g.fillRect(-w * 1.5, i * 120 * U - 60 * U, w * 3, 120 * U);
      }
      g.restore();
    }
    dotsCorner(g, w, h, U, dark, w + 10, -10, 420 * U);
    dotsCorner(g, w, h, U, dark, -10, h + 10, 460 * U);
    bandsCorner(g, w, h, U, dark, 0);
    bandsCorner(g, w, h, U, dark, 1);
    // projecteur en haut à droite (sombre)
    if (dark) {
      const lx = w - 70 * U,
        ly = 34 * U;
      const halo = g.createRadialGradient(lx, ly, 0, lx, ly, 260 * U);
      halo.addColorStop(0, "rgba(255,255,255,0.35)");
      halo.addColorStop(0.25, "rgba(200,205,215,0.12)");
      halo.addColorStop(1, "rgba(200,205,215,0)");
      g.fillStyle = halo;
      g.fillRect(lx - 300 * U, ly - 300 * U, 600 * U, 600 * U);
      g.fillStyle = "#ffffff";
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 4; i++) {
          g.shadowColor = "rgba(255,255,255,0.9)";
          g.shadowBlur = 8 * U;
          g.fillRect(lx - 26 * U + i * 13 * U, ly - 9 * U + r * 11 * U, 9 * U, 7 * U);
        }
      g.shadowBlur = 0;
    }
    return cv;
  };

  return {
    reset: () => {
      key = "";
      conf = [];
    },
    step: ({ x, w, h, dark, bottom, dpr = 1 }: FeteCtx) => {
      t++;
      const k = `${w}x${h}x${dark}`;
      if (k !== key) {
        key = k;
        decor = paint(w, h, dark, Math.min(dpr, 1.5));
      }
      x.drawImage(decor!, 0, 0, w, h);
      const U = Math.max(0.55, Math.min(1.4, Math.min(w, h) / 700));
      const ground = h - bottom;
      // Fumigènes rouge (gauche) et gris (droite) qui ondulent en bas de l'écran (sombre)
      if (dark) {
        const red = puff("225,20,35"),
          grey = puff("120,120,128");
        for (const b of blobs) {
          b.ph += b.sp;
          const left = b.side === 0;
          const bx = left ? w * (0.02 + b.u * 0.4) : w * (0.5 + b.u * 0.35);
          const by = ground - h * (0.04 + b.v * 0.32) * (left ? 1 : 0.6);
          const size = (left ? 300 : 230) * U * b.s * (1 + 0.08 * Math.sin(b.ph * 1.3));
          x.globalAlpha = left ? 0.9 : 0.55;
          x.drawImage(left ? red : grey, bx - size / 2 + Math.sin(b.ph) * 30 * U, by - size / 2 + Math.cos(b.ph * 0.7) * 12 * U, size, size);
        }
        x.globalAlpha = 1;
      }
      // Confettis carrés qui tournoient en tombant
      const want = Math.round((w * h) / 9000);
      if (conf.length < want) {
        const z = Math.random();
        conf.push({ x: rnd(0, w), y: -12, z, vy: 0.7 + z * 1.1, ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-0.05, 0.05), flip: rnd(0, 6.28), vf: rnd(0.05, 0.16), c: Math.random() < 0.55 ? 0 : 1 });
      }
      const cols = dark ? ["#e1001a", "#f1f1f1"] : ["#e1001a", "#161616"];
      conf = conf.filter((p) => {
        p.ph += 0.03;
        p.y += p.vy;
        p.x += Math.sin(p.ph) * (0.3 + p.z * 0.5);
        p.rot += p.vr;
        p.flip += p.vf;
        const s = (6 + p.z * 7) * U;
        const cf = Math.cos(p.flip);
        x.save();
        x.translate(p.x, p.y);
        x.rotate(p.rot);
        x.scale(1, Math.max(0.15, Math.abs(cf)));
        x.globalAlpha = 0.45 + p.z * 0.55;
        x.fillStyle = cols[p.c];
        x.fillRect(-s / 2, -s / 2, s, s);
        if (Math.abs(cf) < 0.6) {
          x.fillStyle = "rgba(0,0,0,0.3)";
          x.fillRect(-s / 2, -s / 2, s, s);
        }
        x.restore();
        return p.y < ground + 10;
      });
      x.globalAlpha = 1;
    },
  };
}

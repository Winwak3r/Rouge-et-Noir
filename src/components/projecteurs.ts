// Thème animé « Sous les projecteurs » : le toit du stade en arc en haut de l'écran, avec ses rampes de projecteurs
// aux deux bouts et les panneaux rouges lumineux des tribunes. Les faisceaux balayent lentement une brume qui dérive.
// En thème sombre : nuit noire et fumigènes rouges en bas ; en clair : ciel blanc brumeux et charpente métallique.
import { bandsCorner, dotsCorner, smokePuff } from "./fete";

type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; dpr?: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function projecteurs() {
  let t = 0;
  let key = "";
  let decor: HTMLCanvasElement | null = null;
  let lamps: HTMLCanvasElement | null = null;
  const fog = Array.from({ length: 16 }, () => ({ u: Math.random(), v: rnd(0.25, 0.9), s: rnd(0.8, 1.5), sp: rnd(0.00012, 0.0003) * (Math.random() < 0.5 ? -1 : 1), ph: rnd(0, 6.28) }));
  const reds = Array.from({ length: 10 }, (_, i) => ({ u: (i + Math.random() * 0.6) / 10, v: Math.random(), s: rnd(0.9, 1.4), ph: rnd(0, 6.28) }));

  /** Géométrie du toit : courbe qui part des projecteurs de gauche, descend au centre et remonte à droite */
  const geo = (w: number, h: number) => {
    const H = Math.min(h, w * 0.7);
    const U = Math.max(0.5, Math.min(1.4, Math.min(w, h) / 700));
    const A = { x: w * 0.12, y: H * 0.13 },
      B = { x: w * 0.88, y: H * 0.1 },
      C = { x: w * 0.5, y: H * 0.42 };
    const at = (k: number) => {
      const a = (1 - k) * (1 - k),
        b = 2 * k * (1 - k),
        c = k * k;
      return { x: a * A.x + b * C.x + c * B.x, y: a * A.y + b * C.y + c * B.y };
    };
    return { H, U, A, B, at, band: 26 * U };
  };

  const paint = (w: number, h: number, dark: boolean, dpr: number) => {
    const { H, U, A, B, at, band } = geo(w, h);
    const make = () => {
      const cv = document.createElement("canvas");
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      const g = cv.getContext("2d")!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { cv, g };
    };
    const { cv, g } = make();
    // fond : nuit noire, ou ciel blanc brumeux (plus gris en haut, derrière le toit)
    const bg = g.createLinearGradient(0, 0, 0, h);
    if (dark) {
      bg.addColorStop(0, "#09090b");
      bg.addColorStop(0.5, "#111114");
      bg.addColorStop(1, "#070708");
    } else {
      bg.addColorStop(0, "#cfd0d5");
      bg.addColorStop(0.45, "#e6e7ea");
      bg.addColorStop(1, "#f8f8f9");
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // charpente métallique au-dessus du toit (clair) ou silhouette sombre (sombre)
    g.strokeStyle = dark ? "rgba(70,70,78,0.8)" : "rgba(120,122,130,0.75)";
    g.lineWidth = 1.2 * U;
    const N = 60;
    g.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = at(i / N);
      const lift = 34 * U * (1 - Math.sin((i / N) * Math.PI) * 0.4);
      if (i) g.lineTo(p.x, p.y - band / 2 - lift);
      else g.moveTo(p.x, p.y - band / 2 - lift);
    }
    g.stroke();
    if (!dark) {
      g.beginPath();
      for (let i = 0; i < N; i++) {
        const p = at(i / N),
          q = at((i + 1) / N);
        const lp = 34 * U * (1 - Math.sin((i / N) * Math.PI) * 0.4),
          lq = 34 * U * (1 - Math.sin(((i + 1) / N) * Math.PI) * 0.4);
        if (i % 2) {
          g.moveTo(p.x, p.y - band / 2);
          g.lineTo(q.x, q.y - band / 2 - lq);
        } else {
          g.moveTo(p.x, p.y - band / 2 - lp);
          g.lineTo(q.x, q.y - band / 2);
        }
      }
      g.stroke();
    }
    // le toit : bande sombre le long de la courbe
    g.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = at(i / N);
      if (i) g.lineTo(p.x, p.y - band / 2);
      else g.moveTo(p.x, p.y - band / 2);
    }
    for (let i = N; i >= 0; i--) {
      const p = at(i / N);
      g.lineTo(p.x, p.y + band / 2);
    }
    g.closePath();
    g.fillStyle = dark ? "#16161a" : "#8f9097";
    g.fill();
    // panneaux rouges lumineux des tribunes, en deux groupes
    for (let i = 0; i < 18; i++) {
      const k = 0.12 + (i < 9 ? i : i + 2) * 0.035;
      const p = at(k),
        q = at(k + 0.026);
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(ang);
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      g.shadowColor = "rgba(255,30,40,0.9)";
      g.shadowBlur = 10 * U;
      g.fillStyle = i % 4 === 3 ? "#b0001a" : "#ff1f33";
      g.fillRect(0, -band * 0.28, len, band * 0.5);
      g.restore();
    }
    g.shadowBlur = 0;
    // décor des coins
    bandsCorner(g, w, h, U, dark, 0);
    if (dark) dotsCorner(g, w, h, U, dark, w + 10, h + 10, 440 * U);
    else {
      bandsCorner(g, w, h, U, dark, 1);
      dotsCorner(g, w, h, U, dark, -10, h + 10, 380 * U);
      dotsCorner(g, w, h, U, dark, w + 10, h * 0.55, 300 * U);
    }
    // rampes de projecteurs (dessinées à part : elles passent par-dessus les faisceaux)
    const L = make();
    const bank = (cx: number, cy: number, cols: number, rows: number, tilt: number) => {
      const lg = L.g;
      lg.save();
      lg.translate(cx, cy);
      lg.rotate(tilt);
      const cell = 13 * U;
      lg.fillStyle = dark ? "#1d1d22" : "#6f7078";
      lg.fillRect((-cols * cell) / 2 - 3 * U, (-rows * cell) / 2 - 3 * U, cols * cell + 6 * U, rows * cell + 6 * U);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const px = (-cols * cell) / 2 + c * cell + cell / 2,
            py = (-rows * cell) / 2 + r * cell + cell / 2;
          lg.shadowColor = "rgba(255,255,255,1)";
          lg.shadowBlur = 9 * U;
          lg.fillStyle = "#ffffff";
          lg.beginPath();
          lg.arc(px, py, cell * 0.36, 0, Math.PI * 2);
          lg.fill();
        }
      lg.restore();
    };
    const cols = dark ? 4 : 5,
      rows = dark ? 2 : 3;
    bank(A.x - 6 * U, A.y - band, cols, rows, 0.28);
    bank(B.x + 6 * U, B.y - band, cols, rows, -0.22);
    lamps = L.cv;
    void H;
    return cv;
  };

  return {
    reset: () => {
      key = "";
    },
    step: ({ x, w, h, dark, bottom, dpr = 1 }: Ctx) => {
      t++;
      const k = `${w}x${h}x${dark}`;
      if (k !== key) {
        key = k;
        decor = paint(w, h, dark, Math.min(dpr, 1.5));
      }
      const { H, U, A, B, band } = geo(w, h);
      const ground = h - bottom;
      x.drawImage(decor!, 0, 0, w, h);

      // Brume qui dérive lentement (sous les faisceaux, qu'elle rend visibles)
      const mist = smokePuff(dark ? "150,150,160" : "255,255,255");
      for (const f of fog) {
        f.u += f.sp;
        if (f.u > 1.2) f.u = -0.2;
        if (f.u < -0.2) f.u = 1.2;
        f.ph += 0.004;
        const size = 420 * U * f.s;
        x.globalAlpha = dark ? 0.22 : 0.4;
        x.drawImage(mist, f.u * w - size / 2, H * f.v + Math.sin(f.ph) * 10 * U - size / 2, size, size * 0.6);
      }
      x.globalAlpha = 1;

      // Faisceaux : deux par rampe, qui balayent lentement et vacillent un peu
      x.save();
      x.globalCompositeOperation = dark ? "lighter" : "source-over";
      const beam = (sx: number, sy: number, ang: number, len: number, spread: number) => {
        const ex = sx + Math.cos(ang) * len,
          ey = sy + Math.sin(ang) * len;
        const nx = -Math.sin(ang),
          ny = Math.cos(ang);
        const g = x.createLinearGradient(sx, sy, ex, ey);
        const a0 = dark ? 0.55 : 0.95;
        g.addColorStop(0, `rgba(255,255,255,${a0})`);
        g.addColorStop(0.4, `rgba(235,238,245,${a0 * 0.45})`);
        g.addColorStop(1, "rgba(235,238,245,0)");
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(sx + nx * 6 * U, sy + ny * 6 * U);
        x.lineTo(ex + nx * len * spread, ey + ny * len * spread);
        x.lineTo(ex - nx * len * spread, ey - ny * len * spread);
        x.lineTo(sx - nx * 6 * U, sy - ny * 6 * U);
        x.closePath();
        x.fill();
      };
      const len = Math.hypot(w, h) * 0.75;
      for (let i = 0; i < 2; i++) {
        const sw = Math.sin(t * 0.0045 + i * 1.7) * 0.18,
          fl = 0.93 + Math.random() * 0.07;
        const a1 = 0.85 + i * 0.45 + sw,
          a2 = Math.PI - 0.85 - i * 0.45 - Math.sin(t * 0.004 + i * 2.3) * 0.18;
        // trois couches de plus en plus larges et pâles : bords du faisceau adoucis
        for (const [sp, al] of [
          [0.035, 0.5],
          [0.07, 0.3],
          [0.12, 0.18],
        ] as const) {
          x.globalAlpha = fl * al;
          beam(A.x, A.y - band, a1, len, sp);
          beam(B.x, B.y - band, a2, len, sp);
        }
      }
      x.restore();
      x.globalAlpha = 1;

      // Fumigènes rouges en bas (sombre)
      if (dark) {
        const red = smokePuff("225,20,35");
        for (const r of reds) {
          r.ph += 0.004;
          const size = 320 * U * r.s;
          x.globalAlpha = 0.85;
          x.drawImage(red, r.u * w * 0.85 - size / 2 + Math.sin(r.ph) * 25 * U, ground - h * 0.06 - r.v * h * 0.16 - size / 2 + Math.cos(r.ph * 0.8) * 10 * U, size, size * 0.8);
        }
        x.globalAlpha = 1;
      }

      // Halo des rampes, puis les rampes elles-mêmes, avec un léger scintillement
      x.save();
      x.globalCompositeOperation = dark ? "lighter" : "source-over";
      for (const p of [A, B]) {
        const r = 120 * U * (0.95 + Math.random() * 0.05);
        const g = x.createRadialGradient(p.x, p.y - band, 0, p.x, p.y - band, r);
        g.addColorStop(0, dark ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.9)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(p.x - r, p.y - band - r, r * 2, r * 2);
      }
      x.restore();
      x.globalAlpha = 0.9 + Math.random() * 0.1;
      x.drawImage(lamps!, 0, 0, w, h);
      x.globalAlpha = 1;
    },
  };
}

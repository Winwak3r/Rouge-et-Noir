// Thème animé « Soir de match » (thème sombre uniquement) : deux projecteurs en relief dans les coins du haut,
// trois drapeaux qui flottent au vent (Gwenn-ha-du, bannière rouge avec l'écusson du club, Kroaz Du),
// des cônes de lumière qui balayent un terrain vu de bas, éclairé seulement là où passe la lumière.

export type SoirCtx = {
  x: CanvasRenderingContext2D;
  w: number;
  h: number;
  dark: boolean;
  bottom: number; // hauteur cachée en bas (pied de page, menu du bas)
  top: number; // hauteur cachée en haut (en-tête du site)
  dpr: number;
};

const TAU = Math.PI * 2;
const HERM = "M0-6.5c.6 0 1 .5 1 1.1 0 .4-.2.7-.5.9h1.3c.5 0 .9.4.9.9s-.4.9-.9.9H.8L2.6 6.5 1 5.6 0 7.5-1 5.6-2.6 6.5-.8 2.6h-1c-.5 0-.9-.4-.9-.9s.4-.9.9-.9h1.3c-.3-.2-.5-.5-.5-.9 0-.6.4-1.1 1-1.1z";
const LIGHT: [number, number, number] = [255, 240, 205];

export function soirDeMatch(logoUrl?: string) {
  let t = 120;
  let herm: Path2D | null = null;
  let logo: HTMLImageElement | null = null;
  if (logoUrl && typeof Image !== "undefined") {
    logo = new Image();
    logo.src = logoUrl;
  }
  const dust = Array.from({ length: 140 }, () => ({ u: Math.random(), v: Math.random(), s: Math.random() * 0.0015 + 0.0004, p: Math.random() * 6, k: Math.random() < 0.5 ? 0 : 1 }));
  // Calques préparés à l'avance (terrain sombre / éclairé, drapeaux à plat), refaits si la taille change
  let key = "";
  let dimPitch: HTMLCanvasElement | null = null;
  let brightPitch: HTMLCanvasElement | null = null;
  let litLayer: HTMLCanvasElement | null = null;
  let flagCanvases: HTMLCanvasElement[] = [];
  let logoReady = false;

  const make = (w: number, h: number, dpr: number) => {
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    const g = cv.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { cv, g };
  };

  return {
    reset: () => {
      key = "";
    },
    step: (c: SoirCtx) => {
      const { x, w, h, dark, bottom, top, dpr } = c;
      t++;
      if (!dark) return; // thème clair : le fond habituel du site reste affiché
      herm ??= new Path2D(HERM);
      const ground = h - bottom;
      const S = Math.min(1, w / 560); // projecteurs et drapeaux réduits sur téléphone
      const TOP = top + 10;
      const LW = 64 * S,
        LH = 34 * S;
      const avail = ground - TOP;
      const HZ = TOP + avail * 0.42,
        CAM = 7,
        FAR = 64;
      const F = ((TOP + avail * 0.5 - HZ) * FAR) / CAM;
      const Y0 = HZ + (F * CAM) / FAR;
      const P = (X: number, Z: number): [number, number] => [w / 2 + (F * X) / Z, HZ + (F * CAM) / Z];

      // Terrain (sombre et éclairé), refait seulement quand la taille change
      const k2 = `${w}x${h}x${Math.round(top)}x${Math.round(bottom)}x${logoReady}`;
      if (k2 !== key) {
        key = k2;
        const draw = (g: CanvasRenderingContext2D, bright: boolean) => {
          const grass = bright ? ["#2f6b35", "#28602e"] : ["#0d1a10", "#0b170e"];
          g.save();
          g.beginPath();
          g.rect(0, Y0, w, ground - Y0);
          g.clip();
          g.fillStyle = grass[0];
          g.fillRect(0, Y0, w, ground - Y0);
          g.fillStyle = grass[1];
          const Sx = 6;
          for (let k = -40; k < 40; k += 2) {
            const q = [P(k * Sx, FAR), P(k * Sx + Sx, FAR), P(k * Sx + Sx, 3), P(k * Sx, 3)];
            g.beginPath();
            q.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
            g.closePath();
            g.fill();
          }
          g.strokeStyle = bright ? "#f2f2f2" : "#1c2b20";
          g.lineCap = "round";
          g.lineWidth = bright ? 1.6 : 1.2;
          g.beginPath();
          g.moveTo(...P(-300, FAR));
          g.lineTo(...P(300, FAR));
          g.stroke();
          g.lineWidth = bright ? 2 : 1.5;
          g.beginPath();
          g.moveTo(...P(0, FAR));
          g.lineTo(...P(0, 3));
          g.stroke();
          g.beginPath();
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * TAU;
            const p = P(9.15 * Math.cos(a), FAR - 34 + 9.15 * Math.sin(a));
            if (i) g.lineTo(...p);
            else g.moveTo(...p);
          }
          g.stroke();
          g.restore();
        };
        const d = make(w, h, dpr);
        draw(d.g, false);
        dimPitch = d.cv;
        const b = make(w, h, dpr);
        draw(b.g, true);
        brightPitch = b.cv;
        litLayer = make(w, h, dpr).cv;
        // Drapeaux à plat (dessinés une fois)
        const fw = 96 * S,
          fh = fw * 0.62,
          bw = fw * 0.66,
          bh = fw * 0.98;
        const gw = make(fw, fh, dpr),
          bn = make(bw, bh, dpr),
          kd = make(fw, fh, dpr);
        {
          const g = gw.g,
            sh = fh / 9,
            cw = fw * 0.44,
            ch = sh * 5;
          g.fillStyle = "#ffffff";
          g.fillRect(0, 0, fw, fh);
          g.fillStyle = "#111111";
          for (let i = 0; i < 9; i += 2) {
            const left = i < 5 ? cw : 0;
            g.fillRect(left, i * sh, fw - left, sh);
          }
          [4, 3, 4].forEach((n, ri) => {
            for (let k = 0; k < n; k++) {
              g.save();
              g.translate((cw / n) * (k + 0.5), ch * (0.2 + ri * 0.31));
              g.scale(sh * 0.11, sh * 0.11);
              g.fill(herm!);
              g.restore();
            }
          });
        }
        {
          const g = bn.g;
          g.fillStyle = "#e1001a";
          g.fillRect(0, 0, bw, bh);
          if (logo && logoReady) {
            const s = Math.min(bw * 0.72, bh * 0.72);
            const r = logo.naturalWidth / (logo.naturalHeight || 1);
            const lw = r >= 1 ? s : s * r,
              lh = r >= 1 ? s / r : s;
            g.drawImage(logo, (bw - lw) / 2, (bh - lh) / 2, lw, lh);
          }
        }
        {
          const g = kd.g;
          g.fillStyle = "#ffffff";
          g.fillRect(0, 0, fw, fh);
          g.fillStyle = "#111111";
          g.fillRect(fw * 0.42, 0, fw * 0.16, fh);
          g.fillRect(0, fh * 0.42, fw, fh * 0.16);
        }
        flagCanvases = [gw.cv, bn.cv, kd.cv];
      }
      if (logo && !logoReady && logo.complete && logo.naturalWidth) {
        logoReady = true; // l'écusson est arrivé : la bannière sera redessinée à la prochaine image
      }

      const l1 = 16 * S + LW / 2,
        l2 = w - 16 * S - LW / 2,
        ly = TOP + LH / 2;
      const spot = (k: number) => {
        const sgn = k ? 1 : -1,
          s = Math.sin(t * 0.006 + k * 2.2);
        const gx = w / 2 + sgn * w * (0.08 + 0.22 * (0.5 + 0.5 * s));
        const gy = Y0 + (ground - Y0) * (0.45 + 0.25 * Math.cos(t * 0.004 + k * 2.2));
        const persp = (gy - HZ) / (ground - HZ);
        const rx = (60 + 90 * persp) * Math.max(0.6, S);
        return { gx, gy, rx, ry: rx * 0.3 };
      };
      const spots = [spot(0), spot(1)];

      // 1. terrain dans la pénombre, puis la partie éclairée par les taches de lumière
      x.drawImage(dimPitch!, 0, 0, w, h);
      const lg = litLayer!.getContext("2d")!;
      lg.setTransform(1, 0, 0, 1, 0, 0);
      lg.globalCompositeOperation = "source-over";
      lg.clearRect(0, 0, litLayer!.width, litLayer!.height);
      lg.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const { gx, gy, rx, ry } of spots) {
        const g = lg.createRadialGradient(gx, gy, 0, gx, gy, rx);
        g.addColorStop(0, "rgba(0,0,0,0.95)");
        g.addColorStop(0.7, "rgba(0,0,0,0.55)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        lg.save();
        lg.translate(gx, gy);
        lg.scale(1, ry / rx);
        lg.translate(-gx, -gy);
        lg.fillStyle = g;
        lg.beginPath();
        lg.arc(gx, gy, rx, 0, TAU);
        lg.fill();
        lg.restore();
      }
      lg.setTransform(1, 0, 0, 1, 0, 0);
      lg.globalCompositeOperation = "source-in";
      lg.drawImage(brightPitch!, 0, 0);
      x.drawImage(litLayer!, 0, 0, w, h);

      // 2. cônes de lumière
      const [R, G, B] = LIGHT;
      const cone = (sx: number, sy: number, k: number) => {
        const { gx, gy, rx, ry } = spots[k];
        const ang = Math.atan2(gy - sy, gx - sx),
          nx = -Math.sin(ang),
          ny = Math.cos(ang);
        let aMin = 0,
          aMax = 0,
          mn = 1e9,
          mxv = -1e9;
        for (let i = 0; i < 180; i++) {
          const a = (i / 180) * TAU,
            px = gx + rx * Math.cos(a),
            py = gy + ry * Math.sin(a),
            cr = nx * (px - sx) + ny * (py - sy);
          if (cr < mn) {
            mn = cr;
            aMin = a;
          }
          if (cr > mxv) {
            mxv = cr;
            aMax = a;
          }
        }
        const E = (a: number): [number, number] => [gx + rx * Math.cos(a), gy + ry * Math.sin(a)];
        const span = (((aMax - aMin) % TAU) + TAU) % TAU;
        const mA = E(aMin + span / 2),
          mB = E(aMin + span / 2 + Math.PI);
        const far = Math.hypot(mA[0] - sx, mA[1] - sy) >= Math.hypot(mB[0] - sx, mB[1] - sy);
        const arc: [number, number][] = [];
        for (let i = 0; i <= 40; i++) arc.push(far ? E(aMin + (span * i) / 40) : E(aMin - ((TAU - span) * i) / 40));
        const p1 = E(aMin),
          p2 = E(aMax),
          half = LW * 0.28;
        const a1: [number, number] = [sx - nx * half, sy - ny * half],
          a2: [number, number] = [sx + nx * half, sy + ny * half];
        x.save();
        x.globalCompositeOperation = "lighter";
        x.beginPath();
        x.moveTo(...a1);
        arc.forEach((p) => x.lineTo(...p));
        x.lineTo(...a2);
        x.closePath();
        const across = x.createLinearGradient(p1[0], p1[1], p2[0], p2[1]);
        across.addColorStop(0, `rgba(${R},${G},${B},0.03)`);
        across.addColorStop(0.15, `rgba(${R},${G},${B},0.09)`);
        across.addColorStop(0.5, `rgba(${R},${G},${B},0.17)`);
        across.addColorStop(0.85, `rgba(${R},${G},${B},0.09)`);
        across.addColorStop(1, `rgba(${R},${G},${B},0.03)`);
        x.fillStyle = across;
        x.fill();
        const along = x.createLinearGradient(sx, sy, gx, gy);
        along.addColorStop(0, `rgba(${R},${G},${B},0)`);
        along.addColorStop(0.08, `rgba(${R},${G},${B},0.16)`);
        along.addColorStop(1, `rgba(${R},${G},${B},0.02)`);
        x.fillStyle = along;
        x.fill();
        const g2 = x.createRadialGradient(gx, gy, 0, gx, gy, rx);
        g2.addColorStop(0, `rgba(${R},${G},${B},0.22)`);
        g2.addColorStop(1, `rgba(${R},${G},${B},0)`);
        x.save();
        x.translate(gx, gy);
        x.scale(1, ry / rx);
        x.translate(-gx, -gy);
        x.fillStyle = g2;
        x.beginPath();
        x.arc(gx, gy, rx, 0, TAU);
        x.fill();
        x.restore();
        const wEnd = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) / 2;
        for (const d of dust) {
          if (d.k !== k) continue;
          d.v += d.s;
          if (d.v > 1) d.v = 0;
          d.p += 0.02;
          const tt = 0.08 + d.v * 0.85,
            cxp = sx + (gx - sx) * tt,
            cyp = sy + (gy - sy) * tt,
            wid = half + (wEnd - half) * tt;
          const off = (d.u - 0.5) * 2 * wid * 0.9 + Math.sin(d.p) * 2;
          const fade = Math.sin(d.v * Math.PI) * (1 - Math.abs(d.u - 0.5) * 1.5);
          if (fade <= 0) continue;
          x.fillStyle = `rgba(${R},${G},${B},${0.55 * fade})`;
          x.beginPath();
          x.arc(cxp + nx * off, cyp + ny * off, 0.9, 0, TAU);
          x.fill();
        }
        x.restore();
      };
      cone(l1, ly + LH / 2 - 4 * S, 0);
      cone(l2, ly + LH / 2 - 4 * S, 1);

      // 3. drapeaux au vent : tissu découpé en cellules, rafales irrégulières, ondes et plis
      const fw = 96 * S,
        fh = fw * 0.62,
        bw = fw * 0.66,
        bh = fw * 0.98,
        cx = w / 2,
        gap = Math.min(115 * S, w * 0.21);
      const wind = (tt: number, ph: number) =>
        Math.max(0.15, 0.55 + 0.25 * Math.sin(tt * 0.011 + ph) + 0.15 * Math.sin(tt * 0.027 + ph * 2.3) + 0.08 * Math.sin(tt * 0.063 + ph * 0.7));
      const flag = (cv: HTMLCanvasElement, X0: number, Yy: number, W0: number, H0: number, ph: number) => {
        x.fillStyle = "#2a2a2a";
        x.fillRect(X0 - 3, Yy - 3, W0 + 6, 3);
        const CW = 4,
          CH = 4,
          nxc = Math.ceil(W0 / CW),
          nyc = Math.ceil(H0 / CH);
        for (let j = 0; j < nyc; j++) {
          const v = (j + 0.5) / nyc,
            gust = wind(t - v * 25, ph);
          for (let i = 0; i < nxc; i++) {
            const u = (i + 0.5) / nxc,
              phase = u * 5.5 + v * 3.2 - t * 0.075 + ph;
            const dx = v * v * gust * 5 * S + Math.sin(phase) * 1.4 * v * gust * S;
            const dy = (-v * v * gust * 1.6 + Math.sin(phase * 0.8 + 1) * 0.9 * v * gust) * S;
            const shade = Math.cos(phase) * 0.16 * v * gust;
            const sx = i * CW,
              sy = j * CH,
              sw = Math.min(CW, W0 - sx),
              sh = Math.min(CH, H0 - sy);
            x.drawImage(cv, sx * dpr, sy * dpr, sw * dpr, sh * dpr, X0 + sx + dx, Yy + sy + dy, sw + 0.6, sh + 0.6);
            if (shade) {
              x.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * 0.8})` : `rgba(0,0,0,${-shade})`;
              x.fillRect(X0 + sx + dx, Yy + sy + dy, sw + 0.6, sh + 0.6);
            }
          }
        }
      };
      x.globalCompositeOperation = "source-over";
      flag(flagCanvases[0], cx - gap - fw / 2 - bw / 2, TOP + 3, fw, fh, 0);
      flag(flagCanvases[1], cx - bw / 2, TOP + 3, bw, bh, 1.9);
      flag(flagCanvases[2], cx + gap + bw / 2 - fw / 2, TOP + 3, fw, fh, 3.4);

      // 4. projecteurs en relief
      const lamp = (lcx: number, side: number) => {
        const X0 = lcx - LW / 2,
          Y = TOP,
          DEPTH = 9 * S;
        const metal = ["#3a3a3a", "#2a2a2a", "#151515", "#4a4a4a"];
        x.fillStyle = metal[2];
        x.fillRect(lcx - 3 * S, top, 6 * S, Y - top + 4);
        const dx = side * DEPTH,
          dy = -DEPTH * 0.55;
        x.beginPath();
        if (side < 0) {
          x.moveTo(X0, Y);
          x.lineTo(X0 + dx, Y + dy);
          x.lineTo(X0 + dx, Y + LH + dy);
          x.lineTo(X0, Y + LH);
        } else {
          x.moveTo(X0 + LW, Y);
          x.lineTo(X0 + LW + dx, Y + dy);
          x.lineTo(X0 + LW + dx, Y + LH + dy);
          x.lineTo(X0 + LW, Y + LH);
        }
        x.closePath();
        x.fill();
        const tg = x.createLinearGradient(0, Y + dy, 0, Y);
        tg.addColorStop(0, metal[3]);
        tg.addColorStop(1, metal[0]);
        x.fillStyle = tg;
        x.beginPath();
        x.moveTo(X0, Y);
        x.lineTo(X0 + dx, Y + dy);
        x.lineTo(X0 + LW + dx, Y + dy);
        x.lineTo(X0 + LW, Y);
        x.closePath();
        x.fill();
        const fg = x.createLinearGradient(0, Y, 0, Y + LH);
        fg.addColorStop(0, metal[0]);
        fg.addColorStop(1, metal[1]);
        x.fillStyle = fg;
        x.fillRect(X0, Y, LW, LH);
        x.strokeStyle = metal[2];
        x.lineWidth = 1;
        x.strokeRect(X0 + 0.5, Y + 0.5, LW - 1, LH - 1);
        for (let row = 0; row < 2; row++)
          for (let i = 0; i < 5; i++) {
            const qx = X0 + (8 + i * 12) * S,
              qy = Y + (11 + row * 13) * S,
              r = 5.2 * S;
            const cup = x.createRadialGradient(qx - 1.2 * S, qy - 1.2 * S, 0.5, qx, qy, r);
            cup.addColorStop(0, "#fff8e6");
            cup.addColorStop(0.45, "#b8ab88");
            cup.addColorStop(1, "#1a1a1a");
            x.fillStyle = cup;
            x.beginPath();
            x.arc(qx, qy, r, 0, TAU);
            x.fill();
            const halo = x.createRadialGradient(qx, qy, 0, qx, qy, 7 * S);
            halo.addColorStop(0, `rgba(${R},${G},${B},0.55)`);
            halo.addColorStop(1, `rgba(${R},${G},${B},0)`);
            x.save();
            x.beginPath();
            x.rect(X0, Y, LW, LH);
            x.clip();
            x.globalCompositeOperation = "lighter";
            x.fillStyle = halo;
            x.beginPath();
            x.arc(qx, qy, 7 * S, 0, TAU);
            x.fill();
            x.restore();
            x.fillStyle = "#ffffff";
            x.beginPath();
            x.arc(qx, qy, 1.8 * S, 0, TAU);
            x.fill();
          }
      };
      lamp(l1, -1);
      lamp(l2, 1);
    },
  };
}

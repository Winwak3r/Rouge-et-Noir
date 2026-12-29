// Décor du thème « Neige de Noël » : un sapin décoré dans un coin du bas (guirlande qui scintille, étoile qui brille)
// et des bonnets de Père Noël posés sur le coin de une ou deux tuiles du site.

const TAU = Math.PI * 2;

/** Sapin sans ses lumières, dessiné une fois par taille et par thème */
function paintTree(H: number, dark: boolean, dpr: number) {
  const W = H * 0.66;
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(W * dpr);
  cv.height = Math.ceil(H * dpr);
  const g = cv.getContext("2d")!;
  g.scale(dpr, dpr);
  const cx = W / 2;
  // tronc
  g.fillStyle = dark ? "#3b2414" : "#6b4223";
  g.fillRect(cx - H * 0.045, H * 0.86, H * 0.09, H * 0.14);
  // quatre étages de branches, du bas vers le haut
  const tiers = [
    { y: 0.88, w: 0.98, h: 0.34 },
    { y: 0.68, w: 0.8, h: 0.3 },
    { y: 0.5, w: 0.62, h: 0.27 },
    { y: 0.33, w: 0.44, h: 0.25 },
  ];
  const green = dark ? ["#0f3d22", "#14532d", "#0a2e19"] : ["#1f7a3e", "#2a8f4b", "#18643a"];
  for (const tr of tiers) {
    const by = H * tr.y,
      ty = by - H * tr.h,
      hw = (W * tr.w) / 2;
    const grad = g.createLinearGradient(cx - hw, 0, cx + hw, 0);
    grad.addColorStop(0, green[2]);
    grad.addColorStop(0.45, green[1]);
    grad.addColorStop(1, green[0]);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(cx, ty);
    // bord bas festonné (pointes de branches)
    g.lineTo(cx + hw, by);
    const n = 7;
    for (let i = n; i >= 0; i--) {
      const px = cx - hw + (2 * hw * i) / n;
      g.quadraticCurveTo(px + hw / n, by + H * 0.02, px, by);
    }
    g.closePath();
    g.fill();
    // neige posée sur l'étage
    g.fillStyle = dark ? "rgba(238,242,246,0.9)" : "rgba(255,255,255,0.95)";
    g.beginPath();
    g.moveTo(cx, ty);
    g.lineTo(cx + hw * 0.32, ty + H * tr.h * 0.32);
    g.quadraticCurveTo(cx + hw * 0.15, ty + H * tr.h * 0.38, cx, ty + H * tr.h * 0.3);
    g.quadraticCurveTo(cx - hw * 0.2, ty + H * tr.h * 0.4, cx - hw * 0.36, ty + H * tr.h * 0.34);
    g.closePath();
    g.fill();
  }
  // boules
  const balls: [number, number, string][] = [
    [-0.2, 0.8, "#e1001a"],
    [0.22, 0.76, "#d4a017"],
    [0.02, 0.62, "#e1001a"],
    [-0.14, 0.45, "#d4a017"],
    [0.13, 0.5, "#c0c6cf"],
    [0.32, 0.86, "#c0c6cf"],
    [-0.34, 0.88, "#d4a017"],
    [0.04, 0.3, "#e1001a"],
  ];
  for (const [bx, by, c] of balls) {
    const x = cx + bx * W,
      y = by * H,
      r = H * 0.022;
    const grd = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(0.3, c);
    grd.addColorStop(1, "#00000088");
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  return cv;
}

export function christmasTree() {
  let key = "";
  let img: HTMLCanvasElement | null = null;
  // guirlande : positions relatives (en spirale sur les étages)
  const lights: { u: number; v: number; c: string; ph: number }[] = [];
  const cols = ["#ffd54a", "#ff3b3b", "#ffffff", "#6ec6ff"];
  for (let i = 0; i < 34; i++) {
    const v = 0.2 + (i / 34) * 0.68;
    const spread = 0.08 + (v - 0.2) * 0.62;
    lights.push({ u: Math.sin(i * 1.9) * spread, v, c: cols[i % cols.length], ph: Math.random() * TAU });
  }
  return (x: CanvasRenderingContext2D, w: number, ground: number, dark: boolean, t: number, dpr = 1) => {
    const H = Math.max(120, Math.min(360, ground * 0.42, w * 0.5));
    const W = H * 0.66;
    const k = `${Math.round(H)}x${dark}`;
    if (k !== key) {
      key = k;
      img = paintTree(H, dark, Math.min(2, dpr));
    }
    const left = w - W - Math.max(8, w * 0.03),
      top = ground - H;
    x.drawImage(img!, left, top, W, H);
    // lumières qui scintillent
    x.save();
    x.globalCompositeOperation = dark ? "lighter" : "source-over";
    for (const l of lights) {
      const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.06 + l.ph));
      const px = left + W / 2 + l.u * W,
        py = top + l.v * H,
        r = Math.max(1.6, H * 0.008);
      const g = x.createRadialGradient(px, py, 0, px, py, r * 2.6);
      g.addColorStop(0, l.c + "cc");
      g.addColorStop(1, l.c + "00");
      x.globalAlpha = a * (dark ? 1 : 0.7);
      x.fillStyle = g;
      x.beginPath();
      x.arc(px, py, r * 2.6, 0, TAU);
      x.fill();
      x.globalAlpha = Math.min(1, a + 0.2);
      x.fillStyle = l.c;
      x.beginPath();
      x.arc(px, py, r * 0.75, 0, TAU);
      x.fill();
    }
    // étoile au sommet
    const sx = left + W / 2,
      sy = top + H * 0.07,
      R = H * 0.055;
    x.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.03) ** 2;
    const halo = x.createRadialGradient(sx, sy, 0, sx, sy, R * 3);
    halo.addColorStop(0, "rgba(255,220,100,0.8)");
    halo.addColorStop(1, "rgba(255,220,100,0)");
    x.fillStyle = halo;
    x.beginPath();
    x.arc(sx, sy, R * 3, 0, TAU);
    x.fill();
    x.restore();
    x.fillStyle = "#ffd23f";
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? R * 0.45 : R;
      const px = sx + Math.cos(a) * r,
        py = sy + Math.sin(a) * r;
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    }
    x.closePath();
    x.fill();
  };
}

/** Bonnet de Père Noël posé sur un coin (side -1 : coin gauche, 1 : coin droit), pointe qui retombe vers
 *  l'extérieur et se balance un peu */
export function drawHat(x: CanvasRenderingContext2D, cx: number, baseY: number, size: number, side: number, t: number) {
  const sway = Math.sin(t * 0.03 + cx * 0.01) * 0.05;
  const s = size;
  x.save();
  x.translate(cx, baseY);
  x.rotate(side * 0.22);
  x.scale(side, 1); // dessiné pointe vers la droite, retourné pour le coin gauche
  // ombre douce sur la tuile
  x.fillStyle = "rgba(0,0,0,0.2)";
  x.beginPath();
  x.ellipse(0, 1, s * 0.55, s * 0.07, 0, 0, TAU);
  x.fill();
  // corps rouge : monte puis retombe sur le côté
  const tipX = s * (0.78 + sway),
    tipY = -s * (0.52 - sway);
  const g = x.createLinearGradient(-s * 0.5, -s, s * 0.6, 0);
  g.addColorStop(0, "#ff2a3c");
  g.addColorStop(0.55, "#d10018");
  g.addColorStop(1, "#8f0014");
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(-s * 0.46, -s * 0.12);
  x.bezierCurveTo(-s * 0.42, -s * 0.7, -s * 0.05, -s * 1.02, s * 0.35, -s * 0.95);
  x.bezierCurveTo(s * 0.62, -s * 0.9, tipX + s * 0.04, tipY - s * 0.2, tipX, tipY);
  x.bezierCurveTo(tipX - s * 0.12, tipY - s * 0.12, s * 0.4, -s * 0.72, s * 0.3, -s * 0.62);
  x.bezierCurveTo(s * 0.42, -s * 0.45, s * 0.46, -s * 0.3, s * 0.46, -s * 0.12);
  x.closePath();
  x.fill();
  // pli d'ombre
  x.strokeStyle = "rgba(90,0,10,0.35)";
  x.lineWidth = s * 0.04;
  x.beginPath();
  x.moveTo(s * 0.05, -s * 0.85);
  x.quadraticCurveTo(s * 0.25, -s * 0.6, s * 0.2, -s * 0.2);
  x.stroke();
  // bande de fourrure
  const fur = x.createLinearGradient(0, -s * 0.28, 0, 0);
  fur.addColorStop(0, "#ffffff");
  fur.addColorStop(1, "#d8dde3");
  x.fillStyle = fur;
  x.beginPath();
  x.roundRect(-s * 0.56, -s * 0.27, s * 1.12, s * 0.28, s * 0.14);
  x.fill();
  // pompon au bout de la pointe
  const pg = x.createRadialGradient(tipX - s * 0.04, tipY - s * 0.04, 0, tipX, tipY, s * 0.15);
  pg.addColorStop(0, "#ffffff");
  pg.addColorStop(1, "#cfd5dc");
  x.fillStyle = pg;
  x.beginPath();
  x.arc(tipX, tipY + s * 0.04, s * 0.14, 0, TAU);
  x.fill();
  x.restore();
}

// Décor du thème « Neige de Noël » : quelques étoiles lumineuses dans le ciel
// et des bonnets de Père Noël posés sur le coin de une ou deux tuiles du site.

const TAU = Math.PI * 2;

/** Étoile à cinq branches avec son halo doré */
function star(x: CanvasRenderingContext2D, sx: number, sy: number, R: number, glow: number) {
  x.save();
  x.globalCompositeOperation = "lighter";
  x.globalAlpha = glow;
  const halo = x.createRadialGradient(sx, sy, 0, sx, sy, R * 3);
  halo.addColorStop(0, "rgba(255,220,100,0.8)");
  halo.addColorStop(1, "rgba(255,220,100,0)");
  x.fillStyle = halo;
  x.beginPath();
  x.arc(sx, sy, R * 3, 0, TAU);
  x.fill();
  x.restore();
  x.save();
  x.globalAlpha = 0.55 + 0.45 * glow;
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
  x.restore();
}

/** Quelques étoiles lumineuses et discrètes dans le haut du ciel, qui brillent doucement chacune à son rythme */
export function skyStars() {
  const list = Array.from({ length: 6 }, (_, i) => ({
    u: (i + 0.15 + Math.random() * 0.7) / 6,
    v: 0.08 + Math.random() * 0.34,
    r: 3.5 + Math.random() * 3,
    ph: Math.random() * TAU,
    sp: 0.012 + Math.random() * 0.018,
  }));
  return (x: CanvasRenderingContext2D, w: number, ground: number, dark: boolean, t: number) => {
    const k = Math.max(0.8, Math.min(1.3, w / 1000));
    for (const s of list) {
      const glow = 0.35 + 0.65 * Math.sin(t * s.sp + s.ph) ** 2;
      star(x, s.u * w, s.v * ground, s.r * k, dark ? glow : glow * 0.8);
    }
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

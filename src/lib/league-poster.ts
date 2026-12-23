/**
 * Affiche d'invitation d'une ligue (format A4 paysage), dessinée dans le navigateur puis enregistrée en PDF.
 * - À droite : pelouse rayée avec tracés blancs, image de la ligue et QR code pour la rejoindre.
 * - À gauche : fond Rouge & Noir (rouge vers noir), logo, nom de la ligue, description, message d'invitation
 *   et récompenses.
 * Aucune bibliothèque : le PDF ne contient qu'une image JPEG pleine page.
 */

export interface PosterData {
  name: string;
  description: string | null;
  /** Image de la ligue (même origine), ou null : initiales sur une couleur */
  imageSrc: string | null;
  /** QR code (data URL PNG) du lien d'invitation */
  qrSrc: string;
  inviteCode: string;
  /** Adresse du site affichée en bas, ex. « www.rougeetnoir-pronostics.fr » */
  site: string;
  /** Logo Rouge & Noir pour fond sombre */
  logoSrc: string;
  rewards: { ranks: string[]; last: string } | null;
  /** Polices du site (familles CSS) */
  displayFont: string;
  textFont: string;
}

export const POSTER_W = 2970; // A4 paysage à ~254 ppp
export const POSTER_H = 2100;

const MEDALS: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };
const ROUGE = "#e1001a";

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => res(i);
    i.onerror = () => rej(new Error(`Image introuvable : ${src}`));
    i.src = src;
  });
}

// ─── Couleurs ───


const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h.toFixed(1)}, ${(s * 100).toFixed(1)}%, ${(l * 100).toFixed(1)}%, ${a})`;



/** Suite de nombres pseudo-aléatoires reproductible (même déchirure à chaque affiche) */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Teinte stable tirée du nom (ligues sans image) */
function hueOfName(name: string) {
  let x = 0;
  for (const ch of name) x = (x * 31 + ch.charCodeAt(0)) % 360;
  return x;
}

// ─── Texte ───

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width <= maxW || !cur) cur = t;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && g.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last.replace(/[\s,;:.]+$/, "")}…`;
    return kept;
  }
  return lines;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Texte avec espacement des lettres (Canvas n'en gère pas partout) */
function spaced(g: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  let cx = x;
  for (const ch of text) {
    g.fillText(ch, cx, y);
    cx += g.measureText(ch).width + spacing;
  }
  return cx - spacing;
}

// ─── Dessin ───

export async function drawLeaguePoster(canvas: HTMLCanvasElement, d: PosterData) {
  const W = POSTER_W;
  const H = POSTER_H;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Dessin impossible dans ce navigateur.");

  const [img, qr, logo] = await Promise.all([
    d.imageSrc ? loadImage(d.imageSrc).catch(() => null) : Promise.resolve(null),
    loadImage(d.qrSrc),
    loadImage(d.logoSrc).catch(() => null),
  ]);

  // Couleur de la ligue : dominante de son image, sinon teinte tirée du nom
  // Partie texte aux couleurs Rouge & Noir ; ligue sans image : initiales sur une couleur tirée de son nom
  const hue = hueOfName(d.name);
  const fg = "#ffffff";
  const fgSoft = "rgba(255,255,255,0.85)";
  const chip = "rgba(255,255,255,0.92)";
  const chipText = "#222222";

  // Bord oblique entre la partie Rouge & Noir (à gauche) et la pelouse (à droite)
  const SPLIT_TOP = W - 1240;
  const SPLIT_BOT = W - 1080;

  // ── Pelouse (toute la page, recouverte à droite) : bandes de tonte + lumière de stade
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? "#2d8a3c" : "#33994a";
    g.fillRect((i * W) / 14, 0, W / 14 + 1, H);
  }
  const light = g.createRadialGradient(W - 560, 380, 80, W - 560, 380, 1500);
  light.addColorStop(0, "rgba(255,255,255,0.16)");
  light.addColorStop(1, "rgba(0,0,0,0.38)");
  g.fillStyle = light;
  g.fillRect(0, 0, W, H);
  // Tracés blancs : rond central coupé par le bord, ligne médiane et cadre du terrain
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 9;
  g.beginPath();
  g.arc(SPLIT_TOP - 40, H / 2, 380, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(SPLIT_TOP - 40, 0);
  g.lineTo(SPLIT_TOP - 40, H);
  g.stroke();
  g.strokeRect(-20, 60, W - 40, H - 120);
  // Surface de réparation contre la ligne de but de droite (proportions réelles : 40,3 m × 16,5 m),
  // avec la surface de but, le point de penalty et l'arc ; dessinée sous la photo et le QR code
  {
    const m = 26; // pixels par mètre
    const goalX = W - 60;
    const cy = H / 2;
    g.strokeRect(goalX - 16.5 * m, cy - 20.15 * m, 16.5 * m, 40.3 * m);
    g.strokeRect(goalX - 5.5 * m, cy - 9.16 * m, 5.5 * m, 18.32 * m);
    g.beginPath();
    g.arc(goalX - 11 * m, cy, 9.15 * m, Math.PI - 0.92, Math.PI + 0.92);
    g.stroke();
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.beginPath();
    g.arc(goalX - 11 * m, cy, 9, 0, Math.PI * 2);
    g.fill();
  }

  // ── Bord en papier déchiré : c'est la pelouse qui est déchirée et posée par-dessus la partie Rouge & Noir.
  // Sa tranche blanche est côté rouge et noir, et elle y projette son ombre.
  const rand = seeded(20261222);
  const baseX = (yy: number) => SPLIT_TOP + ((SPLIT_BOT - SPLIT_TOP) * yy) / H;
  const tear: [number, number][] = []; // bord de la pelouse (le gazon commence ici)
  const fiber: [number, number][] = []; // bord extérieur de la tranche blanche, côté rouge et noir
  for (let yy = -30, k = 0; yy <= H + 30; yy += 14, k++) {
    const wave = Math.sin(yy / 97) * 9 + Math.sin(yy / 41 + 1.3) * 5; // ondulation lente
    const x = baseX(yy) + wave + (rand() - 0.5) * 18;
    tear.push([x, yy]);
    // tranche blanche plus ou moins large, déchiquetée finement
    fiber.push([x - 12 - rand() * 18 - (k % 3 === 0 ? rand() * 12 : 0), yy + (rand() - 0.5) * 6]);
  }
  const leftOf = (pts: [number, number][]) => {
    g.beginPath();
    g.moveTo(0, -30);
    for (const [x, yy] of pts) g.lineTo(x, yy);
    g.lineTo(0, H + 30);
    g.closePath();
  };

  // ── Partie Rouge & Noir (à gauche, sous la pelouse déchirée)
  g.save();
  leftOf(tear);
  g.clip();
  const bg = g.createLinearGradient(0, 0, SPLIT_BOT, H);
  bg.addColorStop(0, "#a3001a"); // rouge Rouge & Noir…
  bg.addColorStop(0.5, "#4a000c");
  bg.addColorStop(1, "#0b0b0b"); // …vers le noir
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // rayures diagonales discrètes (esprit maillot)
  g.strokeStyle = "rgba(255,255,255,0.05)";
  g.lineWidth = 70;
  for (let x = -H; x < SPLIT_BOT + H; x += 220) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + H * 0.6, H);
    g.stroke();
  }
  // hermines bretonnes transparentes, en quinconce (même dessin que le fond d'écran du site)
  const ermine = [
    "M0 0C1.8 2.2 2.6 3.6 2.6 4.6A2.6 2.2 0 0 1 -2.6 4.6C-2.6 3.6 -1.8 2.2 0 0Z",
    "M-1.5 8.2C-3.5 5.8 -9.3 5.9 -9.3 8.2C-9.3 10.5 -3.5 10.6 -1.5 8.2Z",
    "M1.5 8.2C3.5 5.8 9.3 5.9 9.3 8.2C9.3 10.5 3.5 10.6 1.5 8.2Z",
    "M0 9L1.5 10.7L0 12.4L-1.5 10.7Z",
    "M0 10.6L7.5 24.5C6.8 26.8 2.4 29.4 0 30.8C-2.4 29.4 -6.8 26.8 -7.5 24.5Z",
  ].map((d) => new Path2D(d));
  g.fillStyle = "rgba(255,255,255,0.07)";
  const EK = 3.4; // taille des hermines
  const TW = 180 * EK * 0.75;
  const TH = 130 * EK * 0.75;
  for (let ty = -TH; ty < H + TH; ty += TH) {
    for (let tx = -TW; tx < SPLIT_TOP + TW; tx += TW) {
      for (const [ox, oy] of [
        [0.22, 0.06],
        [0.72, 0.56],
      ]) {
        g.save();
        g.translate(tx + ox * TW, ty + oy * TH);
        g.scale(EK, EK);
        for (const p of ermine) g.fill(p);
        g.restore();
      }
    }
  }
  g.restore();

  // Ombre de la pelouse déchirée, projetée sur la partie Rouge & Noir (seulement de ce côté)
  g.save();
  leftOf(fiber);
  g.clip();
  g.beginPath();
  g.moveTo(W + 100, -30);
  for (const [x, yy] of fiber) g.lineTo(x, yy);
  g.lineTo(W + 100, H + 30);
  g.closePath();
  g.shadowColor = "rgba(0,0,0,0.6)";
  g.shadowBlur = 36;
  g.shadowOffsetX = -14;
  g.shadowOffsetY = 6;
  g.fillStyle = "#000000";
  g.fill();
  g.restore();
  // Tranche blanche du papier, entre le bord déchiré et le gazon
  g.beginPath();
  g.moveTo(fiber[0][0], fiber[0][1]);
  for (const [x, yy] of fiber) g.lineTo(x, yy);
  for (let i = tear.length - 1; i >= 0; i--) g.lineTo(tear[i][0], tear[i][1]);
  g.closePath();
  g.fillStyle = "#f4f1ea";
  g.fill();

  // ── Image de la ligue, comme une photo posée sur la pelouse
  const IMG = 720;
  const icx = W - 600;
  const icy = 590;
  g.save();
  g.translate(icx, icy);
  g.rotate(-0.045);
  g.shadowColor = "rgba(0,0,0,0.45)";
  g.shadowBlur = 60;
  g.shadowOffsetY = 24;
  roundRect(g, -IMG / 2 - 22, -IMG / 2 - 22, IMG + 44, IMG + 44, 48);
  g.fillStyle = "#ffffff";
  g.fill();
  g.shadowColor = "transparent";
  roundRect(g, -IMG / 2, -IMG / 2, IMG, IMG, 30);
  g.clip();
  if (img) {
    const k = Math.max(IMG / img.naturalWidth, IMG / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    g.drawImage(img, -w / 2, -h / 2, w, h);
  } else {
    g.fillStyle = hsl(hue, 0.5, 0.35);
    g.fillRect(-IMG / 2, -IMG / 2, IMG, IMG);
    g.fillStyle = "#ffffff";
    g.font = `700 300px ${d.displayFont}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const ini = d.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("");
    g.fillText(ini, 0, 10);
  }
  g.restore();

  // ── QR code sur carte blanche
  const QX = W - 230 - 740;
  const QY = 1080;
  const QW = 740;
  const QH = 880;
  g.save();
  g.shadowColor = "rgba(0,0,0,0.4)";
  g.shadowBlur = 50;
  g.shadowOffsetY = 18;
  roundRect(g, QX, QY, QW, QH, 44);
  g.fillStyle = "#ffffff";
  g.fill();
  g.restore();
  roundRect(g, QX, QY, QW, 120, 44);
  g.save();
  g.clip();
  g.fillStyle = ROUGE;
  g.fillRect(QX, QY, QW, 120);
  g.restore();
  g.fillStyle = ROUGE;
  g.fillRect(QX, QY + 60, QW, 60);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const scan = "SCANNE & REJOINS-NOUS";
  const spacedW = () => {
    let w = 0;
    for (const ch of scan) w += g.measureText(ch).width + 6;
    return w - 6;
  };
  let scanSize = 70;
  g.font = `700 ${scanSize}px ${d.displayFont}`;
  while (spacedW() > QW - 70 && scanSize > 30) {
    scanSize -= 2;
    g.font = `700 ${scanSize}px ${d.displayFont}`;
  }
  const sw = spacedW();
  g.textAlign = "left";
  spaced(g, scan, QX + (QW - sw) / 2, QY + 62, 6);
  g.imageSmoothingEnabled = false;
  g.drawImage(qr, QX + 100, QY + 155, QW - 200, QW - 200);
  g.imageSmoothingEnabled = true;
  g.fillStyle = "#111111";
  g.textAlign = "center";
  g.font = `600 44px ${d.textFont}`;
  g.fillText("ou avec le code", QX + QW / 2, QY + QH - 120);
  g.font = `700 74px ${d.displayFont}`;
  g.fillStyle = ROUGE;
  g.fillText(d.inviteCode, QX + QW / 2, QY + QH - 55);

  // ── Côté gauche : textes
  const RX = 130;
  const RW = SPLIT_TOP - RX - 150;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";

  // Logo Rouge & Noir en grand, centré sur la partie rouge et noire (entre le bord gauche et le liseré)
  if (logo) {
    const lw = 1180;
    const lh = (logo.naturalHeight * lw) / logo.naturalWidth;
    const top = 90;
    const panelW = SPLIT_TOP + ((SPLIT_BOT - SPLIT_TOP) * (top + lh / 2)) / H - 20; // largeur de la partie à cette hauteur
    const lx = (panelW - lw) / 2;
    roundRect(g, lx - 55, top - 40, lw + 110, lh + 80, 48);
    g.fillStyle = "rgba(0,0,0,0.42)";
    g.fill();
    g.drawImage(logo, lx, top, lw, lh);
  }

  // Mise en page en deux temps : on prépare les blocs (et leur hauteur), puis on centre l'ensemble
  // verticalement entre le logo et le pied de page.
  const TOP = 430; // sous le grand logo
  const BOTTOM = H - 270;

  // Nom de la ligue : le plus grand possible, 2 lignes (3 pour les noms très longs)
  let size = 240;
  let nameLines: string[] = [];
  for (; size >= 100; size -= 10) {
    g.font = `700 ${size}px ${d.displayFont}`;
    nameLines = wrap(g, d.name.toUpperCase(), RW, size >= 150 ? 2 : 3);
    // Tient en largeur (un mot plus long que la colonne ne doit jamais déborder sur la pelouse) et sans coupure
    if (!nameLines[nameLines.length - 1].endsWith("…") && nameLines.every((l) => g.measureText(l).width <= RW)) break;
  }
  const nameSize = Math.max(size, 100);

  g.font = `italic 500 54px ${d.textFont}`;
  const descLines = d.description?.trim() ? wrap(g, `« ${d.description.trim()} »`, RW, 3) : [];

  const rewards = d.rewards
    ? [...d.rewards.ranks.map((t, i) => ({ rank: i + 1, t })), { rank: 0, t: d.rewards.last }].filter((r) => r.t.trim())
    : [];
  g.font = `600 54px ${d.textFont}`;
  const invite = rewards.length
    ? "Pronostique les matchs du Stade Rennais F.C. avec nous et décroche l’une de nos récompenses :"
    : "Pronostique les matchs du Stade Rennais F.C. avec nous et prouve que tu es le meilleur supporter !";
  const inviteLines = wrap(g, invite, RW, 2);

  const cols = rewards.length > 5 ? 2 : 1;
  const perCol = Math.ceil(rewards.length / cols);
  const colW = cols === 2 ? (RW - 50) / 2 : RW;

  const kickerH = 64;
  const nameH = nameLines.length * nameSize * 0.92 + 40;
  const descH = descLines.length ? descLines.length * 72 + 30 : 0;
  const inviteH = 60 + inviteLines.length * 70;
  const fixedH = kickerH + nameH + descH + inviteH;
  const rewardsAvail = BOTTOM - TOP - fixedH - 40;
  const rh = rewards.length ? Math.min(cols === 2 ? 112 : 124, rewardsAvail / perCol) : 0;
  const rewardsH = rewards.length ? 40 + perCol * rh : 0;
  let y = TOP + Math.max(0, (BOTTOM - TOP - fixedH - rewardsH) / 2) + kickerH;

  // Accroche
  const kickerY = y;
  y += 40;

  g.fillStyle = ROUGE;
  g.fillRect(RX, kickerY - 52, 90, 14);
  g.fillStyle = fg;
  g.font = `700 64px ${d.displayFont}`;
  spaced(g, "REJOINS LA LIGUE", RX + 120, kickerY, 10);

  // Nom
  g.font = `700 ${nameSize}px ${d.displayFont}`;
  g.fillStyle = fg;
  g.shadowColor = "rgba(0,0,0,0.35)";
  g.shadowBlur = 24;
  g.shadowOffsetY = 8;
  for (const l of nameLines) {
    y += nameSize * 0.92;
    g.fillText(l, RX, y);
  }
  g.shadowColor = "transparent";
  g.fillStyle = fg;
  y += 40 + nameSize * 0.1;

  // Description
  if (descLines.length) {
    g.font = `italic 500 54px ${d.textFont}`;
    g.fillStyle = fgSoft;
    for (const l of descLines) {
      y += 72;
      g.fillText(l, RX, y);
    }
    y += 30;
  }

  // Message d'invitation
  y += 60;
  g.fillStyle = fg;
  g.font = `600 54px ${d.textFont}`;
  for (const l of inviteLines) {
    y += 70;
    g.fillText(l, RX, y);
  }

  // Récompenses : une colonne jusqu'à 5, deux colonnes au-delà
  if (rewards.length) {
    y += 40;
    const bh = rh - 24;
    g.font = `700 ${Math.round(bh * 0.6)}px ${d.displayFont}`;
    const badgeW = Math.max(140, g.measureText("DERNIER").width + 40);
    // Taille commune des textes : la plus grande qui fait tenir chaque récompense sur une ligne,
    // sans descendre trop bas (les plus longues passent alors sur deux lignes)
    const tw0 = colW - badgeW - 26;
    let textSize = Math.round(bh * 0.62);
    const fits = (n: number) => {
      g.font = `500 ${n}px ${d.textFont}`;
      return rewards.every((r) => g.measureText(r.t).width <= tw0);
    };
    while (!fits(textSize) && textSize > bh * 0.42) textSize -= 2;
    rewards.forEach((r, i) => {
      const col = Math.floor(i / perCol);
      const row = i % perCol;
      const x = RX + col * (colW + 50);
      const top = y + row * rh;
      roundRect(g, x, top, badgeW, bh, 16);
      g.fillStyle = r.rank === 0 ? ROUGE : (MEDALS[r.rank] ?? chip);
      g.fill();
      g.fillStyle = r.rank === 0 || MEDALS[r.rank] ? "#ffffff" : chipText;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `700 ${Math.round(bh * 0.6)}px ${d.displayFont}`;
      g.fillText(r.rank === 0 ? "DERNIER" : r.rank === 1 ? "1ER" : `${r.rank}E`, x + badgeW / 2, top + bh / 2 + 2);
      // Texte de la récompense : même taille pour toutes (voir textSize), sur deux lignes si besoin
      g.textAlign = "left";
      g.fillStyle = fg;
      const tw = colW - badgeW - 26;
      g.font = `500 ${textSize}px ${d.textFont}`;
      if (g.measureText(r.t).width <= tw) g.fillText(r.t, x + badgeW + 26, top + bh / 2 + 2);
      else {
        const f2 = Math.round(textSize * 0.8);
        g.font = `500 ${f2}px ${d.textFont}`;
        const two = wrap(g, r.t, tw, 2);
        two.forEach((l, k) => g.fillText(l, x + badgeW + 26, top + bh / 2 + 2 + (k - (two.length - 1) / 2) * f2 * 1.12));
      }
      g.textBaseline = "alphabetic";
    });
  }

  // Pied de page : l'adresse du site, et l'esprit du jeu
  g.textAlign = "left";
  g.fillStyle = fgSoft;
  g.font = `600 44px ${d.textFont}`;
  g.fillText("Gratuit · entre amis · toute la saison", RX, H - 175);
  g.fillStyle = fg;
  g.font = `700 66px ${d.displayFont}`;
  g.fillText(d.site.toUpperCase(), RX, H - 95);
}

// ─── PDF ───

/** PDF d'une page A4 paysage contenant une seule image JPEG pleine page. */
export function jpegToPdf(jpeg: Uint8Array, w: number, h: number): Blob {
  const PW = 841.89;
  const PH = 595.28;
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (p: Uint8Array | string) => {
    const b = typeof p === "string" ? enc.encode(p) : p;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: number, body: string) => {
    offsets[n] = len;
    push(`${n} 0 obj\n${body}\nendobj\n`);
  };
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  push(jpeg);
  push("\nendstream\nendobj\n");
  const content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len;
  let table = "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) table += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  push(`${table}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

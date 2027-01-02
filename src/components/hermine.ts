// Thème animé « La vague bretonne » : le semis d'hermines des armoiries de Bretagne sur tout l'écran, très pâle ;
// une vague de lumière traverse le motif en diagonale et fait rougir les hermines sur son passage.
type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; dpr?: number };
type Scene = { step: (c: Ctx) => void; reset?: () => void };

const pal = (dark: boolean) => (dark ? { bg: "#0a0a0a", ink: "#f1ede8", red: "#ff1a2e" } : { bg: "#faf8f5", ink: "#141414", red: "#ed0022" });

/** Une moucheture d'hermine (trois points en trèfle et la queue évasée), centrée, hauteur ≈ 22·s */
function herm(c: CanvasRenderingContext2D, s: number) {
  c.beginPath();
  c.moveTo(0, -9 * s);
  c.quadraticCurveTo(3 * s, -5 * s, 0, -2.5 * s);
  c.quadraticCurveTo(-3 * s, -5 * s, 0, -9 * s);
  c.moveTo(-7 * s, -4 * s);
  c.quadraticCurveTo(-3.5 * s, -6 * s, -1.2 * s, -2 * s);
  c.quadraticCurveTo(-4.5 * s, -0.6 * s, -7 * s, -4 * s);
  c.moveTo(7 * s, -4 * s);
  c.quadraticCurveTo(3.5 * s, -6 * s, 1.2 * s, -2 * s);
  c.quadraticCurveTo(4.5 * s, -0.6 * s, 7 * s, -4 * s);
  c.moveTo(0, -2 * s);
  c.quadraticCurveTo(-1.6 * s, 5 * s, -5.5 * s, 10 * s);
  c.lineTo(-1.8 * s, 8.4 * s);
  c.lineTo(0, 13 * s);
  c.lineTo(1.8 * s, 8.4 * s);
  c.lineTo(5.5 * s, 10 * s);
  c.quadraticCurveTo(1.6 * s, 5 * s, 0, -2 * s);
  c.fill();
}

export function herminePlain(): Scene {
  const sprites = new Map<string, HTMLCanvasElement>();
  const sprite = (color: string, s: number, dpr: number) => {
    const key = `${color}|${s}|${dpr}`;
    let c = sprites.get(key);
    if (c) return c;
    c = document.createElement("canvas");
    const size = Math.ceil(26 * s * dpr);
    c.width = size;
    c.height = size;
    const g = c.getContext("2d")!;
    g.scale(dpr, dpr);
    g.translate(13 * s, 11 * s);
    g.fillStyle = color;
    herm(g, s);
    sprites.set(key, c);
    return c;
  };
  // Horloge réelle (et non au nombre d'images) : même vitesse sur tous les écrans, mouvement régulier
  let t0 = -1;
  let frames = 0;
  return {
    reset: () => sprites.clear(),
    step({ x, w, h, dark, dpr = 1 }) {
      const now = typeof performance !== "undefined" ? performance.now() : frames * 16.7;
      frames++;
      if (t0 < 0) t0 = now;
      const sec = (now - t0) / 1000;
      const p = pal(dark);
      x.fillStyle = p.bg;
      x.fillRect(0, 0, w, h);
      const s = w < 640 ? 0.85 : 1;
      const sx = 46 * s;
      const sy = 52 * s;
      const ink = sprite(p.ink, s, dpr);
      const red = sprite(p.red, s, dpr);
      const half = 13 * s;
      const size = 26 * s;
      // La vague : une large bande diagonale qui traverse l'écran en ~6 s, puis 1,5 s de calme
      const span = w + h;
      const width = Math.max(160, span * 0.12);
      const cycle = 7.5;
      const prog = (sec % cycle) / 6;
      const band = -width * 2 + prog * (span + width * 4);
      const base = dark ? 0.13 : 0.09;
      for (let r = -1; r < h / sy + 1; r++) {
        for (let k = -1; k < w / sx + 1; k++) {
          const cx = k * sx + (r % 2 ? sx / 2 : 0) + 12;
          const cy = r * sy + 20;
          const d = (cx + cy - band) / width;
          const glow = Math.exp(-d * d * 2.2); // fondu doux (courbe en cloche), sans saut de couleur
          const px = cx - half;
          const py = cy - 11 * s;
          // Au passage de la vague, le gris s'efface et l'hermine vire au rouge vif (presque opaque au sommet)
          x.globalAlpha = base * (1 - glow);
          x.drawImage(ink, px, py, size, size);
          if (glow > 0.02) {
            x.globalAlpha = Math.min(1, glow * 0.95);
            x.drawImage(red, px, py, size, size);
          }
        }
      }
      x.globalAlpha = 1;
    },
  };
}

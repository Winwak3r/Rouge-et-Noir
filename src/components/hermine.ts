// Thème animé « Hermine plain » : le semis d'hermines des armoiries de Bretagne sur tout l'écran, très pâle ;
// un reflet traverse lentement le motif en diagonale et fait rougir les hermines sur son passage.
type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; dpr?: number };
type Scene = { step: (c: Ctx) => void; reset?: () => void };

const pal = (dark: boolean) => (dark ? { bg: "#0a0a0a", ink: "#f1ede8", red: "#e3061c" } : { bg: "#faf8f5", ink: "#141414", red: "#d10a1f" });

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
  let t = 0;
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
  return {
    reset: () => sprites.clear(),
    step({ x, w, h, dark, dpr = 1 }) {
      const p = pal(dark);
      x.fillStyle = p.bg;
      x.fillRect(0, 0, w, h);
      const s = w < 640 ? 0.85 : 1;
      const sx = 46 * s;
      const sy = 52 * s;
      const ink = sprite(p.ink, s, dpr);
      const red = sprite(p.red, s, dpr);
      const half = 13 * s;
      // Reflet : une diagonale qui balaie l'écran en ~12 s, puis une pause
      const span = w + h + 500;
      const band = ((t * 1.1) % (span + 400)) - 250;
      const base = dark ? 0.13 : 0.09;
      const boost = dark ? 0.45 : 0.38;
      for (let r = -1; r < h / sy + 1; r++) {
        for (let k = -1; k < w / sx + 1; k++) {
          const cx = k * sx + (r % 2 ? sx / 2 : 0) + 12;
          const cy = r * sy + 20;
          const glow = Math.max(0, 1 - Math.abs(cx + cy - band) / 130);
          x.globalAlpha = base + glow * boost;
          x.drawImage(glow > 0.55 ? red : ink, cx - half, cy - 11 * s, 26 * s, 26 * s);
        }
      }
      x.globalAlpha = 1;
      t++;
    },
  };
}

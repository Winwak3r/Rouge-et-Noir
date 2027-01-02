// Thèmes animés à identité graphique :
//  - « 1901 » : l'année de fondation du club en grands chiffres au trait ; un projecteur au fond de l'image
//    les éclaire un par un (chaque chiffre éclairé devient plein, un filet rouge se trace dessous), puis tous ensemble.
//  - « Les lignes du stade » : l'enceinte dessinée en anneaux concentriques qui respirent, le Roazhon Park du logo
//    Rouge & Noir au centre, et un point rouge qui fait le tour de l'anneau rouge.
type Ctx = { x: CanvasRenderingContext2D; w: number; h: number; dark: boolean; bottom: number; top?: number };
type Scene = { step: (c: Ctx) => void; reset?: () => void };

const pal = (dark: boolean) => (dark ? { bg: "#070707", ink: "#f1ede8", red: "#e3061c", beam: "255,244,225" } : { bg: "#f7f4ef", ink: "#141414", red: "#d10a1f", beam: "255,255,255" });

/** Famille de la police des titres (Barlow Condensed, chargée par le site) pour le canevas */
let family = "";
const loaded = new Set<string>();
const titleFont = () => {
  if (!family && typeof document !== "undefined") family = getComputedStyle(document.documentElement).getPropertyValue("--font-barlow").trim();
  return `${family ? family + ", " : ""}"Barlow Condensed", "Arial Narrow", Arial, sans-serif`;
};
/** Demande au navigateur de charger la police (sinon le canevas dessine avec une police de secours) */
const ensure = (font: string) => {
  if (loaded.has(font) || typeof document === "undefined" || !document.fonts) return;
  loaded.add(font);
  document.fonts.load(font).catch(() => undefined);
};

export function an1901(): Scene {
  let t = 0;
  return {
    step({ x, w, h, dark, bottom }) {
      const p = pal(dark);
      x.fillStyle = p.bg;
      x.fillRect(0, 0, w, h);
      const ground = h - bottom;
      const size = Math.round(Math.min(ground * 0.42, w * 0.3, 360));
      const F = `700 ${size}px ${titleFont()}`;
      ensure(F);
      x.font = F;
      x.textBaseline = "alphabetic";
      const txt = "1901";
      const ws = [...txt].map((ch) => x.measureText(ch).width);
      const gap = size * 0.03;
      const tw = ws.reduce((a, b) => a + b, 0) + gap * 3;
      const x0 = (w - tw) / 2;
      const y = ground - Math.max(28, ground * 0.08);
      const xs: number[] = [];
      let cx = x0;
      for (let i = 0; i < 4; i++) {
        xs.push(cx);
        cx += ws[i] + gap;
      }
      // Cycle : un chiffre toutes les 3 s, puis les quatre ensemble
      const D = 180;
      const ph = t % (D * 5);
      const stepN = Math.floor(ph / D);
      const loc = (ph % D) / D;
      const inten = stepN < 4 ? Math.sin(Math.min(1, loc * 1.3) * Math.PI) : Math.sin(loc * Math.PI);
      const lit = (i: number) => (stepN < 4 ? (i === stepN ? inten : 0) : inten);
      let aim = w / 2;
      if (stepN < 4) {
        const prev = stepN > 0 ? xs[stepN - 1] + ws[stepN - 1] / 2 : xs[0] + ws[0] / 2;
        const cur = xs[stepN] + ws[stepN] / 2;
        const k = Math.min(1, loc * 4);
        aim = prev + (cur - prev) * (k * k * (3 - 2 * k));
      }
      const spread = stepN < 4 ? ws[0] * 0.62 : tw * 0.55;
      const src = { x: w / 2, y: Math.max(h * 0.1, 70) };
      // Faisceau du projecteur, du fond de l'image vers les chiffres
      if (!dark) {
        x.fillStyle = "rgba(20,20,20,.05)";
        x.fillRect(0, 0, w, h);
      }
      const g = x.createLinearGradient(src.x, src.y, aim, y);
      g.addColorStop(0, `rgba(${p.beam},${0.5 * inten})`);
      g.addColorStop(1, `rgba(${p.beam},${(dark ? 0.09 : 0.32) * inten})`);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(src.x - 4, src.y);
      x.lineTo(src.x + 4, src.y);
      x.lineTo(aim + spread, y + size * 0.1);
      x.lineTo(aim - spread, y + size * 0.1);
      x.closePath();
      x.fill();
      const gr = x.createRadialGradient(aim, y + size * 0.08, 4, aim, y + size * 0.08, spread * 1.2);
      gr.addColorStop(0, `rgba(${p.beam},${(dark ? 0.16 : 0.45) * inten})`);
      gr.addColorStop(1, `rgba(${p.beam},0)`);
      x.fillStyle = gr;
      x.fillRect(aim - spread * 1.3, y - size * 0.07, spread * 2.6, size * 0.3);
      x.fillStyle = `rgba(${p.beam},${0.35 + 0.6 * inten})`;
      x.beginPath();
      x.arc(src.x, src.y, 4, 0, 7);
      x.fill();
      // Chiffres : contour discret, plein quand le projecteur les éclaire (atténué pour garder le texte lisible)
      x.font = F;
      for (let i = 0; i < 4; i++) {
        x.globalAlpha = dark ? 0.24 : 0.26;
        x.strokeStyle = p.ink;
        x.lineWidth = 1.2;
        x.strokeText(txt[i], xs[i], y);
        const L = lit(i);
        if (L > 0) {
          x.globalAlpha = L * 0.55;
          x.fillStyle = p.ink;
          x.fillText(txt[i], xs[i], y);
          x.globalAlpha = L * 0.9;
          x.fillStyle = p.red;
          x.fillRect(xs[i] + ws[i] * 0.08, y + size * 0.06, ws[i] * 0.84 * L, Math.max(2, size / 110));
        }
      }
      x.globalAlpha = 0.45;
      x.fillStyle = p.ink;
      x.font = `600 ${Math.max(11, Math.round(size / 18))}px ${titleFont()}`;
      x.fillText("DEPUIS", x0, y - size * 0.86);
      x.globalAlpha = 1;
      t++;
    },
  };
}

const stadium: Partial<Record<"clair" | "sombre", HTMLImageElement>> = {};
const stadiumImg = (dark: boolean) => {
  const k = dark ? "sombre" : "clair";
  if (!stadium[k] && typeof Image !== "undefined") {
    const im = new Image();
    im.src = `/backgrounds/roazhon-${k}.webp`;
    stadium[k] = im;
  }
  return stadium[k];
};

export function lignesStade(): Scene {
  let t = 0;
  return {
    step({ x, w, h, dark, bottom }) {
      const p = pal(dark);
      x.fillStyle = p.bg;
      x.fillRect(0, 0, w, h);
      const ground = h - bottom;
      const s = Math.min(w / 900, ground / 560) * 1.15;
      const ox = w / 2;
      const oy = ground * 0.56;
      const n = Math.ceil(Math.max(w, ground) / (34 * s)) + 2;
      for (let i = 0; i < n; i++) {
        const rx = (250 + i * 34) * s;
        const ry = (125 + i * 17) * s;
        const red = i === 2;
        x.strokeStyle = red ? p.red : p.ink;
        x.globalAlpha = red ? 0.85 : dark ? 0.18 : 0.14;
        x.lineWidth = red ? 1.7 : 1;
        x.beginPath();
        for (let a = 0; a <= 6.3; a += 0.05) {
          const wv = Math.sin(a * 3 + t * 0.02 + i * 0.5) * 2.6 * s;
          const px = ox + Math.cos(a) * (rx + wv);
          const py = oy + Math.sin(a) * (ry + wv);
          if (a) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.closePath();
        x.stroke();
      }
      x.globalAlpha = 1;
      const im = stadiumImg(dark);
      if (im?.complete && im.naturalWidth) {
        const iw = 380 * s;
        const ih = (iw * im.naturalHeight) / im.naturalWidth;
        x.globalAlpha = 0.6;
        x.drawImage(im, ox - iw / 2, oy - ih / 2 - 6 * s, iw, ih);
        x.globalAlpha = 1;
      }
      const a = t * 0.012;
      const px = ox + Math.cos(a) * (250 + 2 * 34) * s;
      const py = oy + Math.sin(a) * (125 + 2 * 17) * s;
      x.fillStyle = p.red;
      x.beginPath();
      x.arc(px, py, Math.max(3, 5 * s), 0, 7);
      x.fill();
      x.globalAlpha = 0.25;
      x.beginPath();
      x.arc(px, py, Math.max(7, 12 * s), 0, 7);
      x.fill();
      x.globalAlpha = 1;
      t++;
    },
  };
}

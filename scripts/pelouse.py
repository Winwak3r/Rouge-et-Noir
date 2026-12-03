# Pelouse réaliste vue de dessus (texture procédurale) + tracé des lignes blanches peintes.
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
rng = np.random.default_rng(29)

def noise(h, w, sigma):
    n = gaussian_filter(rng.standard_normal((h, w)), sigma)
    return (n - n.mean()) / (n.std() + 1e-9)

def grass(W, H, portrait):
    # 1) brins : grain très fin, étiré dans le sens de la tonte
    blades = gaussian_filter(rng.standard_normal((H, W)), (0.5, 3.0) if portrait else (3.0, 0.5))
    blades = (blades - blades.mean()) / blades.std()
    fine = noise(H, W, 0.7)
    patches = noise(H, W, 60) * 0.6 + noise(H, W, 18) * 0.4      # zones plus ou moins denses
    tint = noise(H, W, 140)                                          # variations jaunâtres légères
    v = 0.6 * blades + 0.45 * fine + 0.4 * patches
    # 2) bandes de tonte (clair / foncé), bords adoucis
    n = 18
    axis = np.arange(H if portrait else W)
    band = np.sin(axis / ((H if portrait else W) / n) * math.pi)
    band = np.tanh(band * 4) * 0.5
    band = band[:, None] if portrait else band[None, :]
    lum = 0.50 + 0.21 * v + 0.14 * band
    # 3) couleurs : vert profond → vert tendre, pointe de jaune
    dark = np.array([34, 78, 30], float)
    light = np.array([96, 150, 62], float)
    yellow = np.array([128, 140, 60], float)
    t = np.clip(lum, 0, 1)[..., None]
    col = dark * (1 - t) + light * t
    col = col * (1 - 0.12 * np.clip(tint, 0, 2)[..., None] / 2) + yellow * (0.12 * np.clip(tint, 0, 2)[..., None] / 2)
    # 4) éclairage doux (vignette)
    yy, xx = np.mgrid[0:H, 0:W]
    vig = 1 - 0.28 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / 2
    col *= vig[..., None]
    return np.clip(col, 0, 255)

def lines_mask(W, H, portrait):
    L, l = (68, 105) if portrait else (105, 68)
    s = min(W * 0.92 / L, H * 0.92 / l)
    pw, ph = L * s, l * s
    x0, y0 = (W - pw) / 2, (H - ph) / 2
    cx, cy = W / 2, H / 2
    m = lambda v: v * s
    img = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(img)
    w = max(3, int(round(m(0.12) * 1.6)))
    def rect(x, y, a, b): d.rectangle([x, y, x + a, y + b], outline=255, width=w)
    def circ(x, y, r, a0=0, a1=360): d.arc([x - r, y - r, x + r, y + r], a0, a1, fill=255, width=w)
    def dot(x, y, r): d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    rect(x0, y0, pw, ph)
    if portrait: d.line([x0, cy, x0 + pw, cy], fill=255, width=w)
    else: d.line([cx, y0, cx, y0 + ph], fill=255, width=w)
    circ(cx, cy, m(9.15)); dot(cx, cy, w * 1.2)
    ang = math.degrees(math.acos(5.5 / 9.15))
    for side in (0, 1):
        sgn = 1 if side == 0 else -1
        if portrait:
            yb = y0 if side == 0 else y0 + ph
            rect(cx - m(20.15), min(yb, yb + sgn * m(16.5)), m(40.3), m(16.5))
            rect(cx - m(9.15), min(yb, yb + sgn * m(5.5)), m(18.3), m(5.5))
            py = yb + sgn * m(11); dot(cx, py, w * 1.2)
            if side == 0: circ(cx, py, m(9.15), 90 - ang, 90 + ang)
            else: circ(cx, py, m(9.15), 270 - ang, 270 + ang)
        else:
            xb = x0 if side == 0 else x0 + pw
            rect(min(xb, xb + sgn * m(16.5)), cy - m(20.15), m(16.5), m(40.3))
            rect(min(xb, xb + sgn * m(5.5)), cy - m(9.15), m(5.5), m(18.3))
            px = xb + sgn * m(11); dot(px, cy, w * 1.2)
            if side == 0: circ(px, cy, m(9.15), -ang, ang)
            else: circ(px, cy, m(9.15), 180 - ang, 180 + ang)
    r = m(1)
    for (x, y, a0) in ((x0, y0, 0), (x0 + pw, y0, 90), (x0 + pw, y0 + ph, 180), (x0, y0 + ph, 270)):
        circ(x, y, r, a0, a0 + 90)
    img = img.filter(ImageFilter.GaussianBlur(0.8))
    return np.asarray(img, float) / 255

def build(W, H, portrait):
    g = grass(W, H, portrait)
    mask = lines_mask(W, H, portrait)
    # peinture blanche posée sur l'herbe : un peu irrégulière, laisse voir le grain
    paint = mask * np.clip(0.82 + 0.18 * noise(H, W, 0.8), 0, 1)
    paint = paint[..., None]
    white = np.array([238, 242, 236], float)
    return g * (1 - paint * 0.9) + white * paint * 0.9

base = "public/backgrounds/"  # à lancer depuis la racine du projet : python scripts/pelouse.py
for portrait, suffix, (W, H) in ((False, "", (2400, 1500)), (True, "-portrait", (1200, 1920))):
    img = build(W, H, portrait)
    # Thème sombre : pelouse de nuit (luminosité 0,5, saturation 0,9)
    lum = img.mean(axis=2, keepdims=True)
    dark = (lum + (img - lum) * 0.9) * 0.5
    Image.fromarray(np.uint8(np.clip(dark, 0, 255))).save(base + f"pelouse-sombre{suffix}.jpg", quality=80, optimize=True, progressive=True)
    # Thème clair : pelouse à 70 % d'opacité sur blanc (saturation 0,9) : vraie herbe, adoucie sous le contenu
    light = lum + (img - lum) * 0.9
    light = light * 0.7 + 255 * 0.3
    Image.fromarray(np.uint8(np.clip(light, 0, 255))).save(base + f"pelouse-clair{suffix}.jpg", quality=80, optimize=True, progressive=True)
print("ok")

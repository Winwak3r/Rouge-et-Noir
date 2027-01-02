// Thèmes animés. Module serveur et client : la liste peut être lue partout (une fonction d'un module
// « use client » ne peut pas être appelée côté serveur).
//  - dessinés dans un canevas (src/components/AnimatedWallpaper.tsx) ;
//  - ou vidéo en boucle, une par thème clair / sombre (src/components/VideoWallpaper.tsx).
export const ANIM_KEYS = ["anim-neige", "anim-crachin", "anim-confettis", "anim-fumis", "anim-hermine"] as const;
/** Aucun thème vidéo en vente pour l'instant (le lecteur reste prêt pour les prochains). */
export const VIDEO_KEYS = [] as readonly string[];
/** Thèmes qui n'existent qu'en thème sombre (en clair, le fond habituel du site reste affiché). */
export const DARK_ONLY = [] as readonly string[];
export type AnimKey = (typeof ANIM_KEYS)[number];
export type VideoKey = string;

export const isDarkOnly = (key: string | null | undefined) => Boolean(key && DARK_ONLY.includes(key));

export function isAnimatedWallpaper(key: string | null | undefined): key is AnimKey {
  return Boolean(key && (ANIM_KEYS as readonly string[]).includes(key));
}

export function isVideoWallpaper(key: string | null | undefined): key is VideoKey {
  return Boolean(key && (VIDEO_KEYS as readonly string[]).includes(key));
}

/** Fichiers d'un thème vidéo : vidéo et image fixe (mouvement réduit), en clair et en sombre */
export const videoWallpaperFiles = (key: VideoKey) => {
  const base = key.replace(/^anim-/, "");
  return {
    light: { src: `/backgrounds/${base}-clair.mp4`, mini: `/backgrounds/${base}-clair-mini.mp4`, poster: `/backgrounds/${base}-clair.jpg` },
    dark: { src: `/backgrounds/${base}-sombre.mp4`, mini: `/backgrounds/${base}-sombre-mini.mp4`, poster: `/backgrounds/${base}-sombre.jpg` },
  };
};

/** Période de Noël (du 15 décembre au 5 janvier inclus, heure de Paris) : le thème « Neige de Noël » remplace
 *  gratuitement le fond du site pour tous ceux qui n'ont pas choisi de thème personnel (visiteurs compris). */
export function isChristmasPeriod(now: Date = new Date()): boolean {
  const md = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", month: "2-digit", day: "2-digit" }).format(now); // « MM-JJ »
  return md >= "12-15" || md <= "01-05";
}

// Thèmes animés (dessinés par src/components/AnimatedWallpaper.tsx). Module serveur et client :
// la liste peut être lue partout (une fonction d'un module « use client » ne peut pas être appelée côté serveur).
export const ANIM_KEYS = ["anim-neige", "anim-crachin", "anim-confettis", "anim-fumis", "anim-soir", "anim-fete", "anim-projecteurs"] as const;
/** Thèmes qui n'existent qu'en thème sombre (en clair, le fond habituel du site reste affiché). */
export const DARK_ONLY = ["anim-soir"] as readonly string[];
export type AnimKey = (typeof ANIM_KEYS)[number];

export const isDarkOnly = (key: string | null | undefined) => Boolean(key && DARK_ONLY.includes(key));

export function isAnimatedWallpaper(key: string | null | undefined): key is AnimKey {
  return Boolean(key && (ANIM_KEYS as readonly string[]).includes(key));
}

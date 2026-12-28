// Fonds d'écran animés (dessinés par src/components/AnimatedWallpaper.tsx). Module serveur et client :
// la liste peut être lue partout (une fonction d'un module « use client » ne peut pas être appelée côté serveur).
export const ANIM_KEYS = ["anim-neige", "anim-crachin", "anim-confettis", "anim-fumis"] as const;
export type AnimKey = (typeof ANIM_KEYS)[number];

export function isAnimatedWallpaper(key: string | null | undefined): key is AnimKey {
  return Boolean(key && (ANIM_KEYS as readonly string[]).includes(key));
}

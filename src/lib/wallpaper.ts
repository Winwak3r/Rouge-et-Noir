import { prisma } from "@/lib/db";

/** Fonds d'écran disponibles pour chaque thème (Administration › Fond d'écran). */
export const WALLPAPERS = {
  motif: "Motif breton (hermines en sombre, triskells en clair)",
  pelouse: "Pelouse de foot (rayures de tonte et lignes du terrain)",
} as const;
export type Wallpaper = keyof typeof WALLPAPERS;
export const WALLPAPER_SETTING = { light: "wallpaper_light", dark: "wallpaper_dark" } as const;

// La valeur est stockée en JSON (AppSetting.value) : on ne garde que la chaîne « pelouse »
const parse = (v: unknown): Wallpaper => (v === "pelouse" ? "pelouse" : "motif");

/** Fond d'écran choisi pour le thème clair et pour le thème sombre (motif breton par défaut). */
export async function wallpapers(): Promise<{ light: Wallpaper; dark: Wallpaper }> {
  try {
    const rows = await prisma.appSetting.findMany({ where: { key: { in: [WALLPAPER_SETTING.light, WALLPAPER_SETTING.dark] } } });
    const get = (k: string) => rows.find((r) => r.key === k)?.value;
    return { light: parse(get(WALLPAPER_SETTING.light)), dark: parse(get(WALLPAPER_SETTING.dark)) };
  } catch {
    return { light: "motif", dark: "motif" };
  }
}

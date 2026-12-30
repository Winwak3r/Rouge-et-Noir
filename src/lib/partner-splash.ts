import { cache } from "react";
import { prisma } from "@/lib/db";

// Fenêtre « partenaire » à l'ouverture du site (Administration › Partenaires) : une fois par visite,
// fermée toute seule au bout de 5 secondes ou par la croix ; un clic ouvre le site du partenaire.

export const SPLASH_SETTING = "ads:splash";
/** Le logo déposé est rangé avec les images des lots (même table, place réservée) */
export const SPLASH_LOGO_SLOT = "splash-logo";

export interface PartnerSplash {
  enabled: boolean;
  /** Nom du partenaire (texte alternatif du logo) */
  name: string;
  /** Phrase affichée sous les logos */
  text: string;
  /** Site du partenaire (vide : pas de redirection) */
  url: string;
  /** Adresse du logo déposé pour le thème clair (vide : logo dessiné du partenaire fictif) */
  logo: string;
  /** Adresse du logo déposé pour le thème sombre (vide : celui du thème clair) */
  logoDark: string;
}

export const DEFAULT_SPLASH: PartnerSplash = {
  enabled: false,
  name: "Kafé Roazhon",
  text: "Kafé Roazhon, partenaire de Rouge & Noir",
  url: "",
  logo: "",
  logoDark: "",
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function parseSplash(v: unknown): PartnerSplash {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    enabled: o.enabled === true,
    name: str(o.name, 60) || DEFAULT_SPLASH.name,
    text: "text" in o ? str(o.text, 140) : DEFAULT_SPLASH.text,
    url: str(o.url, 300),
    logo: str(o.logo, 300),
    logoDark: str(o.logoDark, 300),
  };
}

export const partnerSplash = cache(async (): Promise<PartnerSplash> => {
  const row = await prisma.appSetting.findUnique({ where: { key: SPLASH_SETTING } }).catch(() => null);
  return parseSplash(row?.value);
});

export const splashLogoSrc = (at: number, dark = false) => `/api/partner-logo?${dark ? "theme=dark&" : ""}v=${at}`;
/** Logo pour le thème clair ou sombre (place dans la table des images, champ du réglage) */
export const splashLogoSlot = (dark: boolean) => (dark ? { slot: "splash-logo-dark", field: "logoDark" as const } : { slot: SPLASH_LOGO_SLOT, field: "logo" as const });

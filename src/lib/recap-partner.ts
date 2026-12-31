import { cache } from "react";
import { prisma } from "@/lib/db";

// Partenaire de l'animation « fin de match » (Administration › Partenaires) : après « Coup de sifflet final »,
// son logo complet apparaît 3 secondes avec une ligne de texte, puis se range en bas de l'écran des résultats.
// L'animation est sur fond noir : un seul logo, pour le thème sombre.

export const RECAP_PARTNER_SETTING = "ads:recap";
/** Le logo déposé est rangé avec les images des lots (même table, place réservée) */
export const RECAP_LOGO_SLOT = "recap-logo-dark";

export interface RecapPartner {
  enabled: boolean;
  /** Nom du partenaire (texte alternatif ; affiché en toutes lettres s'il n'y a pas de logo) */
  name: string;
  /** Une ligne sous le logo */
  text: string;
  /** Adresse du logo déposé (thème sombre) */
  logo: string;
  /** Site du partenaire, ouvert par un clic sur son logo en bas des résultats (vide : pas de lien) */
  url: string;
}

export const DEFAULT_RECAP_PARTNER: RecapPartner = { enabled: false, name: "", text: "", logo: "", url: "" };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function parseRecapPartner(v: unknown): RecapPartner {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { enabled: o.enabled === true, name: str(o.name, 60), text: str(o.text, 90), logo: str(o.logo, 300), url: str(o.url, 300) };
}

export const recapPartner = cache(async (): Promise<RecapPartner> => {
  const row = await prisma.appSetting.findUnique({ where: { key: RECAP_PARTNER_SETTING } }).catch(() => null);
  return parseRecapPartner(row?.value);
});

export const recapLogoSrc = (at: number) => `/api/recap-partner-logo?v=${at}`;

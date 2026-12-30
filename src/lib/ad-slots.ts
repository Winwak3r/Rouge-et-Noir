import { cache } from "react";
import { prisma } from "@/lib/db";
import { SLOTS, SPONSORS, type SlotId, type SponsorId } from "@/lib/sponsors";

// Contenu de chaque emplacement publicitaire, modifiable dans Administration › Partenaires :
// nom du partenaire, texte, lien, couleur, logo pour le thème clair et logo pour le thème sombre.
// Sans réglage, chaque emplacement garde son partenaire fictif.

export const AD_SLOTS_SETTING = "ads:slots";

export interface AdSlot {
  /** Nom du partenaire (texte alternatif du logo ; affiché en toutes lettres s'il n'y a pas de logo) */
  name: string;
  /** « Présenté par » à côté d'un titre, ou l'accroche du bandeau de l'accueil */
  text: string;
  /** Site du partenaire (vide : logo non cliquable) */
  url: string;
  /** Couleur principale du logo (contour du bandeau) */
  color: string;
  /** Logos déposés (adresses) pour le thème clair et le thème sombre */
  logo: string;
  logoDark: string;
  /** Logo complet (pictogramme et nom), pour « Nos partenaires » du pied de page : thème clair et thème sombre */
  fullLogo: string;
  fullLogoDark: string;
  /** Partenaire fictif d'origine : son logo dessiné sert tant que le nom n'a pas changé et qu'aucun logo n'est déposé */
  fake: SponsorId;
}

/** Texte par défaut de chaque emplacement */
export const SLOT_TEXT: Record<SlotId, string> = {
  homeNextMatch: "Présenté par",
  homeBand: "",
  matchPage: "Ton prono avec",
  standings: "Classement présenté par",
  news: "Présenté par",
};

export const defaultAdSlot = (slot: SlotId): AdSlot => {
  const s = SPONSORS[SLOTS[slot].sponsor];
  return { name: s.name, text: slot === "homeBand" ? s.tagline : SLOT_TEXT[slot], url: s.url, color: s.color, logo: "", logoDark: "", fullLogo: "", fullLogoDark: "", fake: s.id };
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function parseAdSlots(v: unknown): Record<SlotId, AdSlot> {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, Record<string, unknown> | undefined>;
  const out = {} as Record<SlotId, AdSlot>;
  for (const slot of Object.keys(SLOTS) as SlotId[]) {
    const d = defaultAdSlot(slot);
    const p: Record<string, unknown> = o[slot] && typeof o[slot] === "object" ? o[slot]! : {};
    const color = str(p.color, 7);
    out[slot] = {
      name: str(p.name, 60) || d.name,
      text: "text" in p ? str(p.text, 120) : d.text,
      url: "url" in p ? str(p.url, 300) : d.url,
      color: /^#[0-9a-f]{6}$/i.test(color) ? color : d.color,
      logo: str(p.logo, 300),
      logoDark: str(p.logoDark, 300),
      fullLogo: str(p.fullLogo, 300),
      fullLogoDark: str(p.fullLogoDark, 300),
      fake: d.fake,
    };
  }
  return out;
}

export const adSlots = cache(async (): Promise<Record<SlotId, AdSlot>> => {
  const row = await prisma.appSetting.findUnique({ where: { key: AD_SLOTS_SETTING } }).catch(() => null);
  return parseAdSlots(row?.value);
});

/** Image d'un logo d'emplacement (rangée avec les images des lots, place « ad-<emplacement>-<thème> ») */
// full : logo complet du pied de page (sinon le logo des emplacements)
export const adLogoKey = (slot: SlotId, dark: boolean, full = false) => `ad-${slot}-${full ? "full-" : ""}${dark ? "dark" : "light"}`;
export const adLogoSrc = (slot: SlotId, dark: boolean, at: number, full = false) =>
  `/api/ad-logo/${slot}?${full ? "kind=full&" : ""}${dark ? "theme=dark&" : ""}v=${at}`;
/** Champ du réglage où ranger l'adresse d'un logo */
export const adLogoField = (dark: boolean, full: boolean) =>
  (full ? (dark ? "fullLogoDark" : "fullLogo") : dark ? "logoDark" : "logo") as "logo" | "logoDark" | "fullLogo" | "fullLogoDark";
export const isSlotId = (v: string): v is SlotId => v in SLOTS;

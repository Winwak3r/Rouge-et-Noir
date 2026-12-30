import { cache } from "react";
import { prisma } from "@/lib/db";

// Partenaires (publicité). Pour l'instant des entreprises FICTIVES, pour essayer les emplacements :
// à remplacer par les vrais annonceurs (nom, logo, lien) quand les espaces seront vendus.
// Réglage « afficher / masquer » : Administration › Partenaires.

export const ADS_SETTING = "ads:enabled";

export type SponsorId = "kafe" | "krampouezh" | "hermine" | "mobilite" | "gwenn" | "thabor";

export interface Sponsor {
  id: SponsorId;
  name: string;
  /** Accroche courte (bandeau de l'accueil) */
  tagline: string;
  /** Lien de l'annonceur (vide : logo non cliquable) */
  url: string;
  /** Couleur principale du logo (contour du bandeau de l'accueil) */
  color: string;
}

export const SPONSORS: Record<SponsorId, Sponsor> = {
  kafe: { id: "kafe", name: "Kafe Roazhon", tagline: "Le café du coup d’envoi, torréfié à Rennes.", url: "", color: "#8b5a2b" },
  krampouezh: { id: "krampouezh", name: "Ty Krampouezh", tagline: "Galettes et crêpes, avant et après le match.", url: "", color: "#e9a23b" },
  hermine: { id: "hermine", name: "Hermine Assurances", tagline: "Votre défense centrale, au quotidien.", url: "", color: "#2f5596" },
  mobilite: { id: "mobilite", name: "Breizh Mobilité", tagline: "Location de vélos et de voitures pour aller au stade.", url: "", color: "#0f7c8c" },
  gwenn: { id: "gwenn", name: "Brasserie Gwenn", tagline: "Bières bretonnes de caractère. À consommer avec modération.", url: "", color: "#d99a1e" },
  thabor: { id: "thabor", name: "Optique du Thabor", tagline: "Pour ne rater aucun hors-jeu.", url: "", color: "#1b8f6a" },
};

/**
 * Emplacements, du plus visible au plus discret. Chaque emplacement a un seul partenaire à la fois
 * (exclusivité plus facile à vendre, et moins de bruit visuel pour les joueurs).
 */
export const SLOTS = {
  /** Accueil, à côté du titre « Prochain(s) match(s) » : la page la plus vue */
  homeNextMatch: { sponsor: "kafe", label: "Accueil · Prochain match" },
  /** Accueil, bandeau fin entre les prochains matchs et le calendrier */
  homeBand: { sponsor: "mobilite", label: "Accueil · Bandeau" },
  /** Page de saisie d'un pronostic, en bas : vue à chaque pronostic */
  matchPage: { sponsor: "krampouezh", label: "Page du pronostic" },
  /** Mes Ligues, au-dessus du classement */
  standings: { sponsor: "hermine", label: "Mes Ligues · Classement" },
  /** La zone mixte (actus), à côté du titre */
  news: { sponsor: "thabor", label: "La zone mixte" },
} as const satisfies Record<string, { sponsor: SponsorId; label: string }>;
export type SlotId = keyof typeof SLOTS;

/** Pied de page : tous les partenaires */
export const FOOTER_SPONSORS: SponsorId[] = ["kafe", "krampouezh", "hermine", "mobilite", "gwenn", "thabor"];

/** Les emplacements publicitaires sont-ils affichés ? (affichés par défaut) */
export const adsEnabled = cache(async (): Promise<boolean> => {
  const row = await prisma.appSetting.findUnique({ where: { key: ADS_SETTING } }).catch(() => null);
  return row ? row.value !== false : true;
});

export const slotSponsor = (slot: SlotId): Sponsor => SPONSORS[SLOTS[slot].sponsor];

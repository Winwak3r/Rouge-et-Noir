import { prisma } from "@/lib/db";

// Récompenses de la saison du Général R&N (bandeau de « Mes Ligues »), réglées dans Administration › Récompenses.

export const GENERAL_REWARDS_SETTING = "general:rewards";

export interface GeneralReward {
  /** Illustration : un émoji, ou l'adresse d'une image (https://… ou /…) */
  picture: string;
  /** Ce qui est gagné, ex. « Un maillot du Stade Rennais » */
  title: string;
  /** Texte du bouton, ex. « Découvrir le maillot » (pas de bouton sans lien) */
  cta: string;
  /** Lien vers le commerce participant ou le lot */
  url: string;
}

export interface GeneralRewards {
  heading: string;
  intro: string;
  places: [GeneralReward, GeneralReward, GeneralReward];
}

export const DEFAULT_GENERAL_REWARDS: GeneralRewards = {
  heading: "Les récompenses de la saison",
  intro: "Les meilleurs joueurs du Général R&N seront récompensés en fin de saison !",
  places: [
    { picture: "👕", title: "Un maillot du Stade Rennais", cta: "Découvrir le maillot", url: "" },
    { picture: "🎁", title: "Un bon d’achat chez Mathilde Lakdhar", cta: "Découvrir le commerce", url: "" },
    { picture: "💈", title: "Une coupe au salon de Maxime Lefeuvre", cta: "Découvrir le salon", url: "" },
  ],
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Lecture tolérante (valeurs manquantes : celles par défaut) */
export function parseGeneralRewards(v: unknown): GeneralRewards {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const list = Array.isArray(o.places) ? o.places : [];
  const places = DEFAULT_GENERAL_REWARDS.places.map((d, i) => {
    const p = (list[i] && typeof list[i] === "object" ? list[i] : {}) as Record<string, unknown>;
    return {
      picture: "picture" in p ? str(p.picture, 300) : d.picture,
      title: "title" in p ? str(p.title, 80) : d.title,
      cta: "cta" in p ? str(p.cta, 40) : d.cta,
      url: "url" in p ? str(p.url, 300) : d.url,
    };
  }) as GeneralRewards["places"];
  return {
    // Sans année de saison (« 2026-2027 ») : le bandeau reste valable d'une saison à l'autre
    heading: ("heading" in o ? str(o.heading, 60).replace(/\s*\d{4}\s*[-–/]\s*\d{2,4}\s*/g, " ").trim() : "") || DEFAULT_GENERAL_REWARDS.heading,
    intro: "intro" in o ? str(o.intro, 160) : DEFAULT_GENERAL_REWARDS.intro,
    places,
  };
}

export async function generalRewards(): Promise<GeneralRewards> {
  const row = await prisma.appSetting.findUnique({ where: { key: GENERAL_REWARDS_SETTING } }).catch(() => null);
  return parseGeneralRewards(row?.value);
}

/** Adresse web sûre (https), ou null */
export function safeUrl(input: string): string | null {
  const v = input.trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** L'illustration est-elle une image (et non un émoji) ? */
export const isPictureUrl = (p: string) => /^(https:\/\/|\/)/.test(p);

/** Adresse d'une image déposée pour un lot (la date dans l'adresse permet une mise en cache longue) */
export const generalRewardImageSrc = (slot: string, at: number) => `/api/general-reward-image/${slot}?v=${at}`;
export const isUploadedPicture = (p: string) => p.startsWith("/api/general-reward-image/");

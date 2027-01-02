// La Boutique des Triskells : catalogue (prix, limites, stocks par saison).
// Les cadeaux réels sont des lots d'exemple : à ajuster ici (nom, prix, stock) quand le catalogue définitif est prêt.

export type ShopKind = "bonus" | "draw" | "gift" | "cosmetic";

export interface ShopItem {
  id: string;
  kind: ShopKind;
  name: string;
  description: string;
  cost: number;
  emoji: string;
  /** Achats permis par joueur et par saison (cadeaux réels : 1 cadeau en tout par saison) */
  perSeason?: number;
  /** Stock pour toute la saison, tous joueurs confondus (cadeaux réels) */
  stock?: number;
  /** false : affiché « Bientôt disponible » */
  available: boolean;
  /** Thème personnel : acheté une fois, gardé pour toujours (clé utilisée par le CSS : data-wp-user) */
  wallpaper?: string;
}

export const SHOP: ShopItem[] = [
  {
    id: "tresor",
    kind: "bonus",
    name: "Trésor du Terroir supplémentaire",
    description: "Le trésor de ton choix, ajouté tout de suite dans la ligue de ton choix.",
    cost: 360,
    emoji: "🏺",
    perSeason: 1,
    available: true,
  },
  {
    id: "tirage-noel",
    kind: "draw",
    name: "Une chance au tirage de Noël",
    description: "Un lot offert par un partenaire, annoncé avant le tirage.",
    cost: 150,
    emoji: "🎄",
    available: true,
  },
  {
    id: "pack",
    kind: "gift",
    name: "Pack Rouge & Noir",
    description: "Autocollants et porte-clés aux couleurs du site.",
    cost: 750,
    emoji: "🔑",
    stock: 10,
    available: true,
  },
  {
    id: "echarpe",
    kind: "gift",
    name: "Écharpe du Stade Rennais",
    description: "L’écharpe officielle du club, pour le Roazhon Park.",
    cost: 1300,
    emoji: "🧣",
    stock: 3,
    available: true,
  },
  {
    id: "maillot",
    kind: "gift",
    name: "Maillot domicile floqué",
    description: "Le maillot domicile du SRFC de la saison, floqué à ton nom.",
    cost: 2400,
    emoji: "👕",
    stock: 1,
    available: true,
  },

  {
    id: "fond-third",
    kind: "cosmetic",
    name: "Thème « Maillot third »",
    description: "Aux couleurs du maillot third : quelques points dans deux coins et une grande hermine bretonne. Rose et noir en thème clair, nuit prune et rose en thème sombre.",
    cost: 50,
    emoji: "🩷",
    available: true,
    wallpaper: "third",
  },
  {
    id: "fond-terrain",
    kind: "cosmetic",
    name: "Thème « Le golf »",
    description: "La célébration du golf dessinée au crayon, face au but, dans la surface de réparation tracée sur la pelouse. Tout le site prend la couleur du gazon : vert tendre en thème clair, vert profond en thème sombre.",
    cost: 50,
    emoji: "⛳",
    available: true,
    wallpaper: "terrain",
  },
  {
    id: "fond-anim-neige",
    kind: "cosmetic",
    name: "Thème « Neige de Noël »",
    description: "Animé. Les flocons tombent sur les tuiles et en bas de l’écran, quelques points lumineux brillent dans le ciel et des bonnets de Père Noël coiffent les tuiles.",
    cost: 75,
    emoji: "❄️",
    available: true,
    wallpaper: "anim-neige",
  },
  {
    id: "fond-anim-crachin",
    kind: "cosmetic",
    name: "Thème « Crachin breton »",
    description: "Animé. Une pluie fine en biais et des ronds dans les flaques en bas de l’écran.",
    cost: 75,
    emoji: "🌧️",
    available: true,
    wallpaper: "anim-crachin",
  },
  {
    id: "fond-anim-confettis",
    kind: "cosmetic",
    name: "Thème « Confettis de victoire »",
    description: "Animé. Une pluie de confettis rouges et noirs qui tournoient.",
    cost: 75,
    emoji: "🎉",
    available: true,
    wallpaper: "anim-confettis",
  },
  {
    id: "fond-anim-fumis",
    kind: "cosmetic",
    name: "Thème « Fumigènes »",
    description: "Animé. Deux torches allumées dans les coins du bas : flamme qui crépite, étincelles et épaisse fumée rouge qui monte en volutes et dérive avec le vent.",
    cost: 75,
    emoji: "🔥",
    available: true,
    wallpaper: "anim-fumis",
  },
  {
    id: "fond-anim-1901",
    kind: "cosmetic",
    name: "Thème « 1901 »",
    description: "Animé. L’année de fondation du club en grands chiffres au trait : un projecteur au fond de l’image les éclaire un par un, puis tous ensemble. Ivoire en thème clair, nuit noire en thème sombre.",
    cost: 75,
    emoji: "🔦",
    available: true,
    wallpaper: "anim-1901",
  },
  {
    id: "fond-anim-lignes",
    kind: "cosmetic",
    name: "Thème « Les lignes du stade »",
    description: "Animé. Le Roazhon Park au centre de son enceinte dessinée au trait : les anneaux respirent doucement et un point rouge fait le tour du stade. Ivoire en thème clair, nuit noire en thème sombre.",
    cost: 75,
    emoji: "🏟️",
    available: true,
    wallpaper: "anim-lignes",
  },
  {
    id: "fond-trame",
    kind: "cosmetic",
    name: "Thème « La cible »",
    description: "Un joueur qui salue le public et des petits points rouges dans deux coins, aux couleurs du club. Le joueur dessiné au crayon, sur fond blanc en thème clair et sur fond noir en thème sombre.",
    cost: 50,
    emoji: "🔴",
    available: true,
    wallpaper: "trame",
  },
  {
    id: "fond-125-ans",
    kind: "cosmetic",
    name: "Thème « 125 ans »",
    description: "Pour les 125 ans du club : un joueur de dos, bras ouverts face au public, dessiné au crayon, avec des points bordeaux dans deux coins. Ivoire et bordeaux en thème clair, nuit bordeaux en thème sombre.",
    cost: 50,
    emoji: "🎂",
    available: true,
    wallpaper: "ans125",
  },
];

// Ordre d'affichage de la boutique
export const SHOP_SECTIONS: { kind: ShopKind; title: string; intro: string }[] = [
  { kind: "cosmetic", title: "Thèmes", intro: "Essaie-les avant d’acheter. Achetés une fois, à toi pour toujours. Change de thème quand tu veux dans Mon compte." },
  { kind: "bonus", title: "Bonus dans le jeu", intro: "Appliqués tout de suite." },
  { kind: "draw", title: "Le tirage de Noël", intro: "Une chance par joueur." },
  { kind: "gift", title: "Cadeaux", intro: "Stock limité chaque saison, un seul cadeau par joueur et par saison. Envoi en point de retrait ou remise en main propre à Rennes." },
];

export const shopItem = (id: string) => SHOP.find((i) => i.id === id) ?? null;

/** « Thème « X » » → « X » */
export const themeName = (name: string) => name.replace(/^Thème « (.*) »$/, "$1");

/** Thèmes personnels vendus dans la boutique. */
export const SHOP_WALLPAPERS = SHOP.filter((i) => i.wallpaper).map((i) => ({ itemId: i.id, key: i.wallpaper as string, name: i.name.replace(/^Thème « (.*) »$/, "$1") }));

/** Tailles du maillot floqué (choisies à l'échange) */
export const JERSEY_SIZES = [
  ...["6 ans", "8 ans", "10 ans", "12 ans", "14 ans"].map((t) => `Junior - ${t}`),
  ...["XS", "S", "M", "L", "XL", "XXL"].map((t) => `Adulte - ${t}`),
];
/** Articles qui demandent une taille */
export const SIZED_ITEMS = new Set(["maillot"]);

// Réglages des articles depuis Administration › Boutique : nom, description, prix, stock, disponibilité
export const SHOP_SETTING = "shop:items";
export type ShopOverride = Partial<Pick<ShopItem, "name" | "description" | "cost" | "stock" | "available">> & { noStock?: boolean };

export function applyShopOverrides(v: unknown): ShopItem[] {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, ShopOverride | undefined>;
  return SHOP.map((item) => {
    const p = o[item.id];
    if (!p || typeof p !== "object") return item;
    const next: ShopItem = { ...item };
    if (typeof p.name === "string" && p.name.trim()) next.name = p.name.trim().slice(0, 80);
    if (typeof p.description === "string") next.description = p.description.trim().slice(0, 300);
    if (typeof p.cost === "number" && Number.isFinite(p.cost) && p.cost >= 0) next.cost = Math.round(p.cost);
    if (p.noStock) delete next.stock;
    else if (typeof p.stock === "number" && Number.isFinite(p.stock) && p.stock >= 0) next.stock = Math.round(p.stock);
    if (typeof p.available === "boolean") next.available = p.available;
    return next;
  });
}

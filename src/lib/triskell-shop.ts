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
    id: "fond-kop",
    kind: "cosmetic",
    name: "Thème « Le Kop »",
    description: "Une trame de points rouges qui gronde depuis les coins de l’écran, comme une tribune en fusion. Blanc en thème clair, noir en thème sombre.",
    cost: 50,
    emoji: "🔴",
    available: true,
    wallpaper: "kop",
  },

  {
    id: "fond-terrain",
    kind: "cosmetic",
    name: "Thème « Le Terrain »",
    description: "La pelouse vue des tribunes : bandes de tonte, ligne médiane et rond central. Tout le site prend la couleur du gazon.",
    cost: 50,
    emoji: "🏟️",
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
    id: "fond-tactique",
    kind: "cosmetic",
    name: "Thème « Tableau tactique »",
    description: "Croix, ronds et flèches du tableau du coach : en vert sur fond clair, à la craie sur fond vert très foncé en thème sombre.",
    cost: 50,
    emoji: "📋",
    available: true,
    wallpaper: "tactique",
  },
  {
    id: "fond-envoi",
    kind: "cosmetic",
    name: "Thème « Coup d’envoi »",
    description: "Le rond central vu au ras de la pelouse : sous les projecteurs en thème sombre, en plein soleil en thème clair, encadré de bandes et de points rouges.",
    cost: 50,
    emoji: "⚽",
    available: true,
    wallpaper: "envoi",
  },
  {
    id: "fond-trame",
    kind: "cosmetic",
    name: "Thème « Rouge & Noir »",
    description: "Trame de points rouges et bandes obliques rouge et noir dans les coins, centre dégagé : sobre et aux couleurs du club.",
    cost: 50,
    emoji: "🔴",
    available: true,
    wallpaper: "trame",
  },
  {
    id: "fond-anim-fete",
    kind: "cosmetic",
    name: "Thème « Fête Rouge & Noir »",
    description: "Animé. Pluie de confettis rouges et noirs entre bandes obliques et trames de points ; en thème sombre, fumigènes rouge et gris et projecteur allumé.",
    cost: 75,
    emoji: "🎊",
    available: true,
    wallpaper: "anim-fete",
  },
  {
    id: "fond-anim-projecteurs",
    kind: "cosmetic",
    name: "Thème « Sous les projecteurs »",
    description: "Animé. Le toit du stade en arc, ses rampes de projecteurs et ses panneaux rouges ; les faisceaux balayent la brume. Nuit et fumigènes rouges en thème sombre, ciel blanc et charpente en clair.",
    cost: 75,
    emoji: "💡",
    available: true,
    wallpaper: "anim-projecteurs",
  },
  {
    id: "fond-anim-soir",
    kind: "cosmetic",
    name: "Thème « Soir de match »",
    description: "Animé, thème sombre uniquement. Projecteurs du stade, faisceaux qui balayent la pelouse et drapeaux bretons au vent autour de la bannière du club.",
    cost: 75,
    emoji: "🏟️",
    available: true,
    wallpaper: "anim-soir",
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

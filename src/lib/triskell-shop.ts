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
  /** Fond d'écran personnel : acheté une fois, gardé pour toujours (clé utilisée par le CSS : data-wp-user) */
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
    name: "Fond d’écran « Le Kop »",
    description: "Une trame de points rouges qui gronde depuis les coins de l’écran, comme une tribune en fusion. Blanc en thème clair, noir en thème sombre.",
    cost: 50,
    emoji: "🔴",
    available: true,
    wallpaper: "kop",
  },

  {
    id: "fond-terrain",
    kind: "cosmetic",
    name: "Fond d’écran « Le Terrain »",
    description: "La pelouse vue des tribunes : bandes de tonte, ligne médiane et rond central. Tout le site prend la couleur du gazon.",
    cost: 50,
    emoji: "🏟️",
    available: true,
    wallpaper: "terrain",
  },
  {
    id: "fond-anim-neige",
    kind: "cosmetic",
    name: "Fond d’écran « Neige de Noël »",
    description: "Animé. Les flocons tombent et forment un tas en bas de l’écran, qui fond puis se reforme.",
    cost: 75,
    emoji: "❄️",
    available: true,
    wallpaper: "anim-neige",
  },
  {
    id: "fond-anim-crachin",
    kind: "cosmetic",
    name: "Fond d’écran « Crachin breton »",
    description: "Animé. Une pluie fine en biais et des ronds dans les flaques en bas de l’écran.",
    cost: 75,
    emoji: "🌧️",
    available: true,
    wallpaper: "anim-crachin",
  },
  {
    id: "fond-anim-confettis",
    kind: "cosmetic",
    name: "Fond d’écran « Confettis de victoire »",
    description: "Animé. Une pluie de confettis rouges et noirs qui tournoient.",
    cost: 75,
    emoji: "🎉",
    available: true,
    wallpaper: "anim-confettis",
  },
  {
    id: "fond-anim-fumis",
    kind: "cosmetic",
    name: "Fond d’écran « Fumigènes »",
    description: "Animé. Des nuages rouges qui montent doucement depuis le bas de l’écran, ambiance tribune.",
    cost: 75,
    emoji: "🔥",
    available: true,
    wallpaper: "anim-fumis",
  },
  {
    id: "fond-tactique",
    kind: "cosmetic",
    name: "Fond d’écran « Tableau tactique »",
    description: "Croix, ronds et flèches du tableau du coach : en vert sur fond clair, à la craie sur fond vert très foncé en thème sombre.",
    cost: 50,
    emoji: "📋",
    available: true,
    wallpaper: "tactique",
  },



];

// Ordre d'affichage de la boutique
export const SHOP_SECTIONS: { kind: ShopKind; title: string; intro: string }[] = [
  { kind: "cosmetic", title: "Fonds d’écran", intro: "Achetés une fois, à toi pour toujours. Change de fond quand tu veux dans Mon compte." },
  { kind: "bonus", title: "Bonus dans le jeu", intro: "Appliqués tout de suite." },
  { kind: "draw", title: "Le tirage de Noël", intro: "Une chance par joueur." },
  { kind: "gift", title: "Cadeaux", intro: "Stock limité chaque saison, un seul cadeau par joueur et par saison. Envoi en point de retrait ou remise en main propre à Rennes." },
];

export const shopItem = (id: string) => SHOP.find((i) => i.id === id) ?? null;

/** Fonds d'écran personnels vendus dans la boutique. */
export const SHOP_WALLPAPERS = SHOP.filter((i) => i.wallpaper).map((i) => ({ itemId: i.id, key: i.wallpaper as string, name: i.name.replace(/^Fond d’écran « (.*) »$/, "$1") }));

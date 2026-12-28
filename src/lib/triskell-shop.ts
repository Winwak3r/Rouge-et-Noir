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
    description: "Le trésor de ton choix, ajouté tout de suite à ton stock dans la ligue de ton choix.",
    cost: 360,
    emoji: "🏺",
    perSeason: 1,
    available: true,
  },
  {
    id: "tirage-noel",
    kind: "draw",
    name: "Une chance au tirage de Noël",
    description: "Tirage au sort vers le 21 décembre parmi les joueurs qui ont leur ticket. Lot offert par un partenaire, annoncé avant le tirage.",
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
    id: "fond-maisons",
    kind: "cosmetic",
    name: "Fond d’écran « Les maisons à pans de bois »",
    description: "Les façades à colombages du vieux Rennes, accolées et un peu de travers. En thème clair et sombre.",
    cost: 50,
    emoji: "🏘️",
    available: true,
    wallpaper: "maisons",
  },
  {
    id: "fond-roazhon",
    kind: "cosmetic",
    name: "Fond d’écran « Roazhon Park »",
    description: "L’entrée du Roazhon Park en grand, et tout le site en bleu nuit. Thème sombre uniquement : en thème clair, le fond du site reste.",
    cost: 75,
    emoji: "🏟️",
    available: true,
    wallpaper: "roazhon",
  },
  {
    id: "couleur-or",
    kind: "cosmetic",
    name: "Pseudo en or",
    description: "Ton pseudo en or dans tous les classements, toute la saison.",
    cost: 280,
    emoji: "✨",
    perSeason: 1,
    available: false,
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
  {
    id: "fond-menhirs",
    kind: "cosmetic",
    name: "Fond d’écran « Les Menhirs »",
    description: "Les alignements de Carnac, en motif discret. En thème clair et sombre.",
    cost: 50,
    emoji: "🗿",
    available: true,
    wallpaper: "menhirs",
  },
  {
    id: "cadre",
    kind: "cosmetic",
    name: "Cadre Rouge & Noir",
    description: "Un cadre rouge et noir autour de ta photo de profil.",
    cost: 150,
    emoji: "🟥",
    available: false,
  },
  {
    id: "titre",
    kind: "cosmetic",
    name: "Titre sous ton pseudo",
    description: "« Fidèle du Roazhon », « Jamais un oubli »… affiché sur ton profil.",
    cost: 100,
    emoji: "🏷️",
    available: false,
  },
];

export const SHOP_SECTIONS: { kind: ShopKind; title: string; intro: string }[] = [
  { kind: "bonus", title: "Bonus dans le jeu", intro: "Appliqués tout de suite." },
  { kind: "draw", title: "Le tirage de Noël", intro: "Une seule chance par joueur et par tirage." },
  { kind: "gift", title: "Cadeaux", intro: "Stock limité chaque saison, un seul cadeau par joueur et par saison. Envoi en point de retrait ou remise en main propre à Rennes." },
  { kind: "cosmetic", title: "Personnalisation", intro: "Achetés une fois, à toi pour toujours. Choisis ton fond d’écran dans Mon compte." },
];

export const shopItem = (id: string) => SHOP.find((i) => i.id === id) ?? null;

/** Fonds d'écran personnels vendus dans la boutique. */
export const SHOP_WALLPAPERS = SHOP.filter((i) => i.wallpaper).map((i) => ({ itemId: i.id, key: i.wallpaper as string, name: i.name.replace(/^Fond d’écran « (.*) »$/, "$1") }));

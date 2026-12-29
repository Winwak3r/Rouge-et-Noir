// Lots du Général R&N tels qu'affichés sous le podium (module sans accès à la base : utilisable côté navigateur).

export interface Prize {
  rank: 1 | 2 | 3;
  /** Émoji, ou adresse d'une image */
  picture: string;
  /** Le lot, ex. « Un maillot officiel » */
  title: string;
  /** Le commerce qui l'offre */
  partner: string;
  /** Présentation du commerce (fiche) */
  about: string;
  /** Adresse (fiche : lien vers la carte) */
  address: string;
  /** Avantage pour les joueurs, ex. « −10 % avec le code ROUGEETNOIR » */
  perk: string;
  /** Site ou page du commerce */
  url: string;
  /** Texte du bouton vers le site */
  cta: string;
}

/** L'illustration est-elle une image (et non un émoji) ? */
export const isPictureUrl = (p: string) => /^(https:\/\/|\/)/.test(p);

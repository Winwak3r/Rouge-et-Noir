// Textes du site modifiables par les administrateurs (crayon en haut à droite des tuiles).
// Chaque tuile a un identifiant, des champs avec leur texte d'origine et, si besoin, des variables
// ({exact}, {SRFC}…) remplacées à l'affichage par les valeurs du moment (barème actif, nom du club…).
// Seuls les champs modifiés sont enregistrés (AppSetting « txt:<id> ») : un champ remis à son texte
// d'origine suit à nouveau les évolutions du code.
//
// Mise en forme possible dans les textes : **gras**, *italique*, ligne vide = nouveau paragraphe,
// lignes commençant par « - » = liste à puces.

export interface TextFieldDef {
  label: string;
  default: string;
  /** Une seule ligne, sans paragraphes ni puces (titres, libellés). */
  inline?: boolean;
}

export interface TextTileDef {
  /** Nom de la tuile dans la fenêtre de modification. */
  name: string;
  fields: Record<string, TextFieldDef>;
  /** Variables utilisables, avec leur description. {SRFC} est toujours disponible. */
  vars?: Record<string, string>;
}

const SRFC_VAR = { SRFC: "nom du club (« Stade Rennais F.C. » sur ordinateur, « SRFC » sur téléphone)" };

export const SITE_TEXTS = {
  // ─── Règles du jeu ───
  "regles.score": {
    name: "Règles · Le score",
    vars: {
      ...SRFC_VAR,
      exact: "points d’un score exact",
      base_ko: "« après prolongation » ou « à la fin du temps réglementaire » (selon le barème)",
    },
    fields: {
      title: { label: "Titre", default: "Le score", inline: true },
      intro: {
        label: "Introduction",
        default:
          "Pour chaque match du {SRFC}, pronostique le nombre de buts de Rennes et de l’adversaire. Les catégories ne se cumulent pas : un score exact rapporte {exact} points au total.",
      },
      row_exact: { label: "Tableau · ligne 1", default: "Score exact", inline: true },
      row_goaldiff: { label: "Tableau · ligne 2", default: "Bon résultat et bon écart de buts", inline: true },
      row_outcome: { label: "Tableau · ligne 3", default: "Bon résultat, mauvais écart", inline: true },
      row_wrong: { label: "Tableau · ligne 4", default: "Mauvais résultat", inline: true },
      row_missing: { label: "Tableau · ligne 5", default: "Aucun pronostic avant le coup d’envoi", inline: true },
      knockout: {
        label: "Matchs à élimination directe",
        default: "Matchs à élimination directe : on retient le score {base_ko}. Les tirs au but ne comptent jamais.",
      },
    },
  },
  "regles.buteur": {
    name: "Règles · Le buteur rennais",
    vars: {
      ...SRFC_VAR,
      diviseur: "diviseur de la cote",
      min: "bonus minimum (ex. « +1 point »)",
      max: "bonus maximum",
      ex1: "calcul de l’exemple 1 (4,60 ÷ diviseur)",
      ex1_bonus: "bonus de l’exemple 1",
      ex2: "calcul de l’exemple 2 (5,76 ÷ diviseur)",
      ex2_bonus: "bonus de l’exemple 2",
      sans_cote: "phrase sur le joueur sans cote (selon le barème)",
      aucun_pts: "points de « Aucun buteur rennais »",
    },
    fields: {
      title: { label: "Titre", default: "Le buteur rennais", inline: true },
      body: {
        label: "Principe",
        default:
          "Choisis un joueur rennais. S’il marque, tu gagnes un bonus égal à sa cote « buteur » divisée par {diviseur}, arrondie à l’entier le plus proche (minimum {min}, maximum {max}). La cote est figée au coup d’envoi. Les buts contre son camp et les tirs au but ne comptent pas.",
      },
      examples: {
        label: "Exemples",
        default:
          "Exemples : cote de 4,60 → 4,60 ÷ {diviseur} = {ex1} → bonus de {ex1_bonus} points ; cote de 5,76 → {ex2} → bonus de {ex2_bonus} points. {sans_cote}",
      },
      no_scorer: {
        label: "Aucun buteur rennais (affiché si ce pari rapporte des points)",
        default:
          "Si tu pronostiques **0 but** pour le {SRFC}, ton pari devient automatiquement « Aucun buteur rennais » : {aucun_pts} si aucun joueur rennais ne marque. Un but contre son camp d’un adversaire ne compte pas comme un but rennais. Dès que tu pronostiques au moins un but rennais, tu choisis un buteur (« Aucun buteur » n’est plus possible). Sans buteur choisi, pas de bonus.",
      },
    },
  },
  "regles.classement": {
    name: "Règles · Classement",
    fields: {
      title: { label: "Titre", default: "Classement", inline: true },
      body: {
        label: "Texte",
        default:
          "Classement par points. En cas d’égalité : 1) le plus de scores exacts, 2) le plus de buteurs trouvés, 3) le plus de bons écarts. Si l’égalité persiste, les participants sont ex æquo.",
      },
    },
  },
  "regles.tresors": {
    name: "Règles · Les Trésors du Terroir",
    vars: { ...SRFC_VAR },
    fields: {
      title: { label: "Titre", default: "Les Trésors du Terroir", inline: true },
      intro: {
        label: "Introduction",
        default: "Trois bonus à jouer pendant la saison, **dans chacune de tes ligues** : chaque ligue te donne son propre stock.",
      },
      menhirs: {
        label: "Menhirs Bretons", inline: true,
        default: "+2 points si le {SRFC} n’encaisse aucun but (score final du match), quel que soit ton pronostic.",
      },
      crepe: {
        label: "Crêpe flambée", inline: true,
        default: "les points de ton buteur sont doublés s’il marque (il faut avoir choisi un buteur rennais).",
      },
      bigouden: {
        label: "Bigoudène", inline: true,
        default: "les points de ton score sont doublés (exact 4 → 8, bon écart 2 → 4, bon résultat 1 → 2). Un mauvais score n’est pas doublé.",
      },
      rules: {
        label: "Conditions",
        default: [
          "- Un bonus se joue dans le formulaire du pronostic, avant le verrouillage du match, et s’applique à la **ligue affichée**.",
          "- Un seul bonus par match et par ligue. Tant que le match n’est pas verrouillé, tu peux le retirer ou en changer : il t’est rendu.",
          "- Il faut un pronostic de score ; la Crêpe flambée demande aussi un buteur (pas « Aucun buteur rennais »).",
          "- **Pas de trésor en Coupe de France** : les bonus se jouent uniquement en Ligue 1 et en Europa League.",
          "- Match annulé : le bonus est rendu. Les bonus non utilisés sont perdus en fin de saison.",
          "- Les points des bonus comptent dans le classement de la ligue où ils ont été joués, pas dans le classement Général R&N.",
        ].join("\n"),
      },
    },
  },
  "regles.ligues": {
    name: "Règles · Ligues",
    fields: {
      title: { label: "Titre", default: "Ligues", inline: true },
      body: {
        label: "Texte",
        default: [
          "- Les pronostics se jouent entre amis, dans des **ligues**. Tu peux participer à **3 ligues au maximum**, que tu les aies créées ou rejointes.",
          "- À 3 ligues, il faut d’abord en quitter une (« Ligues » › « Quitter ») pour pouvoir en rejoindre ou en créer une autre.",
          "- On rejoint une ligue avec son **code**, son **lien d’invitation** ou son **QR code**, fournis par un administrateur de la ligue.",
          "- Le créateur d’une ligue en est l’administrateur : il choisit son nom, sa photo, sa description et les **compétitions jouées**, invite les joueurs, peut nommer d’autres administrateurs, désactiver ou retirer un joueur.",
          "- Dans une ligue, **tout le monde part de 0 point** à sa création : seuls les matchs joués ensuite, dans ses compétitions, comptent dans son classement. Tes pronostics, eux, valent pour toutes tes ligues.",
          "- La ligue « Par défaut » (choisie dans « Ligues ») est celle affichée à chaque connexion.",
          "- Le classement « Général R&N » réunit tous les joueurs du site, dès le résultat définitif du premier match qu’ils ont pronostiqué, sur toute la saison.",
        ].join("\n"),
      },
    },
  },
  "regles.verrouillage": {
    name: "Règles · Verrouillage et confidentialité",
    fields: {
      title: { label: "Titre", default: "Verrouillage et confidentialité", inline: true },
      body: {
        label: "Texte",
        default:
          "Tu peux modifier ton pronostic jusqu’au coup d’envoi officiel. Ensuite, il est verrouillé et les pronostics de tous les participants deviennent visibles. En cas de report, la nouvelle heure fait foi. Les matchs joués avant ton inscription ne comptent pas.",
      },
    },
  },

  // ─── Pages d'information ───
  "info.mentions": {
    name: "Mentions légales",
    fields: {
      body: {
        label: "Texte",
        default:
          "Rouge & Noir est un jeu de pronostics entre amis, gratuit et non officiel. Il n’est ni affilié, ni soutenu, ni sponsorisé par le Stade Rennais FC, la Ligue de Football Professionnel, l’UEFA ou la Fédération Française de Football. Les noms, logos et marques cités appartiennent à leurs propriétaires respectifs.",
      },
    },
  },
  "info.donnees": {
    name: "Mentions légales · Données personnelles",
    fields: {
      title: { label: "Titre", default: "Données personnelles", inline: true },
      body: {
        label: "Texte",
        default: [
          "Rouge & Noir traite des données personnelles dans le respect du **Règlement général sur la protection des données** (RGPD, règlement (UE) 2016/679) et de la **loi Informatique et Libertés** n° 78-17 du 6 janvier 1978 modifiée.",
          "**Responsable du traitement** : l’éditeur du site Rouge & Noir, joignable depuis la page Contact.",
          "**Données collectées**",
          "- Compte : pseudo, adresse e-mail, mot de passe (enregistré chiffré, jamais lisible), photo de profil facultative.\n" +
            "- Jeu : pronostics, points, classements, ligues, Triskells et achats dans la boutique.\n" +
            "- Coordonnées facultatives : prénom, nom, téléphone et adresse postale, demandés uniquement pour te contacter et t’envoyer un lot remporté.\n" +
            "- Technique : cookies nécessaires au fonctionnement (connexion, thème, invitation à une ligue) et abonnements aux notifications que tu actives.",
          "**Pourquoi** : faire fonctionner le jeu et ton compte (exécution du service), t’envoyer les e-mails utiles (confirmation d’adresse, rappels si tu les actives), te prévenir et te remettre un lot gagné (avec ton accord, en remplissant ces champs).",
          "**Qui y a accès** : les administrateurs du site uniquement. Les autres joueurs ne voient que ton pseudo, ta photo, tes pronostics après le coup d’envoi et tes résultats. Aucune donnée n’est vendue ni utilisée pour de la publicité. Prestataires techniques : Vercel (hébergement), Neon (base de données) et Resend (envoi des e-mails), avec les garanties prévues par le RGPD.",
          "**Durée de conservation** : tant que ton compte existe. Les coordonnées facultatives peuvent être effacées à tout moment dans « Mon compte › Mes coordonnées » ; l’adresse indiquée pour un cadeau est effacée après son envoi.",
          "**Tes droits** : accès, rectification, effacement, limitation, opposition et portabilité de tes données (articles 15 à 21 du RGPD). Pour les exercer ou supprimer ton compte, écris-nous depuis la page Contact. Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL (cnil.fr).",
          "**Cookies** : le site n’utilise que des cookies indispensables à son fonctionnement, sans mesure d’audience ni publicité ; ils ne demandent donc pas de consentement.",
        ].join("\n\n"),
      },
    },
  },
  "info.contact": {
    name: "Contact",
    fields: {
      intro: { label: "Texte au-dessus de l’adresse", default: "Un bug, une idée d’amélioration ?" },
    },
  },
  "info.partenaires": {
    name: "Données et partenaires",
    fields: {
      list: {
        label: "Liste (une ligne par donnée : « Donnée | Source »)",
        default: [
          "Calendrier, résultats, compositions et classements | ESPN",
          "Cotes des buteurs et du match | Bet365, via ESPN",
          "Actualités du club | Presse locale, staderennais.com, L’Équipe, So Foot (via Bing et Google Actualités)",
          "Vidéo « Le lundi, c’est Rauzy » | ICI Armorique (YouTube)",
          "Transferts officiels | API-Football",
          "Photos des joueurs | API-Football",
          "Hébergement | Vercel",
          "Base de données | Neon",
        ].join("\n"),
      },
    },
  },

  // ─── Ligues ───
  "ligues.rejoindre": {
    name: "Ligues · Rejoindre une ligue",
    fields: {
      title: { label: "Titre", default: "Rejoindre une ligue", inline: true },
      body: { label: "Texte", default: "Saisis le code d’invitation que t’a donné l’administrateur de la ligue." },
    },
  },
  "ligues.creer": {
    name: "Ligues · Créer une ligue",
    fields: {
      title: { label: "Titre", default: "Créer une ligue", inline: true },
      body: { label: "Texte", default: "Tu en deviens l’administrateur et tu invites tes amis, ta famille ou tes collègues." },
    },
  },
} satisfies Record<string, TextTileDef>;

export type TileId = keyof typeof SITE_TEXTS;
export type FieldOf<T extends TileId> = keyof (typeof SITE_TEXTS)[T]["fields"] & string;

export const SITE_TEXT_PREFIX = "txt:";
export const MAX_TEXT_LENGTH = 6000;

export function isTileId(id: string): id is TileId {
  return Object.prototype.hasOwnProperty.call(SITE_TEXTS, id);
}

/** Valeurs enregistrées → seulement les champs connus, non vides et différents du texte d'origine. */
export function cleanOverrides(id: TileId, values: Record<string, unknown>): Record<string, string> {
  const fields = SITE_TEXTS[id].fields as Record<string, TextFieldDef>;
  const out: Record<string, string> = {};
  for (const [name, def] of Object.entries(fields)) {
    const v = values[name];
    if (typeof v !== "string") continue;
    let s = v.replace(/\r\n/g, "\n").trim();
    if (def.inline) s = s.replace(/\s*\n\s*/g, " ");
    if (!s || s === def.default) continue;
    out[name] = s.slice(0, MAX_TEXT_LENGTH);
  }
  return out;
}

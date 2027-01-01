// Le Triskell : barème et calcul du solde (fonctions pures, sans base de données).
// Les gains ne sont jamais stockés : ils se recalculent à partir des pronostics confirmés. Une correction
// de score, un match annulé ou un recalcul se répercutent donc d'eux-mêmes. Seules les dépenses sont en base.

export const TK = {
  predicted: 4, // prono saisi
  outcome: 1, // bon résultat (vainqueur ou nul)
  exact: 2, // score exact (en plus du bon résultat)
  scorer: 1, // buteur rennais trouvé (ou « aucun buteur » juste)
  streak5: 5, // tous les 5 matchs pronostiqués d'affilée
  streak10: 10, // tous les 10 (en plus)
  win3: 3, // 3 bons résultats d'affilée
  win5: 5, // 5 bons résultats d'affilée (en plus)
  season90: 30, // au moins 90 % des matchs de la saison pronostiqués
  season100: 50, // 100 % (au lieu de 30)
  seniority: 20, // par saison déjà jouée, au début de chaque nouvelle saison
  referral: 30, // pour le parrain, au 3e prono du filleul
  welcome: 10, // pour le filleul
  visit: 1, // visite du site (une fois par jour)
  visitsPerWeek: 3, // jours de visite récompensés au plus par semaine (lundi → dimanche) : 4 visites → 3 Tk
  cap: 5000, // plafond du solde
  /** Une saison compte (fin de saison, ancienneté) si le joueur pouvait pronostiquer au moins ce nombre de matchs */
  minSeasonMatches: 10,
} as const;

export const REFERRALS_PER_SEASON = 5;
export const REFERRAL_DELAY_MS = 24 * 3600 * 1000;

export type TkCategory = "EXACT" | "GOAL_DIFF" | "OUTCOME" | "WRONG" | "MISSING";

export interface TkResult {
  matchId: string;
  kickoffAt: Date;
  seasonId: string;
  category: TkCategory;
  correctScorer: boolean;
  label: string; // « Rennes – Lens · Ligue 1, J12 »
}

export interface TkSeason {
  id: string;
  label: string;
  startYear: number;
  /** Saison terminée : plus aucun match à jouer */
  ended: boolean;
  /** Date retenue pour les bonus de fin de saison (dernier match) */
  endedAt: Date | null;
}

export interface TkPurchase {
  id: string;
  label: string;
  cost: number;
  status: "PENDING" | "DONE" | "CANCELLED";
  createdAt: Date;
  /** Envoi ou annulation par l'équipe (date du remboursement d'une commande annulée) */
  handledAt?: Date | null;
}

export interface TkInput {
  createdAt: Date;
  referredById: string | null;
  /** Lignes de résultat du joueur (y compris MISSING = oubli), matchs confirmés hors simulation */
  results: TkResult[];
  seasons: TkSeason[];
  /** Filleuls : pseudo et date du 3e prono saisi (null s'ils n'en ont pas encore 3) */
  referrals: { pseudo: string; thirdAt: Date | null }[];
  purchases: TkPurchase[];
  /** Jours de visite du site (« AAAA-MM-JJ », heure de Paris) */
  visits?: string[];
  /** Crédits ou retraits faits par un administrateur (non soumis au plafond) */
  grants?: { amount: number; label: string; createdAt: Date }[];
}

export interface TkEntry {
  at: Date;
  amount: number; // + gain, − dépense (déjà réduit si le plafond est atteint)
  title: string;
  detail?: string;
  seasonLabel: string | null;
  kind: "match" | "streak" | "season" | "referral" | "visit" | "grant" | "purchase" | "refund";
  capped?: boolean;
  pending?: boolean; // cadeau en attente d'envoi
  balance: number; // solde après l'opération
}

export interface TkLedger {
  balance: number;
  earned: number; // total gagné (après plafond)
  spent: number;
  entries: TkEntry[]; // du plus ancien au plus récent
  /** Gains par saison (libellé → Triskells) */
  bySeason: Record<string, number>;
}

const good = (c: TkCategory) => c === "EXACT" || c === "GOAL_DIFF" || c === "OUTCOME";
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

type Raw = Omit<TkEntry, "balance">;

/** Tous les mouvements de Triskells d'un joueur, dans l'ordre, avec le solde après chacun. */
export function buildLedger(input: TkInput): TkLedger {
  const raw: Raw[] = [];
  const seasonById = new Map(input.seasons.map((s) => [s.id, s]));
  const bySeasonResults = new Map<string, TkResult[]>();
  for (const r of [...input.results].sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime())) {
    if (!seasonById.has(r.seasonId)) continue;
    const list = bySeasonResults.get(r.seasonId) ?? [];
    list.push(r);
    bySeasonResults.set(r.seasonId, list);
  }

  const seasonsSorted = [...input.seasons].sort((a, b) => a.startYear - b.startYear);
  let playedSeasons = 0; // saisons jouées avant celle en cours de lecture (pour l'ancienneté)
  for (const season of seasonsSorted) {
    const list = bySeasonResults.get(season.id) ?? [];
    if (list.length === 0) continue;

    // Ancienneté : au début de la saison, 20 Tk par saison déjà jouée
    if (playedSeasons > 0) {
      raw.push({
        at: new Date(list[0].kickoffAt.getTime() - 1),
        amount: TK.seniority * playedSeasons,
        title: "Bonus d’ancienneté",
        detail: `${plural(playedSeasons, "saison")} déjà jouée${playedSeasons > 1 ? "s" : ""} sur Rouge & Noir`,
        seasonLabel: season.label,
        kind: "season",
      });
    }

    let presence = 0;
    let wins = 0;
    let predicted = 0;
    for (const r of list) {
      const at = r.kickoffAt;
      if (r.category === "MISSING") {
        // Oubli : les deux séries repartent de zéro
        presence = 0;
        wins = 0;
        continue;
      }
      predicted++;
      const parts = [`prono saisi +${TK.predicted}`];
      let amount = TK.predicted;
      if (good(r.category)) {
        amount += TK.outcome;
        parts.push(`bon résultat +${TK.outcome}`);
      }
      if (r.category === "EXACT") {
        amount += TK.exact;
        parts.push(`score exact +${TK.exact}`);
      }
      if (r.correctScorer) {
        amount += TK.scorer;
        parts.push(`buteur +${TK.scorer}`);
      }
      raw.push({ at, amount, title: r.label, detail: parts.join(" · "), seasonLabel: season.label, kind: "match" });

      presence++;
      if (presence % 5 === 0) {
        const bonus = TK.streak5 + (presence % 10 === 0 ? TK.streak10 : 0);
        raw.push({ at, amount: bonus, title: `Série de ${presence} pronos sans oubli`, seasonLabel: season.label, kind: "streak" });
      }
      if (good(r.category)) {
        wins++;
        if (wins % 5 === 3) raw.push({ at, amount: TK.win3, title: `${wins} bons résultats d’affilée`, seasonLabel: season.label, kind: "streak" });
        if (wins % 5 === 0) raw.push({ at, amount: TK.win5, title: `${wins} bons résultats d’affilée`, seasonLabel: season.label, kind: "streak" });
      } else {
        wins = 0;
      }
    }

    // Fin de saison : assiduité, et la saison compte pour l'ancienneté des suivantes
    const eligible = list.length;
    if (season.ended && eligible >= TK.minSeasonMatches) {
      const rate = predicted / eligible;
      const at = season.endedAt ?? list[list.length - 1].kickoffAt;
      if (rate >= 0.9) {
        raw.push({
          at: new Date(at.getTime() + 1),
          amount: rate >= 1 ? TK.season100 : TK.season90,
          title: rate >= 1 ? "Saison complète : 100 % des matchs pronostiqués" : "Saison assidue : au moins 90 % des matchs pronostiqués",
          detail: `${predicted} pronos sur ${eligible} matchs`,
          seasonLabel: season.label,
          kind: "season",
        });
      }
    }
    if (eligible >= TK.minSeasonMatches && predicted / eligible >= 0.5) playedSeasons++;
  }

  const seasonOf = (d: Date) => {
    let label: string | null = null;
    for (const s of seasonsSorted) if (d.getTime() >= Date.UTC(s.startYear, 6, 1)) label = s.label;
    return label;
  };

  if (input.referredById) {
    raw.push({
      at: input.createdAt,
      amount: TK.welcome,
      title: "Bienvenue : inscription avec un code de parrainage",
      seasonLabel: seasonOf(input.createdAt),
      kind: "referral",
    });
  }
  for (const f of input.referrals) {
    if (!f.thirdAt) continue;
    raw.push({
      at: f.thirdAt,
      amount: TK.referral,
      title: `Parrainage : ${f.pseudo}`,
      detail: "Ton filleul a saisi ses 3 premiers pronos",
      seasonLabel: seasonOf(f.thirdAt),
      kind: "referral",
    });
  }
  // Visites : 1 Tk par jour de visite, 3 au plus par semaine ; une ligne par semaine
  const weeks = new Map<string, string[]>();
  for (const day of [...new Set(input.visits ?? [])].sort()) {
    const d = new Date(`${day}T12:00:00Z`);
    if (Number.isNaN(d.getTime())) continue;
    const monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    weeks.set(monday, [...(weeks.get(monday) ?? []), day]);
  }
  for (const [monday, days] of weeks) {
    const counted = days.slice(0, TK.visitsPerWeek);
    const at = new Date(`${counted[counted.length - 1]}T12:00:00Z`);
    const [, m, j] = monday.split("-");
    raw.push({
      at,
      amount: counted.length * TK.visit,
      title: "Visites du site",
      detail: `Semaine du ${j}/${m} : ${plural(counted.length, "jour")} récompensé${counted.length > 1 ? "s" : ""}`,
      seasonLabel: seasonOf(at),
      kind: "visit",
    });
  }

  for (const g of input.grants ?? []) {
    raw.push({
      at: g.createdAt,
      amount: g.amount,
      title: g.label,
      detail: g.amount >= 0 ? "Crédit de l’équipe Rouge & Noir" : "Retrait par l’équipe Rouge & Noir",
      seasonLabel: seasonOf(g.createdAt),
      kind: "grant",
    });
  }

  for (const p of input.purchases) {
    // La commande reste dans l'historique ; annulée, elle est suivie de son remboursement
    const cancelled = p.status === "CANCELLED";
    raw.push({
      at: p.createdAt,
      amount: -p.cost,
      title: `Boutique : ${p.label}`,
      detail: p.status === "PENDING" ? "Cadeau en cours de préparation" : cancelled ? "Commande annulée" : undefined,
      seasonLabel: seasonOf(p.createdAt),
      kind: "purchase",
      pending: p.status === "PENDING",
    });
    if (cancelled) {
      const at = p.handledAt && p.handledAt >= p.createdAt ? p.handledAt : p.createdAt;
      raw.push({
        at,
        amount: p.cost,
        title: `Remboursement : ${p.label}`,
        detail: "Commande annulée par l’équipe Rouge & Noir",
        seasonLabel: seasonOf(at),
        kind: "refund",
      });
    }
  }

  // Ordre chronologique ; à la même date, les gains avant les dépenses
  raw.sort((a, b) => a.at.getTime() - b.at.getTime() || (a.amount < 0 ? 1 : 0) - (b.amount < 0 ? 1 : 0));
  let balance = 0;
  let earned = 0;
  let spent = 0;
  const bySeason: Record<string, number> = {};
  const entries: TkEntry[] = [];
  for (const e of raw) {
    let amount = e.amount;
    let capped = false;
    // Remboursement : rend la dépense (ni plafond, ni gain de la saison)
    if (e.kind === "refund") {
      balance += amount;
      spent -= amount;
      entries.push({ ...e, amount, balance });
      continue;
    }
    if (amount > 0 && e.kind !== "grant" && balance + amount > TK.cap) {
      amount = Math.max(0, TK.cap - balance);
      capped = true;
    }
    balance += amount;
    if (amount > 0) {
      earned += amount;
      if (e.seasonLabel) bySeason[e.seasonLabel] = (bySeason[e.seasonLabel] ?? 0) + amount;
    } else spent -= amount;
    entries.push({ ...e, amount, capped: capped || undefined, balance });
  }
  return { balance, earned, spent, entries, bySeason };
}

/** Début de la saison d'une date (1er juillet), pour compter les parrainages de la saison. */
export function seasonStartFor(d: Date): Date {
  const y = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return new Date(Date.UTC(y, 6, 1));
}

/** Année du prochain tirage de Noël (le 21 décembre) : celle-ci jusqu'au 21 décembre inclus, la suivante ensuite. */
export function nextDrawYear(now: Date): number {
  const y = now.getUTCFullYear();
  return now.getTime() < Date.UTC(y, 11, 22) ? y : y + 1;
}

/** Jour en cours à Paris, « AAAA-MM-JJ » (bonus de visite). */
export function parisDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function formatTk(n: number): string {
  return new Intl.NumberFormat("fr-FR").format(n);
}

/** Montant affiché avec son unité : « 1 250 Tk » (espace insécable). */
export function tk(n: number): string {
  return `${formatTk(n)}\u00a0Tk`;
}

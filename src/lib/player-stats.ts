// Statistiques d'un pronostiqueur, communes au profil public et à « Mon compte ».
import { prisma } from "@/lib/db";

export interface PlayerStat {
  label: string;
  value: number;
  /** Part des matchs PRONOSTIQUÉS (0–100, une décimale au plus) ; 0 s'il n'y en a encore aucun */
  percent: number;
}

export interface PlayerStats {
  /** Assiduité : matchs pronostiqués / matchs où un pronostic était attendu, et pronos manquants */
  played: number;
  expected: number;
  missing: number;
  /** Performance : score exact, bon écart, bon résultat, buteur — en % des matchs pronostiqués */
  rates: PlayerStat[];
}

/**
 * Un résultat existe pour chaque match noté où un pronostic était attendu (catégorie « MISSING » s'il n'y en a pas eu) :
 * attendus = tous les résultats, joués = ceux qui ne sont pas « MISSING ». Les oublis ne pèsent pas sur les pourcentages.
 */
export async function playerStats(userId: string): Promise<PlayerStats> {
  const results = await prisma.predictionResult.findMany({ where: { userId }, select: { category: true, correctScorer: true } });
  const expected = results.length;
  const played = results.filter((r) => r.category !== "MISSING").length;
  const pct = (n: number) => (played ? Math.round((n * 1000) / played) / 10 : 0);
  const count = (c: string) => results.filter((r) => r.category === c).length;
  const rows: Array<[string, number]> = [
    ["Score exact", count("EXACT")],
    ["Bon écart", count("GOAL_DIFF")],
    ["Bon résultat", count("OUTCOME")],
    ["Buteur", results.filter((r) => r.category !== "MISSING" && r.correctScorer).length],
  ];
  return { played, expected, missing: expected - played, rates: rows.map(([label, value]) => ({ label, value, percent: pct(value) })) };
}

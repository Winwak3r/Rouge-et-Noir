// Statistiques d'un pronostiqueur, communes au profil public et à « Mon profil ».
import { prisma } from "@/lib/db";

export interface PlayerStat {
  label: string;
  value: number;
  /** Part des matchs où un pronostic était attendu (0–100, arrondi), ou null s'il n'y en a encore aucun */
  percent: number | null;
}

/**
 * Score exact, bon écart, bon résultat, buteur trouvé, prono manquant.
 * Dénominateur des pourcentages : tous les matchs notés où un pronostic était attendu pour ce joueur
 * (un résultat existe pour chacun, y compris « prono manquant » quand il n'a rien saisi).
 */
export async function playerStats(userId: string): Promise<PlayerStat[]> {
  const results = await prisma.predictionResult.findMany({ where: { userId }, select: { category: true, correctScorer: true } });
  const total = results.length;
  const pct = (n: number) => (total ? Math.round((n * 100) / total) : null);
  const count = (c: string) => results.filter((r) => r.category === c).length;
  const rows: Array<[string, number]> = [
    ["Score exact", count("EXACT")],
    ["Bon écart", count("GOAL_DIFF")],
    ["Bon résultat", count("OUTCOME")],
    ["Buteur", results.filter((r) => r.correctScorer).length],
    ["Prono manquant", count("MISSING")],
  ];
  return rows.map(([label, value]) => ({ label, value, percent: pct(value) }));
}

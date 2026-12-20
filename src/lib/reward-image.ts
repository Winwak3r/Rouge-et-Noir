/**
 * Adresse de la photo d'une récompense (la date dans l'adresse permet une mise en cache longue).
 * Dans un fichier ordinaire (pas « use client ») : appelable côté serveur comme côté navigateur.
 */
export const rewardImageSrc = (leagueId: string, slot: string, at: number) =>
  `/api/league/${encodeURIComponent(leagueId)}/reward-image/${slot}?v=${at}`;

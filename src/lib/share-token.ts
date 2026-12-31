import { createHmac, timingSafeEqual } from "node:crypto";

// Lien de partage de l'écran de résultat d'un match : /partage/<jeton>
// Le jeton contient le joueur et le match, signé (impossible de fabriquer le lien d'un autre joueur).

const sign = (payload: string) => {
  const secret = process.env.SESSION_SECRET ?? "";
  return createHmac("sha256", `share:${secret}`).update(payload).digest("base64url").slice(0, 22);
};

export function shareToken(userId: string, matchId: string): string {
  const payload = Buffer.from(`${userId}.${matchId}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readShareToken(token: string): { userId: string; matchId: string } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const good = sign(payload);
  if (good.length !== sig.length || !timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  const [userId, matchId] = Buffer.from(payload, "base64url").toString().split(".");
  return userId && matchId ? { userId, matchId } : null;
}

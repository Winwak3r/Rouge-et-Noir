import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/email";
import { REFERRALS_PER_SEASON, TK, seasonStartFor } from "@/lib/triskell-rules";
import { ensureReferralCode } from "@/lib/triskells";
import { ReferralBox } from "./ReferralBox";

/** Parrainage : code personnel, lien d'inscription et filleuls de la saison. */
export async function ReferralSection({ userId, createdAt }: { userId: string; createdAt: Date }) {
  const code = await ensureReferralCode(userId).catch(() => null);
  if (!code) return null;
  const [used, filleuls] = await Promise.all([
    prisma.user.count({ where: { referredById: userId, createdAt: { gte: seasonStartFor(new Date()) } } }),
    prisma.user.findMany({
      where: { referredById: userId },
      select: { _count: { select: { results: { where: { category: { not: "MISSING" }, match: { resultConfirmedAt: { not: null } } } } } } },
    }),
  ]);
  const pending = filleuls.filter((f) => f._count.results < 3).length;
  const tooRecent = Date.now() - createdAt.getTime() < 24 * 3600 * 1000;
  return (
    <div className="card space-y-3">
      <h3 className="font-display text-lg font-bold uppercase tracking-wide">Parraine tes amis</h3>
      <p className="text-sm text-neutral-600">
        <strong>+{TK.referral} Triskells</strong> par ami inscrit avec ton code, dès qu’il a saisi ses 3 premiers pronos ({REFERRALS_PER_SEASON} par saison
        au plus). Ton filleul reçoit {TK.welcome} Triskells de bienvenue.
      </p>
      {tooRecent ? (
        <p className="text-sm text-neutral-600">Ton code sera valable 24 h après ton inscription.</p>
      ) : (
        <ReferralBox code={code} url={appUrl(`/inscription?parrain=${code}`)} used={used} max={REFERRALS_PER_SEASON} pending={pending} />
      )}
    </div>
  );
}

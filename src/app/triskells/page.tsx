import type { Metadata } from "next";
import { PageTabs } from "@/components/PageTabs";
import { PageTitle } from "@/components/PageTitle";
import { TriskellIcon } from "@/components/TriskellIcon";
import { ReferralSection } from "@/components/triskells/ReferralSection";
import { TriskellHistory } from "@/components/triskells/TriskellHistory";
import { TriskellRules } from "@/components/triskells/TriskellRules";
import { TriskellShop } from "@/components/triskells/TriskellShop";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatTk } from "@/lib/triskell-rules";
import { myTriskells } from "@/lib/triskells";

export const metadata: Metadata = { title: "Mes Triskells" };
export const dynamic = "force-dynamic";

/** Mes Triskells : solde, historique, boutique et barème. */
export default async function TriskellsPage({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const user = await requireUser();
  const { onglet } = await searchParams;
  const [ledger, season] = await Promise.all([
    myTriskells(user.id),
    prisma.season.findFirst({ where: { isCurrent: true }, select: { label: true } }),
  ]);
  const thisSeason = season ? (ledger.bySeason[season.label] ?? 0) : 0;

  return (
    <div className="space-y-6">
      <PageTitle className="page-title text-rouge">Mes Triskells</PageTitle>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        <div className="card col-span-2 flex items-center gap-3 !p-4 sm:col-span-1">
          <TriskellIcon size={44} />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">Solde</p>
            <p className="font-display text-4xl font-bold tabular-nums leading-none">{formatTk(ledger.balance)}</p>
          </div>
        </div>
        <div className="card !p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">Gagnés cette saison</p>
          <p className="font-display text-3xl font-bold tabular-nums text-green-700">+{formatTk(thisSeason)}</p>
        </div>
        <div className="card !p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">Dépensés</p>
          <p className="font-display text-3xl font-bold tabular-nums">{formatTk(ledger.spent)}</p>
        </div>
      </div>

      <PageTabs
        initial={onglet}
        tabs={[
          { key: "historique", label: "Historique", content: <TriskellHistory entries={ledger.entries} /> },
          { key: "boutique", label: "La Boutique", content: <TriskellShop userId={user.id} balance={ledger.balance} /> },
          {
            key: "gagner",
            label: "Comment en gagner",
            shortLabel: "En gagner",
            content: (
              <div className="space-y-4">
                <TriskellRules />
                <ReferralSection userId={user.id} createdAt={user.createdAt} />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

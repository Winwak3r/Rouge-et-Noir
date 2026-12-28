import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LeagueUnsubscribeList } from "@/components/LeagueUnsubscribeList";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth/session";
import { unsubscribeRows } from "@/lib/league-unsubscribe";

export const metadata: Metadata = { title: "Quitter une ligue" };
export const dynamic = "force-dynamic";

/** « Quitter » depuis Mes Ligues : la ligue, le classement du joueur et l'avertissement avant la désinscription. */
export default async function LeaveLeaguePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requireUser();
  const { id } = await searchParams;
  const rows = id ? await unsubscribeRows(user.id, id) : [];
  if (rows.length === 0) redirect("/ligues");
  return (
    <div className="space-y-6">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Quitter la ligue</PageTitle>
      <LeagueUnsubscribeList rows={rows} open afterLeave="/ligues" />
    </div>
  );
}

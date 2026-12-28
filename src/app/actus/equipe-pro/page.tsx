import type { Metadata } from "next";
import { OfficialStandings } from "@/components/OfficialStandings";
import { PageTabs } from "@/components/PageTabs";
import { PageTitle } from "@/components/PageTitle";
import { ClubLinks, Squad, Transfers } from "@/components/ZoneMixte";
import { fetchOfficialTransfers } from "@/lib/transfers";
import { prisma } from "@/lib/db";
import { clubLogo } from "@/lib/club-logo";
import { clubLogosMode } from "@/lib/club-logo-mode";

const norm = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const metadata: Metadata = { title: "Équipe Pro — La zone mixte" };
export const revalidate = 600;

/** Zone mixte › Équipe Pro : effectif, classements et transferts. */
export default async function ProTeamPage({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const { onglet } = await searchParams;
  const official = await fetchOfficialTransfers().catch(() => null);
  // Écussons factices si l'administration les a choisis (couleurs du club quand il est connu du site)
  if (official && (await clubLogosMode()) === "generic") {
    const teams = await prisma.team.findMany({ select: { name: true, color1: true, color2: true } });
    const byName = new Map(teams.map((t) => [norm(t.name), t]));
    for (const t of official) t.otherTeam.logo = clubLogo({ ...byName.get(norm(t.otherTeam.name)), name: t.otherTeam.name }, "generic");
  }
  return (
    <div className="space-y-6">
      <PageTitle className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Équipe Pro</PageTitle>
      <PageTabs
        initial={onglet}
        tabs={[
          { key: "effectif", label: "Effectif", content: <Squad /> },
          { key: "classements", label: "Classements", content: <OfficialStandings /> },
          { key: "transferts", label: "Transferts", content: <Transfers official={official} /> },
        ]}
      />
      <ClubLinks />
    </div>
  );
}

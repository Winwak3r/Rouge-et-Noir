import Link from "next/link";
import { notFound } from "next/navigation";
import type { DrawResult } from "@/app/actions/triskells";
import { Avatar } from "@/components/Avatar";
import { LeagueAvatar } from "@/components/LeagueAvatar";
import { PageTitle } from "@/components/PageTitle";
import { TriskellIcon } from "@/components/TriskellIcon";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate, formatShortNumeric } from "@/lib/dates";
import { tk } from "@/lib/triskell-rules";
import { SHOP } from "@/lib/triskell-shop";
import { triskellLedger } from "@/lib/triskells";

const GIFTS = new Set(SHOP.filter((i) => i.kind === "gift").map((i) => i.id));
const STATUS = { PENDING: "À envoyer", DONE: "Remis", CANCELLED: "Annulé" } as const;

/** Fiche d'un participant (administration) : coordonnées, Triskells et lots remportés. */
export default async function ParticipantPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      pseudo: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      avatarUpdatedAt: true,
      firstName: true,
      lastName: true,
      phone: true,
      postalAddress: true,
      referredBy: { select: { pseudo: true } },
    },
  });
  if (!user) notFound();
  const [ledger, purchases, draws, leagues] = await Promise.all([
    triskellLedger(user.id),
    prisma.triskellPurchase.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    prisma.appSetting.findMany({ where: { key: { startsWith: "triskell:draw:" } } }),
    // Ligues du joueur (actives), dans l'ordre où il les a rejointes
    prisma.leagueMember.findMany({
      where: { userId: user.id, isActive: true },
      orderBy: { joinedAt: "asc" },
      select: { role: true, league: { select: { id: true, name: true, imageUpdatedAt: true } } },
    }),
  ]);
  const gifts = purchases.filter((p) => GIFTS.has(p.item) && p.status !== "CANCELLED");
  const won = draws
    .map((d) => ({ year: Number(d.key.split(":")[2]), res: d.value as unknown as DrawResult }))
    .filter((d) => d.res?.userId === user.id)
    .sort((a, b) => b.year - a.year);
  const others = purchases.filter((p) => !GIFTS.has(p.item));

  const row = (label: string, value: string | null, multiline = false) => (
    <div className="grid gap-1 border-t border-neutral-200 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <dt className="text-xs font-bold uppercase tracking-wide text-neutral-500">{label}</dt>
      <dd className={`${multiline ? "whitespace-pre-line" : ""} ${value ? "" : "italic text-neutral-400"}`}>{value || "Non renseigné"}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <Link href="/admin/participants" className="text-sm text-rouge underline-offset-2 hover:underline">
        ← Tous les participants
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <Avatar userId={user.id} pseudo={user.pseudo} at={user.avatarUpdatedAt?.getTime() ?? null} size={96} className="rounded-2xl" />
        <div className="min-w-0">
          <PageTitle className="page-title">{user.pseudo}</PageTitle>
          <p className="text-sm text-neutral-600">
            {user.role === "ADMIN" ? "Administrateur · " : ""}
            {user.isActive ? "" : "Compte désactivé · "}Inscrit le {formatDate(user.createdAt)}
            {user.referredBy ? ` · parrainé par ${user.referredBy.pseudo}` : ""}
          </p>
        </div>
        {/* Ligues du joueur, à gauche des Triskells */}
        <div className="card ml-auto min-w-0 max-w-full space-y-2 !p-4 sm:max-w-md">
          <span className="block text-xs font-bold uppercase tracking-wide text-neutral-500">
            Ligue{leagues.length > 1 ? "s" : ""} ({leagues.length})
          </span>
          {leagues.length === 0 ? (
            <span className="block text-sm italic text-neutral-400">Aucune ligue</span>
          ) : (
            <span className="flex flex-wrap gap-1.5">
              {leagues.map(({ league: l, role }) => (
                <Link
                  key={l.id}
                  href={`/admin/ligues/${l.id}`}
                  title={`Gérer la ligue ${l.name}`}
                  className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-neutral-300 py-0.5 pl-0.5 pr-3 text-[13px] transition-colors hover:border-rouge hover:text-rouge"
                >
                  <span className="block h-7 w-7 shrink-0 overflow-hidden rounded-full border border-neutral-200 bg-white">
                    <LeagueAvatar leagueId={l.id} name={l.name} at={l.imageUpdatedAt?.getTime() ?? null} size={28} />
                  </span>
                  <span className="truncate">{l.name}</span>
                  {role === "ADMIN" && (
                    <svg aria-label="Administrateur" role="img" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="shrink-0 opacity-70">
                      <title>Administrateur</title>
                      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
                    </svg>
                  )}
                </Link>
              ))}
            </span>
          )}
        </div>
        <Link href={`/admin/triskells?joueur=${user.id}`} className="card flex items-center gap-3 !p-4 transition-colors hover:border-rouge">
          <TriskellIcon size={40} />
          <span>
            <span className="block text-xs font-bold uppercase tracking-wide text-neutral-500">Triskells</span>
            <span className="block font-display text-3xl font-bold tabular-nums leading-none">{tk(ledger.balance)}</span>
            <span className="block text-xs text-rouge">Voir l’historique →</span>
          </span>
        </Link>
      </div>

      <section className="card">
        <h2 className="mb-1 font-display text-xl font-bold uppercase tracking-wide">Coordonnées</h2>
        <dl className="text-sm">
          {row("Pseudo", user.pseudo)}
          {row("Prénom", user.firstName)}
          {row("Nom", user.lastName)}
          {row("E-mail", user.email)}
          {row("Téléphone", user.phone)}
          {row("Adresse postale", user.postalAddress, true)}
        </dl>
      </section>

      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Lots remportés</h2>
        {gifts.length === 0 && won.length === 0 ? (
          <p className="text-sm text-neutral-600">Aucun lot pour l’instant.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 text-sm">
            {won.map((w) => (
              <li key={w.year} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  🎄 <strong>Gagnant du tirage de Noël {w.year}</strong>
                </span>
                <span className="text-neutral-500">tiré le {formatShortNumeric(new Date(w.res.at))}</span>
              </li>
            ))}
            {gifts.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  🎁 <strong>{g.label}</strong> · saison {g.season} · {tk(g.cost)}
                </span>
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${g.status === "PENDING" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                  {STATUS[g.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {others.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">Autres achats de la boutique</h2>
          <ul className="divide-y divide-neutral-200 text-sm">
            {others.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="tabular-nums text-neutral-500">{formatShortNumeric(p.createdAt)}</span> · {p.label}
                  {p.drawYear ? ` (Noël ${p.drawYear})` : ""}
                </span>
                <span className="tabular-nums">
                  −{tk(p.cost)}
                  {p.status === "CANCELLED" ? " · annulé" : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

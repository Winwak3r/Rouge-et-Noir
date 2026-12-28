import Link from "next/link";
import { grantTriskellsAction, handleTriskellOrderAction, runChristmasDrawAction, type DrawResult } from "@/app/actions/triskells";
import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { TriskellIcon } from "@/components/TriskellIcon";
import { TriskellHistory } from "@/components/triskells/TriskellHistory";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, formatShortNumeric } from "@/lib/dates";
import { tk } from "@/lib/triskell-rules";
import { allTriskellLedgers } from "@/lib/triskells";

const STATUS = { PENDING: "À envoyer", DONE: "Fait", CANCELLED: "Annulé" } as const;

/** Les Triskells : soldes de tous les joueurs, commandes de cadeaux, tirage de Noël. */
export default async function AdminTriskellsPage({ searchParams }: { searchParams: Promise<{ joueur?: string }> }) {
  await requireAdmin();
  const { joueur } = await searchParams;
  const [rows, season, purchases, draws] = await Promise.all([
    allTriskellLedgers(),
    prisma.season.findFirst({ where: { isCurrent: true }, select: { label: true } }),
    prisma.triskellPurchase.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { user: { select: { pseudo: true, email: true } } },
    }),
    prisma.triskellPurchase.groupBy({
      by: ["drawYear"],
      where: { item: "tirage-noel", status: { not: "CANCELLED" }, drawYear: { not: null } },
      _count: { _all: true },
      orderBy: { drawYear: "desc" },
    }),
  ]);
  const drawResults = await prisma.appSetting.findMany({ where: { key: { startsWith: "triskell:draw:" } } });
  const resultBy = new Map(drawResults.map((d) => [Number(d.key.split(":")[2]), d.value as unknown as DrawResult]));
  const label = season?.label ?? "";
  const sorted = [...rows].sort((a, b) => b.ledger.balance - a.ledger.balance || a.user.pseudo.localeCompare(b.user.pseudo));
  const totals = rows.reduce(
    (t, r) => ({ balance: t.balance + r.ledger.balance, earned: t.earned + r.ledger.earned, spent: t.spent + r.ledger.spent }),
    { balance: 0, earned: 0, spent: 0 },
  );
  const pending = purchases.filter((p) => p.status === "PENDING");
  const selected = joueur ? rows.find((r) => r.user.id === joueur) : null;

  return (
    <div className="space-y-8">
      <PageTitle className="page-title">Les Triskells</PageTitle>

      <div className="grid grid-cols-3 gap-3">
        {[
          ["En circulation", totals.balance],
          ["Gagnés au total", totals.earned],
          ["Dépensés", totals.spent],
        ].map(([t, v]) => (
          <div key={t as string} className="card !p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">{t}</p>
            <p className="font-display text-2xl font-bold tabular-nums sm:text-3xl">{tk(v as number)}</p>
          </div>
        ))}
      </div>

      {/* Créditer (ou débiter) un joueur, avec un libellé visible dans son historique */}
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Créditer un joueur</h2>
        <ActionForm action={grantTriskellsAction} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)] sm:items-end" submits={[{ label: "Créditer", confirm: "Enregistrer ce mouvement de Triskells ?" }]}>
          <label className="block text-sm">
            <span className="label">Joueur</span>
            <select name="userId" className="input" required defaultValue="">
              <option value="" disabled>
                Choisir…
              </option>
              {[...rows]
                .sort((a, b) => a.user.pseudo.localeCompare(b.user.pseudo))
                .map(({ user }) => (
                  <option key={user.id} value={user.id}>
                    {user.pseudo}
                  </option>
                ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="label">Montant (Tk)</span>
            <input name="amount" type="number" step="1" required className="input" placeholder="500 ou -100" />
          </label>
          <label className="block text-sm">
            <span className="label">Libellé dans l’historique</span>
            <input name="label" required maxLength={80} defaultValue="Crédit Beta-test" className="input" />
          </label>
        </ActionForm>
        <p className="text-xs text-neutral-500">Un montant négatif retire des Triskells. Les crédits ne sont pas limités par le plafond de 5 000 Tk.</p>
      </section>

      {/* Cadeaux à envoyer */}
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Cadeaux à envoyer ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-neutral-600">Aucune commande en attente.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {pending.map((p) => (
              <li key={p.id} className="space-y-2 py-3 text-sm">
                <p>
                  <strong>{p.label}</strong> · {p.user.pseudo} ({p.user.email}) · {tk(p.cost)} · le {formatDateTime(p.createdAt)}
                </p>
                <p className="whitespace-pre-line rounded-lg bg-neutral-100 px-3 py-2">{p.details}</p>
                <ActionForm
                  action={handleTriskellOrderAction}
                  className="flex flex-wrap items-center gap-2"
                  submits={[
                    { label: "Cadeau envoyé", value: "sent", confirm: "Marquer comme envoyé ? L’adresse sera effacée." },
                    { label: "Annuler et rembourser", value: "cancel", primary: false, confirm: "Annuler la commande et rendre les Triskells ?" },
                  ]}
                >
                  <input type="hidden" name="id" value={p.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Tirage de Noël */}
      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Tirage de Noël</h2>
        <p className="text-sm text-neutral-600">Vers le 21 décembre : un gagnant au hasard parmi les joueurs qui ont acheté leur chance.</p>
        {draws.length === 0 ? (
          <p className="text-sm text-neutral-600">Aucun ticket pour l’instant.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {draws.map((d) => {
              const year = d.drawYear as number;
              const res = resultBy.get(year);
              return (
                <li key={year} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <strong>Noël {year}</strong> · {d._count._all} ticket{d._count._all > 1 ? "s" : ""}
                    {res && (
                      <>
                        {" "}
                        · gagnant : <strong className="text-rouge">{res.pseudo}</strong> (tiré le {formatDateTime(new Date(res.at))})
                      </>
                    )}
                  </span>
                  <ActionForm
                    action={runChristmasDrawAction}
                    className="flex items-center gap-2"
                    submits={[
                      res
                        ? { label: "Refaire le tirage", primary: false, confirm: `Un tirage a déjà eu lieu (${res.pseudo}). Le refaire ?` }
                        : { label: "Tirer au sort", confirm: `Tirer au sort le gagnant de Noël ${year} ?` },
                    ]}
                  >
                    <input type="hidden" name="year" value={year} />
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Détail d'un joueur */}
      {selected && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">
              Historique de {selected.user.pseudo} · {tk(selected.ledger.balance)}
            </h2>
            <Link href="/admin/triskells" className="btn-secondary px-3 py-1.5">
              Fermer
            </Link>
          </div>
          <TriskellHistory entries={selected.ledger.entries} empty="Aucun Triskell pour ce joueur." />
        </section>
      )}

      {/* Soldes de tous les joueurs */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Triskells par joueur</h2>
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-surface">
          <table className="w-full text-sm">
            <thead className="bg-neutral-100 text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-3 py-2">Joueur</th>
                <th className="px-3 py-2 text-right">Solde</th>
                <th className="px-3 py-2 text-right">Saison {label}</th>
                <th className="px-3 py-2 text-right">Gagnés</th>
                <th className="px-3 py-2 text-right">Dépensés</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {sorted.map(({ user, ledger }) => (
                <tr key={user.id} className={user.id === joueur ? "bg-rouge/5" : ""}>
                  <td className="px-3 py-2">
                    <span className={user.isActive ? "font-semibold" : "text-neutral-400 line-through"}>{user.pseudo}</span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                      <TriskellIcon size={16} />
                      {tk(ledger.balance)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-green-700">+{tk(ledger.bySeason[label] ?? 0)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{tk(ledger.earned)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{tk(ledger.spent)}</td>
                  <td className="px-3 py-2 text-right">
                    <Link href={`/admin/triskells?joueur=${user.id}`} className="text-rouge underline-offset-2 hover:underline">
                      Historique
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Derniers achats */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Derniers achats</h2>
        {purchases.length === 0 ? (
          <p className="text-sm text-neutral-600">Aucun achat pour l’instant.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-surface">
            {purchases.slice(0, 50).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span>
                  <span className="tabular-nums text-neutral-500">{formatShortNumeric(p.createdAt)}</span> · <strong>{p.user.pseudo}</strong> · {p.label}
                </span>
                <span className="flex items-center gap-3">
                  <span className="tabular-nums">−{tk(p.cost)}</span>
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${p.status === "PENDING" ? "bg-amber-100 text-amber-800" : p.status === "CANCELLED" ? "bg-neutral-100 text-neutral-500" : "bg-green-100 text-green-800"}`}>
                    {STATUS[p.status]}
                  </span>
                  {p.status === "DONE" && p.item !== "tresor" && (
                    <ActionForm
                      action={handleTriskellOrderAction}
                      className="inline-flex"
                      submits={[{ label: "Annuler", value: "cancel", primary: false, confirm: "Annuler cet achat et rendre les Triskells ?" }]}
                    >
                      <input type="hidden" name="id" value={p.id} />
                    </ActionForm>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

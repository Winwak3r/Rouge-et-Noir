import Link from "next/link";
import { handleTriskellOrderAction } from "@/app/actions/triskells";
import { ActionForm } from "@/components/ActionForm";
import { Avatar } from "@/components/Avatar";
import { PageTitle } from "@/components/PageTitle";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/dates";
import { tk } from "@/lib/triskell-rules";
import { SHOP } from "@/lib/triskell-shop";

const GIFTS = SHOP.filter((i) => i.kind === "gift").map((i) => i.id);
const EMOJI = new Map(SHOP.map((i) => [i.id, i.emoji]));

/** Commandes : cadeaux réels échangés contre des Triskells, à envoyer puis historique. */
export default async function AdminOrdersPage() {
  await requireAdmin();
  const orders = await prisma.triskellPurchase.findMany({
    where: { item: { in: GIFTS } },
    orderBy: { createdAt: "desc" },
    take: 300,
    include: { user: { select: { id: true, pseudo: true, email: true, firstName: true, lastName: true, phone: true, avatarUpdatedAt: true } } },
  });
  const pending = orders.filter((o) => o.status === "PENDING").reverse(); // la plus ancienne d'abord
  const history = orders.filter((o) => o.status !== "PENDING");
  // « Taille : … » en tête des précisions (maillot)
  const split = (d: string | null) => {
    const lines = (d ?? "").split("\n");
    const size = lines.find((l) => l.startsWith("Taille : "))?.slice(9) ?? null;
    const flock = lines.find((l) => l.startsWith("Flocage : "))?.slice(10) ?? null;
    const rest = lines.filter((l) => !l.startsWith("Taille : ") && !l.startsWith("Flocage : ")).join("\n").trim();
    return { size, flock, rest };
  };

  return (
    <div className="space-y-8">
      <div>
        <PageTitle className="page-title">Commandes</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Cadeaux échangés contre des Triskells dans la Boutique. Une fois le cadeau envoyé, l’adresse est effacée (la taille et le flocage sont
          gardés).
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">
          À envoyer <span className="ml-1 rounded-full bg-rouge px-2 align-middle text-sm text-white">{pending.length}</span>
        </h2>
        {pending.length === 0 ? (
          <p className="card text-sm text-neutral-600">Aucune commande en attente.</p>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {pending.map((o) => {
              const { size, flock, rest } = split(o.details);
              const fullName = [o.user.firstName, o.user.lastName].filter(Boolean).join(" ");
              return (
                <article key={o.id} className="card space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-lg font-bold uppercase tracking-wide">
                        <span aria-hidden className="mr-1.5">
                          {EMOJI.get(o.item)}
                        </span>
                        {o.label}
                      </p>
                      {size && (
                        <p className="mt-1 text-base font-bold">
                          <span className="text-neutral-500">Taille :</span> <span className="text-rouge">{size}</span>
                        </p>
                      )}
                      {flock && (
                        <p className="text-base font-bold">
                          <span className="text-neutral-500">Flocage :</span> <span className="text-rouge">{flock}</span>
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-right text-xs text-neutral-500">
                      {formatDateTime(o.createdAt)}
                      <br />
                      {tk(o.cost)}
                    </span>
                  </div>
                  <Link href={`/admin/participants/${o.user.id}`} className="flex items-center gap-2.5 hover:underline">
                    <Avatar userId={o.user.id} pseudo={o.user.pseudo} at={o.user.avatarUpdatedAt?.getTime() ?? null} size={36} />
                    <span className="min-w-0 text-sm">
                      <span className="block font-semibold">
                        {o.user.pseudo}
                        {fullName && <span className="font-normal text-neutral-500"> · {fullName}</span>}
                      </span>
                      <span className="block truncate text-xs text-neutral-500">
                        {o.user.email}
                        {o.user.phone && ` · ${o.user.phone}`}
                      </span>
                    </span>
                  </Link>
                  <div>
                    <p className="label text-xs">Livraison</p>
                    <p className="whitespace-pre-line rounded-lg bg-neutral-100 px-3 py-2 text-sm">{rest || "—"}</p>
                  </div>
                  <ActionForm
                    action={handleTriskellOrderAction}
                    className="flex flex-wrap items-center gap-2"
                    submits={[
                      { label: "Cadeau envoyé", value: "sent", confirm: "Marquer comme envoyé ? L’adresse sera effacée." },
                      { label: "Annuler et rembourser", value: "cancel", primary: false, confirm: "Annuler la commande et rendre les Triskells ?" },
                    ]}
                  >
                    <input type="hidden" name="id" value={o.id} />
                  </ActionForm>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-display text-xl font-bold uppercase tracking-wide">Historique ({history.length})</h2>
        {history.length === 0 ? (
          <p className="text-sm text-neutral-600">Aucune commande traitée.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 text-sm">
            {history.map((o) => {
              const { size, flock } = split(o.details);
              return (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="min-w-0">
                    <span aria-hidden className="mr-1">
                      {EMOJI.get(o.item)}
                    </span>
                    <strong>{o.label}</strong>
                    {size && <span className="text-neutral-600"> · {size}</span>}
                    {flock && <span className="text-neutral-600"> · floqué {flock}</span>} ·{" "}
                    <Link href={`/admin/participants/${o.user.id}`} className="text-rouge hover:underline">
                      {o.user.pseudo}
                    </Link>{" "}
                    <span className="text-neutral-500">· commandé le {formatDateTime(o.createdAt)}</span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${o.status === "CANCELLED" ? "bg-neutral-100 text-neutral-500" : "bg-green-100 text-green-800"}`}
                    >
                      {o.status === "CANCELLED" ? "Annulé et remboursé" : "Envoyé"}
                      {o.handledAt && ` le ${formatDateTime(o.handledAt)}`}
                    </span>
                    {/* Commande déjà envoyée : annulable (stock +1, Triskells rendus) */}
                    {o.status === "DONE" && (
                      <ActionForm
                        action={handleTriskellOrderAction}
                        className="flex items-center gap-2"
                        submits={[{ label: "Annuler et rembourser", value: "cancel", primary: false, confirm: `Annuler « ${o.label} » de ${o.user.pseudo} ? Ses Triskells lui seront rendus et le stock remontera de 1.` }]}
                      >
                        <input type="hidden" name="id" value={o.id} />
                      </ActionForm>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

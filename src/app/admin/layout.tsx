import { AdminNav } from "@/components/AdminNav";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Menu de l'administration, rangé par thème (voir AdminNav) */
const GROUPS = [
  {
    title: "Le jeu",
    icon: "ball",
    links: [
      ["/admin/matchs", "Matchs et dates limites"],
      ["/admin/joueurs", "Joueurs du SRFC"],
      ["/admin/cotes", "Cotes"],
      ["/admin/bareme", "Barème"],
      ["/admin/bonus", "Trésors du Terroir"],
      ["/admin/logos", "Logos"],
    ],
  },
  {
    title: "Les membres",
    icon: "users",
    links: [
      ["/admin/participants", "Participants"],
      ["/admin/ligues", "Ligues"],
      ["/admin/messages", "Messages push"],
    ],
  },
  {
    title: "Le magasin",
    icon: "gift",
    links: [
      ["/admin/commandes", "Commandes"],
      ["/admin/boutique", "Boutique"],
      ["/admin/triskells", "Triskells"],
      ["/admin/recompenses", "Récompenses"],
    ],
  },
  {
    title: "Les partenaires",
    icon: "brush",
    links: [
      ["/admin/partenaires", "Partenaires"],
      ["/admin/fond", "Fond d’écran"],
      ["/admin/instagram", "Instagram"],
    ],
  },
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  // Bulle « Commandes » : cadeaux à envoyer
  const toSend = await prisma.triskellPurchase.count({ where: { status: "PENDING" } }).catch(() => 0);
  return (
    <div className="space-y-6">
      <div className="space-y-4 border-b border-neutral-200 pb-5">
        <p className="font-display text-4xl font-bold uppercase tracking-wide text-rouge sm:text-5xl">Administration</p>
        <AdminNav groups={GROUPS} badges={{ "/admin/commandes": toSend }} />
      </div>
      {children}
    </div>
  );
}

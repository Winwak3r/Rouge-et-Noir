"use client";

import Link from "next/link";
import { useState } from "react";
import { dismissAdminNoticeAction } from "@/app/actions/leagues";
import { LeagueAvatar } from "./LeagueAvatar";

/** Fenêtre affichée au joueur nommé administrateur d'une ligue, à sa visite suivante. */
export function AdminPromotedNotice({ leagues }: { leagues: { id: string; name: string; imageAt: number | null }[] }) {
  const [open, setOpen] = useState(true);
  if (!open || leagues.length === 0) return null;
  const close = () => {
    setOpen(false);
    void dismissAdminNoticeAction();
  };
  const one = leagues.length === 1;
  return (
    <div role="dialog" aria-modal="true" aria-label="Tu es administrateur de ligue" className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-neutral-200 bg-surface p-6 text-center shadow-2xl">
        <p className="font-display text-2xl font-bold uppercase tracking-wide text-rouge">Te voilà administrateur !</p>
        <ul className="space-y-2">
          {leagues.map((l) => (
            <li key={l.id} className="flex items-center justify-center gap-3">
              <LeagueAvatar leagueId={l.id} name={l.name} at={l.imageAt} size={48} />
              <span className="min-w-0 text-left font-display text-xl font-bold uppercase leading-tight">{l.name}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-neutral-600">
          {one ? "Un administrateur de la ligue" : "Les administrateurs de ces ligues"} t’
          {one ? "a" : "ont"} nommé administrateur. Tu peux désormais inviter des joueurs, modifier la ligue et ses récompenses, et
          gérer ses membres depuis « Gérer » dans Mes Ligues.
        </p>
        <div className="flex flex-col gap-2">
          <Link href={`/ligue?id=${leagues[0].id}`} onClick={close} className="btn-primary w-full">
            Gérer {one ? "la ligue" : "mes ligues"}
          </Link>
          <button type="button" onClick={close} className="btn-secondary w-full">
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
}

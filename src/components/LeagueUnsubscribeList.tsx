"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { leaveLeagueAction, type LeagueState } from "@/app/actions/leagues";
import { LeagueAvatar } from "./LeagueAvatar";

export interface UnsubscribeRow {
  leagueId: string;
  name: string;
  imageAt: number | null;
  members: number;
  competitions: string;
  isAdmin: boolean;
  soleAdmin: boolean;
  rank: number | null;
  of: number;
  points: number;
}

/** Une ligue : détails, classement et « Se désinscrire » avec avertissement puis confirmation. */
function Row({ row }: { row: UnsubscribeRow }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [state, action, pending] = useActionState<LeagueState, FormData>(leaveLeagueAction, {});
  // Désinscription réussie : la page se recharge et affiche l'inscription à une ligue
  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);
  const last = row.members <= 1;

  return (
    <li className="card space-y-3 !p-4">
      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
        <LeagueAvatar leagueId={row.leagueId} name={row.name} at={row.imageAt} size={56} radius={12} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl font-bold uppercase tracking-wide">
            {row.name}
            {row.isAdmin && <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 align-middle text-xs font-semibold normal-case tracking-normal text-neutral-600">Administrateur</span>}
          </p>
          <p className="text-sm text-neutral-600">
            {row.members} joueur{row.members > 1 ? "s" : ""} · {row.competitions}
          </p>
          <p className="text-sm">
            {row.rank ? (
              <>
                Ton classement : <strong className="text-rouge">{row.rank === 1 ? "1er" : `${row.rank}e`}</strong> sur {row.of} ·{" "}
                <strong>{row.points} pts</strong>
              </>
            ) : (
              <span className="text-neutral-500">Pas encore classé · {row.points} pts</span>
            )}
          </p>
        </div>
        {!asking && (
          <button type="button" onClick={() => setAsking(true)} className="btn-primary w-full px-5 py-3 text-base sm:w-auto">
            Se désinscrire
          </button>
        )}
      </div>

      {asking && (
        <form action={action} className="warn-box space-y-3 rounded-lg border px-4 py-3 text-sm">
          <input type="hidden" name="leagueId" value={row.leagueId} />
          <p className="font-semibold">En te désinscrivant de « {row.name} », tu perdras :</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>ta place au classement de la ligue et tes chances de gagner ses récompenses ;</li>
            <li>l’usage de tes Trésors du Terroir dans cette ligue ;</li>
            <li>l’accès à la ligue : pour revenir, il te faudra à nouveau son code d’invitation.</li>
            {last && <li><strong>tu es le dernier joueur : la ligue sera supprimée définitivement.</strong></li>}
          </ul>
          <p>Tes pronostics restent comptés dans le Général R&amp;N et dans tes autres ligues.</p>
          {row.soleAdmin && !last && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-semibold text-red-700">Tu es le seul administrateur : nomme d’abord un autre administrateur.</p>
              <Link href={`/ligue?id=${row.leagueId}#joueurs`} className="btn-secondary border-rouge px-4 py-2 text-rouge">
                Nommer un administrateur
              </Link>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending || (row.soleAdmin && !last)} className="btn-primary px-5 py-2.5">
              {pending ? "Désinscription…" : "Confirmer la désinscription ?"}
            </button>
            <button type="button" onClick={() => setAsking(false)} className="btn-secondary px-4">
              Annuler
            </button>
          </div>
          {state.error && (
            <p role="alert" className="font-semibold text-red-700">
              {state.error}
            </p>
          )}
        </form>
      )}
    </li>
  );
}

/** Ligues du joueur quand il a atteint le maximum : de quoi se désinscrire de l'une d'elles. */
export function LeagueUnsubscribeList({ rows }: { rows: UnsubscribeRow[] }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <Row key={r.leagueId} row={r} />
      ))}
    </ul>
  );
}

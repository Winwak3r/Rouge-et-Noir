"use client";

import { useActionState, useState } from "react";
import {
  adminDeleteLeagueAction,
  adminRemoveMemberAction,
  adminToggleLeagueAdminAction,
  type AdminLeagueState,
} from "@/app/actions/admin-leagues";

/** Boutons d'une ligne de joueur : nommer / retirer admin, renvoyer de la ligue (avec confirmation). */
export function MemberActions({ leagueId, userId, pseudo, isAdmin }: { leagueId: string; userId: string; pseudo: string; isAdmin: boolean }) {
  const [roleState, roleAction, rolePending] = useActionState<AdminLeagueState, FormData>(adminToggleLeagueAdminAction, {});
  const [kickState, kickAction, kickPending] = useActionState<AdminLeagueState, FormData>(adminRemoveMemberAction, {});
  const [confirm, setConfirm] = useState(false);
  const msg = kickState.error ?? roleState.error ?? kickState.success ?? roleState.success;
  const bad = Boolean(kickState.error ?? roleState.error);
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-1.5">
        <form action={roleAction}>
          <input type="hidden" name="leagueId" value={leagueId} />
          <input type="hidden" name="userId" value={userId} />
          <button disabled={rolePending} className="btn-secondary !h-8 !px-2.5 !py-0 text-xs disabled:opacity-50">
            {isAdmin ? "Retirer admin" : "Nommer admin"}
          </button>
        </form>
        {confirm ? (
          <form action={kickAction} className="flex items-center gap-1.5">
            <input type="hidden" name="leagueId" value={leagueId} />
            <input type="hidden" name="userId" value={userId} />
            <button disabled={kickPending} className="inline-flex h-8 items-center rounded-lg bg-[#E53935] px-2.5 text-xs font-semibold text-white disabled:opacity-50">
              Renvoyer {pseudo} ?
            </button>
            <button type="button" onClick={() => setConfirm(false)} className="text-xs text-neutral-500 underline">
              Annuler
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="btn-secondary !h-8 !px-2.5 !py-0 text-xs text-red-700">
            Renvoyer
          </button>
        )}
      </div>
      {msg && <p className={`text-xs ${bad ? "text-red-700" : "text-green-700"}`}>{msg}</p>}
    </div>
  );
}

/** Suppression de la ligue : « SUPPRIMER » à saisir. */
export function AdminDeleteLeague({ leagueId, name, members }: { leagueId: string; name: string; members: number }) {
  const [state, action, pending] = useActionState<AdminLeagueState, FormData>(adminDeleteLeagueAction, {});
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-secondary text-red-700">
        Supprimer la ligue
      </button>
    );
  return (
    <form action={action} className="space-y-3 rounded-lg border border-red-300 bg-red-100 p-4 text-sm text-red-800">
      <input type="hidden" name="leagueId" value={leagueId} />
      <p>
        ⚠️ La ligue « <strong>{name}</strong> » contient <strong>{members} joueur{members > 1 ? "s" : ""}</strong>. Elle disparaîtra pour tous ses
        joueurs, avec son classement. Leurs points restent attachés à leur compte.
      </p>
      <label className="block">
        <span className="mb-1 block font-medium">Pour confirmer, écris SUPPRIMER</span>
        <input name="confirm" autoComplete="off" className="input" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={pending} className="rounded bg-[#E53935] px-3 py-1.5 font-semibold text-white disabled:opacity-50">
          Supprimer définitivement
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-neutral-600 underline">
          Annuler
        </button>
        {state.error && <span className="text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import {
  regenerateInviteAction,
  removeLeagueMemberAction,
  renameLeagueAction,
  updateRewardsAction,
  toggleLeagueAdminAction,
  toggleLeagueMemberAction,
  type LeagueState,
} from "@/app/actions/leagues";
import { leagueImageUrl } from "@/lib/league-url";
import { RewardsField, uploadLeagueImage } from "./LeagueForms";
import { RewardPhotoDialog, toRewardJpeg } from "./RewardPhoto";
import { rewardImageSrc } from "@/lib/reward-image";
import { CompetitionsField, DescriptionField } from "./LeagueFields";
import type { CompetitionCode } from "@/lib/competitions";

function Msg({ state }: { state: LeagueState }) {
  if (state.error) return <span role="alert" className="text-xs text-red-700">{state.error}</span>;
  if (state.success) return <span role="status" className="text-xs text-green-700">{state.success}</span>;
  return null;
}

/** Nom, description et compétitions de la ligue. */
export function RenameLeagueForm(props: {
  leagueId: string;
  name: string;
  description: string | null;
  competitions: string[];
  logos?: Partial<Record<CompetitionCode, string>>;
}) {
  const [state, action, pending] = useActionState<LeagueState, FormData>(renameLeagueAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="leagueId" value={props.leagueId} />
      <label className="block text-sm">
        <span className="label">Nom de la ligue</span>
        <input name="name" defaultValue={props.name} required minLength={3} maxLength={40} className="input" />
      </label>
      <DescriptionField defaultValue={props.description ?? ""} />
      <CompetitionsField defaultValue={props.competitions} logos={props.logos} />
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={pending} className="btn-primary">Enregistrer</button>
        <Msg state={state} />
      </div>
    </form>
  );
}

export function LeagueImageEditor({ leagueId, at }: { leagueId: string; at: number | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setMsg(null);
    try {
      await uploadLeagueImage(leagueId, f);
      setMsg("Image enregistrée.");
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm("Supprimer l’image de la ligue ?")) return;
    await fetch(`/api/league/${encodeURIComponent(leagueId)}/image`, { method: "DELETE" });
    router.refresh();
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {at ? <img src={leagueImageUrl(leagueId, at)} alt="" className="h-16 w-16 rounded-lg object-cover ring-1 ring-neutral-300" /> : null}
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-secondary px-3 py-1.5">
        {busy ? "Envoi…" : at ? "Changer l’image" : "Ajouter une image"}
      </button>
      {at && (
        <button type="button" onClick={remove} className="btn-secondary px-3 py-1.5">
          Supprimer
        </button>
      )}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {msg && <span className="text-sm text-neutral-600">{msg}</span>}
    </div>
  );
}

export function InviteBox({ leagueId, url, code, qrSvg, qrPng }: { leagueId: string; url: string; code: string; qrSvg: string; qrPng: string }) {
  const [copied, setCopied] = useState(false);
  const [state, action, pending] = useActionState<LeagueState, FormData>(regenerateInviteAction, {});
  const share = async () => {
    if (navigator.share) await navigator.share({ title: "Rouge & Noir", text: "Rejoins ma ligue de pronostics Rouge & Noir !", url }).catch(() => undefined);
    else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
      <div className="min-w-0 space-y-3 text-sm">
        <div>
          <p className="label">Lien d’invitation</p>
          <div className="flex gap-2">
            <input readOnly value={url} className="input min-w-0 text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Lien d’invitation" />
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="btn-secondary shrink-0 px-3"
            >
              {copied ? "Copié ✓" : "Copier"}
            </button>
          </div>
        </div>
        <p>
          Code à saisir : <strong className="font-mono text-base tracking-widest">{code}</strong>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={share} className="invite-blue-bg rounded-lg px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90">Partager</button>
          <a href={qrPng} download={`invitation-${code}.png`} className="btn-secondary px-3 py-1.5">Télécharger le QR code</a>
        </div>
        <form
          action={action}
          onSubmit={(e) => {
            if (!window.confirm("Créer un nouveau lien ? L’ancien lien, l’ancien code et l’ancien QR code ne fonctionneront plus.")) e.preventDefault();
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input type="hidden" name="leagueId" value={leagueId} />
          <button disabled={pending} className="text-xs text-neutral-600 underline underline-offset-2">Générer un nouveau lien (désactive l’ancien)</button>
          <Msg state={state} />
        </form>
      </div>
      {/* QR code : produit côté serveur par la bibliothèque qrcode (contenu sûr) */}
      <div className="h-40 w-40 rounded-lg bg-white p-2 ring-1 ring-neutral-300" aria-label="QR code d’invitation" role="img" dangerouslySetInnerHTML={{ __html: qrSvg }} />
    </div>
  );
}

function SmallAction(props: { action: (s: LeagueState, f: FormData) => Promise<LeagueState>; leagueId: string; userId: string; label: string; confirm?: string; danger?: boolean }) {
  const [state, action, pending] = useActionState<LeagueState, FormData>(props.action, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (props.confirm && !window.confirm(props.confirm)) e.preventDefault();
      }}
      className="inline-flex flex-wrap items-center gap-1"
    >
      <input type="hidden" name="leagueId" value={props.leagueId} />
      <input type="hidden" name="userId" value={props.userId} />
      <button disabled={pending} className={`btn-secondary px-2 py-1 text-xs ${props.danger ? "text-red-700" : ""}`}>
        {props.label}
      </button>
      <Msg state={state} />
    </form>
  );
}

export function MemberActions(props: { leagueId: string; userId: string; pseudo: string; isAdmin: boolean; isActive: boolean; isMe: boolean }) {
  if (props.isMe) return <span className="text-xs text-neutral-500">C’est toi</span>;
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {props.isActive && (
        <SmallAction
          action={toggleLeagueAdminAction}
          leagueId={props.leagueId}
          userId={props.userId}
          label={props.isAdmin ? "Retirer admin" : "Nommer admin"}
          confirm={props.isAdmin ? undefined : `Nommer ${props.pseudo} administrateur de la ligue ?`}
        />
      )}
      <SmallAction action={toggleLeagueMemberAction} leagueId={props.leagueId} userId={props.userId} label={props.isActive ? "Désactiver" : "Réactiver"} />
      <SmallAction
        action={removeLeagueMemberAction}
        leagueId={props.leagueId}
        userId={props.userId}
        label="Supprimer"
        danger
        confirm={`Retirer ${props.pseudo} de la ligue ? (Son compte sur le site n’est pas supprimé.)`}
      />
    </div>
  );
}

/**
 * Gérer ma ligue : « Les récompenses de la ligue ». Un bouton ouvre les 11 cases (1er → 10e, dernier),
 * modifiables jusqu'au premier match de la ligue.
 */
export function RewardsEditor({ leagueId, rewards }: { leagueId: string; rewards: { ranks: string[]; last: string; images?: Record<string, number> } | null }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<LeagueState, FormData>(updateRewardsAction, {});
  if (!open)
    return (
      <div className="space-y-3">
        {rewards && <AdminRewardsList leagueId={leagueId} rewards={rewards} />}
        <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setOpen(true)} className="btn-primary">
          {rewards ? "Modifier les récompenses" : "Ajouter des récompenses"}
        </button>
        <Msg state={state} />
        </div>
      </div>
    );
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="leagueId" value={leagueId} />
      <RewardsField defaults={rewards} />
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={pending} className="btn-primary">
          {pending ? "Enregistrement…" : "Enregistrer les récompenses"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
          Fermer
        </button>
        <Msg state={state} />
      </div>
    </form>
  );
}

const REWARD_MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };

/**
 * Gérer : liste des récompenses avec, en bout de chaque ligne, la photo de la récompense (JPEG, JPG ou PNG) :
 * « Ajouter une photo », ou icône pour la voir + « Remplacer » / « Supprimer ». Possible à tout moment,
 * même une fois les récompenses verrouillées.
 */
export function AdminRewardsList({ leagueId, rewards }: { leagueId: string; rewards: { ranks: string[]; last: string; images?: Record<string, number> } }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<{ src: string; title: string } | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const rows = [...rewards.ranks.map((text, i) => ({ slot: String(i + 1), rank: i + 1, text })), { slot: "last", rank: 0, text: rewards.last }].filter(
    (r) => r.text,
  );
  const base = `/api/league/${encodeURIComponent(leagueId)}/reward-image/`;

  async function upload(slot: string, file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png)$/.test(file.type)) return setError("Format non accepté : JPEG, JPG ou PNG.");
    setBusy(slot);
    try {
      const fd = new FormData();
      fd.append("file", await toRewardJpeg(file), "recompense.jpg");
      const res = await fetch(base + slot, { method: "PUT", body: fd });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Envoi de la photo impossible.");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
      const el = inputs.current[slot];
      if (el) el.value = "";
    }
  }

  async function remove(slot: string) {
    if (!window.confirm("Supprimer la photo de cette récompense ?")) return;
    setBusy(slot);
    setError(null);
    const res = await fetch(base + slot, { method: "DELETE" });
    setBusy(null);
    if (res.ok) router.refresh();
    else setError("Suppression impossible.");
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {rows.map(({ slot, rank, text }) => {
          const medal = REWARD_MEDAL[rank];
          const at = rewards.images?.[slot];
          const src = at ? rewardImageSrc(leagueId, slot, at) : null;
          return (
            <li key={slot} className="flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`grid h-7 min-w-[3.25rem] shrink-0 place-items-center rounded-md px-1.5 font-display text-sm font-bold uppercase leading-none ${
                  rank === 0 ? "bg-rouge text-white" : medal ? "text-white" : "bg-neutral-100 text-neutral-700"
                }`}
                style={medal ? { backgroundColor: medal } : undefined}
              >
                {rank === 0 ? "Dernier" : rank === 1 ? "1er" : `${rank}e`}
              </span>
              <span className="min-w-0 flex-1">{text}</span>
              {/* Bout de ligne : photo de la récompense */}
              <span className="ml-auto flex shrink-0 items-center gap-2">
                {src && (
                  <button type="button" onClick={() => setView({ src, title: text })} className="overflow-hidden rounded-md ring-1 ring-neutral-200" title="Voir la photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-8 w-11 object-cover" />
                  </button>
                )}
                <input
                  ref={(el) => {
                    inputs.current[slot] = el;
                  }}
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => upload(slot, e.target.files?.[0])}
                />
                <button type="button" disabled={busy === slot} onClick={() => inputs.current[slot]?.click()} className="btn-secondary px-3 py-1.5 text-xs">
                  {busy === slot ? "Envoi…" : src ? "Remplacer" : "Ajouter une photo"}
                </button>
                {src && (
                  <button type="button" disabled={busy === slot} onClick={() => remove(slot)} className="text-xs font-semibold text-red-600 hover:underline">
                    Supprimer
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {view && <RewardPhotoDialog src={view.src} title={view.title} onClose={() => setView(null)} />}
    </div>
  );
}

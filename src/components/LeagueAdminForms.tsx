"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import {
  createInviteAction,
  regenerateInviteAction,
  setMembersCanInviteAction,
  removeLeagueMemberAction,
  renameLeagueAction,
  updateRewardsAction,
  toggleLeagueAdminAction,
  toggleLeagueMemberAction,
  type LeagueState,
} from "@/app/actions/leagues";
import { leagueImageUrl } from "@/lib/league-url";
import { RewardsField, uploadLeagueImage } from "./LeagueForms";
import { LeagueAvatar } from "./LeagueAvatar";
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
  /** Compétitions déjà commencées cette saison (choix figé) */
  lockedCompetitions?: string[];
  /** Image de la ligue : à gauche du nom et de la description ; les compétitions passent dessous, sur toute la largeur */
  image?: ReactNode;
}) {
  const [state, action, pending] = useActionState<LeagueState, FormData>(renameLeagueAction, {});
  return (
    <form action={action} className="grid gap-x-5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)]">
      <input type="hidden" name="leagueId" value={props.leagueId} />
      {props.image && <div className="sm:row-span-1">{props.image}</div>}
      <div className={`min-w-0 space-y-3 ${props.image ? "" : "sm:col-span-2"}`}>
        <label className="block text-sm">
          <span className="label">Nom de la ligue</span>
          <input name="name" defaultValue={props.name} required minLength={3} maxLength={40} className="input" />
        </label>
        <DescriptionField defaultValue={props.description ?? ""} />
      </div>
      <div className="space-y-3 sm:col-span-2">
        <CompetitionsField defaultValue={props.competitions} logos={props.logos} locked={props.lockedCompetitions} tiles />
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={pending} className="btn-primary">Enregistrer</button>
          <Msg state={state} />
        </div>
      </div>
    </form>
  );
}

/**
 * Gérer : image de la ligue, à gauche du nom et de la description. Même fonctionnement que la photo de profil :
 * ordinateur → voile avec un crayon et « Changer » au survol ; téléphone → petit crayon posé sur l'image ;
 * un clic propose « Choisir une nouvelle image » ou « Supprimer l'image ».
 */
export function LeagueImageEditor({ leagueId, name, at, size = 128 }: { leagueId: string; name: string; at: number | null; size?: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Fermeture du choix : clic ailleurs ou touche Échap
  useEffect(() => {
    if (!menu) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", out);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", out);
      window.removeEventListener("keydown", esc);
    };
  }, [menu]);

  // Message de confirmation : disparaît tout seul
  useEffect(() => {
    if (!msg?.ok) return;
    const t = setTimeout(() => setMsg(null), 3000);
    return () => clearTimeout(t);
  }, [msg]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setMsg(null);
    try {
      await uploadLeagueImage(leagueId, f);
      setMsg({ ok: true, text: "Image enregistrée." });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const remove = async () => {
    setMenu(false);
    if (!window.confirm("Supprimer l’image de la ligue ?")) return;
    setBusy(true);
    const res = await fetch(`/api/league/${encodeURIComponent(leagueId)}/image`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      setMsg({ ok: true, text: "Image supprimée." });
      router.refresh();
    } else setMsg({ ok: false, text: "Suppression impossible." });
  };

  return (
    <div ref={box} className="relative shrink-0 self-start" style={{ width: size }}>
      <button
        type="button"
        disabled={busy}
        onClick={() => setMenu((m) => !m)}
        aria-label="Changer l’image de la ligue"
        aria-haspopup="menu"
        aria-expanded={menu}
        className="group relative block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
        style={{ width: size, height: size }}
      >
        <LeagueAvatar leagueId={leagueId} name={name} at={at} size={size} radius={12} />
        {/* Ordinateur : voile avec crayon au survol */}
        <span
          className={`absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-xl bg-black/60 text-xs font-bold uppercase text-white transition-opacity duration-200 ${
            busy ? "opacity-100" : "opacity-0 lg:group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        >
          {busy ? (
            "Envoi…"
          ) : (
            <>
              <PencilGlyph size={22} />
              Changer
            </>
          )}
        </span>
        {/* Téléphone : petit crayon posé sur l'image */}
        <span className="absolute -bottom-1 -right-1 inline-flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-surface text-neutral-600 shadow lg:hidden">
          <PencilGlyph size={14} />
        </span>
      </button>

      {menu && (
        <div role="menu" aria-label="Image de la ligue" className="pickers-dialog absolute left-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl bg-surface py-1 shadow-xl ring-1 ring-neutral-200">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false);
              input.current?.click();
            }}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold hover:bg-neutral-100"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            {at ? "Choisir une nouvelle image" : "Ajouter une image"}
          </button>
          {at && (
            <button type="button" role="menuitem" onClick={remove} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-neutral-100">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              </svg>
              Supprimer l’image
            </button>
          )}
          <p className="border-t border-neutral-200 px-4 py-2 text-[11px] leading-snug text-neutral-500">Image recadrée au carré automatiquement.</p>
        </div>
      )}

      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {msg && (
        <p role="status" className={`mt-2 text-center text-xs font-semibold ${msg.ok ? "text-green-700" : "text-red-700"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

function PencilGlyph({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

/**
 * Invitations à usage unique : chaque clic crée un nouveau lien (avec son QR code et son code), valable
 * une seule fois et 7 jours. Le joueur qui l'utilise le « consomme » : il ne peut pas être repartagé.
 */
export function InviteBox({ leagueId }: { leagueId: string }) {
  const [invite, setInvite] = useState<{ url: string; code: string; qrSvg: string; qrPng: string; expiresAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const create = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const r = await createInviteAction(leagueId);
      if ("error" in r) setError(r.error);
      else setInvite(r);
    } catch {
      setError("Création de l’invitation impossible. Réessaie.");
    } finally {
      setBusy(false);
    }
  };
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const share = async (url: string) => {
    if (navigator.share) await navigator.share({ title: "Rouge & Noir", text: "Rejoins ma ligue de pronostics Rouge & Noir !", url }).catch(() => undefined);
    else await copy(url);
  };
  const until = invite ? new Date(invite.expiresAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) : "";

  if (!invite)
    return (
      <div className="space-y-2 text-sm">
        <p className="text-neutral-600">
          Chaque invitation (lien, QR code ou code) ne sert <strong>qu’une seule fois</strong> : crée une invitation par joueur à inviter.
        </p>
        <button type="button" onClick={create} disabled={busy} className="invite-blue-bg rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
          {busy ? "Création…" : "Créer une invitation"}
        </button>
        {error && (
          <p role="alert" className="text-xs text-red-700">
            {error}
          </p>
        )}
      </div>
    );

  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
      <div className="min-w-0 space-y-3 text-sm">
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
          Invitation pour <strong>un seul joueur</strong>, valable jusqu’au {until}. Une fois utilisée, elle ne fonctionne plus.
        </p>
        <div>
          <p className="label">Lien d’invitation</p>
          <div className="flex gap-2">
            <input readOnly value={invite.url} className="input min-w-0 text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Lien d’invitation" />
            <button type="button" onClick={() => copy(invite.url)} className="btn-secondary shrink-0 px-3">
              {copied ? "Copié ✓" : "Copier"}
            </button>
          </div>
        </div>
        <p>
          Code à saisir : <strong className="font-mono text-base tracking-widest">{invite.code}</strong>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => share(invite.url)} className="invite-blue-bg rounded-lg px-3 py-1.5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
            Partager
          </button>
          <a href={invite.qrPng} download={`invitation-${invite.code}.png`} className="btn-secondary px-3 py-1.5">
            Télécharger le QR code
          </a>
          <button type="button" onClick={create} disabled={busy} className="text-xs text-neutral-600 underline underline-offset-2">
            {busy ? "Création…" : "Inviter un autre joueur (nouvelle invitation)"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-xs text-red-700">
            {error}
          </p>
        )}
      </div>
      {/* QR code : produit côté serveur par la bibliothèque qrcode (contenu sûr) */}
      <div className="h-40 w-40 rounded-lg bg-white p-2 ring-1 ring-neutral-300" aria-label="QR code d’invitation" role="img" dangerouslySetInnerHTML={{ __html: invite.qrSvg }} />
    </div>
  );
}

/** Administrateur : qui peut inviter dans la ligue (verrouillé à « administrateurs » dès 2 administrateurs). */
export function InvitePermissionForm({ leagueId, membersCanInvite, locked }: { leagueId: string; membersCanInvite: boolean; locked: boolean }) {
  const [state, action, pending] = useActionState<LeagueState, FormData>(setMembersCanInviteAction, {});
  const current = locked ? "admins" : membersCanInvite ? "all" : "admins";
  return (
    <form action={action} className="space-y-2 rounded-lg border border-neutral-200 p-3 text-sm">
      <input type="hidden" name="leagueId" value={leagueId} />
      <p className="font-semibold">Qui peut inviter des joueurs ?</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {(
          [
            ["all", "Tous les joueurs de la ligue"],
            ["admins", "Seulement les administrateurs"],
          ] as const
        ).map(([v, label]) => (
          <label key={v} className={`inline-flex items-center gap-2 ${locked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
            <input
              type="radio"
              name="mode"
              value={v}
              defaultChecked={current === v}
              disabled={locked || pending}
              onChange={(e) => e.currentTarget.form?.requestSubmit()}
              className="h-4 w-4 accent-rouge"
            />
            {label}
          </label>
        ))}
        {locked && (
          <span aria-hidden className="text-neutral-500">
            🔒
          </span>
        )}
      </div>
      {locked ? (
        <p className="text-xs text-neutral-500">La ligue a plusieurs administrateurs : seuls les administrateurs peuvent inviter (choix verrouillé).</p>
      ) : (
        <Msg state={state} />
      )}
    </form>
  );
}

/** Code permanent de l'affiche : nouveau code (l'ancien code et l'ancien QR de l'affiche ne fonctionnent plus) */
export function PosterCodeReset({ leagueId, code }: { leagueId: string; code: string }) {
  const [state, action, pending] = useActionState<LeagueState, FormData>(regenerateInviteAction, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("Créer un nouveau code pour l’affiche ? L’ancien code et le QR code des affiches déjà imprimées ne fonctionneront plus.")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-2 text-xs text-neutral-600"
    >
      <input type="hidden" name="leagueId" value={leagueId} />
      <span>
        Code de l’affiche : <strong className="font-mono tracking-widest text-noir">{code}</strong> (réutilisable, réservé à l’affiche)
      </span>
      <button disabled={pending} className="underline underline-offset-2">
        Changer ce code
      </button>
      <Msg state={state} />
    </form>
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
            // Téléphone : place et récompense sur une ligne, la photo et ses boutons dessous (plus de chevauchement)
            <li key={slot} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 border-b border-neutral-100 pb-2 text-sm last:border-0 sm:flex sm:border-0 sm:pb-0">
              <span
                className={`grid h-7 min-w-[3.25rem] shrink-0 place-items-center rounded-md px-1.5 font-display text-sm font-bold uppercase leading-none ${
                  rank === 0 ? "bg-rouge text-white" : medal ? "text-white" : "bg-neutral-100 text-neutral-700"
                }`}
                style={medal ? { backgroundColor: medal } : undefined}
              >
                {rank === 0 ? "Dernier" : rank === 1 ? "1er" : `${rank}e`}
              </span>
              <span className="min-w-0 flex-1 break-words">{text}</span>
              {/* Bout de ligne : photo de la récompense */}
              <span className="col-start-2 flex shrink-0 flex-wrap items-center gap-2 sm:ml-auto">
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

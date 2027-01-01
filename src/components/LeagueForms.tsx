"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { createLeagueAction, deleteLeagueAction, joinLeagueAction, leaveLeagueAction, type LeagueState } from "@/app/actions/leagues";
import { toSquareJpeg } from "./AvatarEditor";
import { toRewardJpeg } from "./RewardPhoto";
import { CompetitionsField } from "./LeagueFields";
import type { CompetitionCode } from "@/lib/competitions";
import { LeagueDurationField, type DurationMatch } from "./LeagueDurationField";
import { LeagueRecap } from "./LeagueRecap";
import { QrScanner } from "./QrScanner";
import { LeaveGuard } from "./LeaveGuard";
import { MIN_LEAGUE_MATCHES } from "@/lib/league-limits";

/** Envoie la photo d'une récompense (place « 1 » … « 10 » ou « last »), réduite dans le navigateur. */
async function uploadRewardImage(leagueId: string, slot: string, file: File): Promise<void> {
  if (!/^image\/(jpeg|png)$/.test(file.type)) throw new Error("Photo de récompense : JPEG, JPG ou PNG seulement.");
  const fd = new FormData();
  fd.append("file", await toRewardJpeg(file), "recompense.jpg");
  const res = await fetch(`/api/league/${encodeURIComponent(leagueId)}/reward-image/${slot}`, { method: "PUT", body: fd });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Envoi de la photo impossible.");
}

/** Envoie l'image d'une ligue (recadrée au carré, 256 px). */
export async function uploadLeagueImage(leagueId: string, file: File): Promise<void> {
  const blob = await toSquareJpeg(file);
  const fd = new FormData();
  fd.append("file", blob, "ligue.jpg");
  const res = await fetch(`/api/league/${encodeURIComponent(leagueId)}/image`, { method: "PUT", body: fd });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Envoi de l’image impossible.");
}

function Msg({ state }: { state: LeagueState }) {
  if (state.error) return <p role="alert" className="text-sm text-red-700">{state.error}</p>;
  if (state.success) return <p role="status" className="text-sm text-green-700">{state.success}</p>;
  return null;
}

/** Téléphone ou tablette avec appareil photo : on propose le lecteur de QR code */
function useCanScan() {
  const [can, setCan] = useState(false);
  useEffect(() => {
    setCan(window.matchMedia("(pointer: coarse)").matches && Boolean(navigator.mediaDevices?.getUserMedia));
  }, []);
  return can;
}

export function JoinLeagueForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<LeagueState, FormData>(joinLeagueAction, {});
  const canScan = useCanScan();
  const [scan, setScan] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state.success) {
      router.refresh();
      onDone?.();
    }
  }, [state, router, onDone]);
  return (
    <div className="space-y-3">
      <form ref={form} action={action} className="space-y-2">
        {canScan && <p className="text-xs font-bold uppercase tracking-wide text-neutral-500">Avec un code</p>}
        <div className="flex gap-2">
          <input ref={input} name="code" required placeholder="Code de la ligue (ex. K7PM3QXA)" autoComplete="off" className="input uppercase" aria-label="Code de la ligue" />
          <button disabled={pending} className="btn-primary shrink-0 !bg-[#1D4ED8] hover:!bg-[#1a44bf] focus-visible:!outline-[#1D4ED8]">
            {pending ? "…" : "Rejoindre"}
          </button>
        </div>
        <Msg state={state} />
      </form>
      {/* Téléphones et tablettes : rejoindre en scannant le QR code de l'invitation */}
      {canScan && (
        <>
          <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wide text-neutral-500">
            <span className="h-px flex-1 bg-neutral-200" />
            ou
            <span className="h-px flex-1 bg-neutral-200" />
          </div>
          <button
            type="button"
            onClick={() => setScan(true)}
            className="flex w-full items-center justify-center gap-3 rounded-xl border-2 border-[#1D4ED8] px-4 py-3 font-bold text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8] hover:text-white"
          >
            <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
              <rect x="8" y="8" width="3" height="3" />
              <rect x="13" y="8" width="3" height="3" />
              <rect x="8" y="13" width="3" height="3" />
              <path d="M13 13h3v3" />
            </svg>
            Scanner un QR code
          </button>
        </>
      )}
      {scan && (
        <QrScanner
          onClose={() => setScan(false)}
          onCode={(code) => {
            setScan(false);
            if (input.current) input.current.value = code;
            form.current?.requestSubmit();
          }}
        />
      )}
    </div>
  );
}

export function CreateLeagueForm({
  onDone,
  logos,
  withRewards = false,
  matches,
}: {
  onDone?: () => void;
  logos?: Partial<Record<CompetitionCode, string>>;
  /** Page « Créer / Rejoindre » : cases « Les récompenses de la ligue » (pas dans la fenêtre de première connexion) */
  withRewards?: boolean;
  /** Matchs à venir de la saison : « Durée de la ligue » (fin de saison ou date de fin), page « Créer / Rejoindre » */
  matches?: DurationMatch[];
}) {
  const router = useRouter();
  const [state, setState] = useState<LeagueState>({});
  const [pending, start] = useTransition();
  const [picked, setPicked] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [rewardPhotos, setRewardPhotos] = useState<Record<string, File>>({});
  // Récapitulatif avant la création réelle de la ligue
  const [recap, setRecap] = useState<FormData | null>(null);
  // Formulaire commencé : confirmation avant de quitter la page (page « Créer / Rejoindre »)
  const [dirty, setDirty] = useState(false);
  const review = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    const error =
      name.length < 3
        ? "Donne un nom à ta ligue (3 caractères au moins)."
        : fd.getAll("competitions").length === 0
          ? "Choisis au moins une compétition."
          : fd.get("duration") === "partial" && !fd.get("endsOn")
            ? "Choisis dans le calendrier le jour de fin de ta ligue."
            : fd.get("duration") === "partial" && Number(fd.get("endsMatches") ?? 0) < MIN_LEAGUE_MATCHES
              ? `Une ligue sur une partie de la saison doit compter au moins ${MIN_LEAGUE_MATCHES} matchs : choisis un jour de fin plus lointain.`
              : null;
    setState(error ? { error } : {});
    if (!error) setRecap(fd);
  };

  // Tout se fait dans une seule fonction : création, PUIS envoi de l'image, PUIS fermeture.
  // (Dans la fenêtre de bienvenue, la création fait disparaître la fenêtre : un envoi déclenché
  // après coup par un effet n'avait jamais lieu, d'où l'image perdue.)
  const submit = (fd: FormData) =>
    start(async () => {
      const r = await createLeagueAction({}, fd);
      setState(r);
      if (!r.leagueId) setRecap(null); // erreur : retour au formulaire, message affiché sous le bouton
      if (r.leagueId && picked) {
        await uploadLeagueImage(r.leagueId, picked).catch((e) => setImgError((e as Error).message));
      }
      // Photos des récompenses saisies (seulement pour les places remplies)
      if (r.leagueId) {
        for (const [slot, file] of Object.entries(rewardPhotos)) {
          const text = String(fd.get(slot === "last" ? "reward_last" : `reward_${slot}`) ?? "").trim();
          if (!text) continue;
          await uploadRewardImage(r.leagueId, slot, file).catch((e) => setImgError((e as Error).message));
        }
      }
      if (r.leagueId) {
        setDirty(false); // ligue créée : plus rien à perdre
        if (onDone) {
          router.refresh();
          onDone();
        } else {
          // Page « Créer / Rejoindre » : on passe directement sur la nouvelle ligue (Mes Ligues l'affiche)
          router.push("/ligues");
        }
      }
    });

  return (
    <form onSubmit={review} onChange={() => setDirty(true)} className="space-y-4">
      {withRewards && (
        <LeaveGuard
          active={dirty && !pending}
          title="Quitter la création ?"
          text="Ta ligue n’est pas encore créée : si tu quittes maintenant, toutes les informations saisies seront perdues."
        />
      )}
      {/* En-tête de la ligue, comme le profil d'un joueur : photo ronde, nom, description */}
      <div className="flex items-center gap-4 sm:gap-6">
        <label
          title={preview ? "Changer la photo" : "Ajouter une photo"}
          className="group relative grid h-20 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-dashed border-neutral-300 bg-neutral-50 text-neutral-500 shadow-sm transition-colors hover:border-rouge hover:text-rouge sm:h-24 sm:w-24"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-0.5 text-xs font-semibold">
              <svg aria-hidden viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              Ajouter
            </span>
          )}
          <span className="sr-only">Photo de la ligue (facultatif)</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setPicked(f);
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
          />
        </label>
        <div className="min-w-0 flex-1 space-y-1.5">
          <input
            name="name"
            required
            minLength={3}
            maxLength={40}
            aria-label="Nom de la ligue"
            placeholder="Nom de la ligue (40 caractères maximum)"
            className="w-full border-b-2 border-dashed border-neutral-300 bg-transparent py-1 font-display text-2xl font-bold tracking-wide outline-none placeholder:text-base placeholder:font-sans placeholder:font-normal placeholder:italic placeholder:tracking-normal placeholder:text-neutral-400 focus:border-rouge sm:text-3xl"
          />
          <input
            name="description"
            maxLength={50}
            aria-label="Description de la ligue (facultatif)"
            placeholder="Description (50 caractères maximum)"
            className="w-full border-b border-dashed border-neutral-300 bg-transparent py-1 text-sm text-neutral-600 outline-none placeholder:italic placeholder:text-neutral-400 focus:border-rouge sm:text-base"
          />
        </div>
      </div>
      <CompetitionsField logos={logos} tiles />
      {matches && <LeagueDurationField matches={matches} />}
      {withRewards && <RewardsField onPhotos={setRewardPhotos} />}
      <button disabled={pending} className="btn-primary">
        {pending ? "Création…" : "Voir le récapitulatif"}
      </button>
      {recap && (
        <LeagueRecap
          data={recap}
          photo={preview}
          rewardPhotos={rewardPhotos}
          logos={logos}
          withRewards={withRewards}
          pending={pending}
          onEdit={() => setRecap(null)}
          onConfirm={() => submit(recap)}
        />
      )}
      <Msg state={state} />
      {imgError && <p className="text-sm text-orange-700">Ligue créée, mais une photo n’a pas pu être envoyée : {imgError}</p>}
    </form>
  );
}

/** Couleur des places du podium (mêmes teintes que le podium du classement) */
const REWARD_MEDALS: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };

/** Texte de la règle « gage du dernier » (ligues de 10 joueurs ou moins), sur fond rouge comme les avertissements du site */
export function LastRuleNote({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-lg bg-rouge px-3 py-2 text-xs font-medium leading-snug text-white ${className}`}>
      Ligue de 10 joueurs ou moins : au verrouillage des récompenses (coup d’envoi du premier match de la ligue), le gage du dernier
      remplace la récompense de sa place au classement (de la 2e à la 10e). Exemple : ligue de 6 joueurs, le gage devient la récompense du 6e.
    </p>
  );
}

const placeName = (rank: number) => (rank === 0 ? "Dernier" : rank === 1 ? "1er" : `${rank}e`);

/**
 * « Les récompenses de la ligue » : le podium (1er → 3e) et le dernier, toutes facultatives ; le bouton « + »
 * ajoute une place, de la 4e à la 10e. `onPhotos` (création d'une ligue) : une photo par récompense, envoyée
 * après la création ; ailleurs, les photos se gèrent dans « Gérer ».
 */
export function RewardsField({
  defaults,
  onPhotos,
}: {
  defaults?: { ranks: string[]; last: string } | null;
  onPhotos?: (files: Record<string, File>) => void;
}) {
  const highest = defaults ? defaults.ranks.reduce((n, t, i) => (t ? i + 1 : n), 0) : 0;
  const [count, setCount] = useState(Math.max(3, highest));
  const [photos, setPhotos] = useState<Record<string, { file: File; url: string }>>({});
  // Textes des places 1 à 10 (suivis ici pour pouvoir retirer une place ajoutée et remonter les suivantes)
  const [values, setValues] = useState<string[]>(() => Array.from({ length: 10 }, (_, i) => defaults?.ranks[i] ?? ""));
  const publish = (next: Record<string, { file: File; url: string }>) =>
    onPhotos?.(Object.fromEntries(Object.entries(next).map(([k, v]) => [k, v.file])));
  const pick = (slot: string, file: File | undefined) => {
    setPhotos((p) => {
      const next = { ...p };
      if (file) next[slot] = { file, url: URL.createObjectURL(file) };
      else delete next[slot];
      publish(next);
      return next;
    });
  };
  /** Retire la place `rank` (4e à 10e) : les places suivantes remontent d'un cran, avec leur photo */
  const removePlace = (rank: number) => {
    setValues((v) => [...v.slice(0, rank - 1), ...v.slice(rank), ""]);
    setPhotos((p) => {
      const next: Record<string, { file: File; url: string }> = {};
      for (const [k, v] of Object.entries(p)) {
        const n = Number(k);
        if (k === "last" || n < rank) next[k] = v;
        else if (n > rank) next[String(n - 1)] = v;
      }
      publish(next);
      return next;
    });
    setCount((c) => Math.max(3, c - 1));
  };
  const places = [...Array.from({ length: count }, (_, i) => ({ key: `reward_${i + 1}`, slot: String(i + 1), rank: i + 1 }))];
  const row = ({ key, slot, rank }: { key: string; slot: string; rank: number }) => {
    const medal = REWARD_MEDALS[rank];
    const photo = photos[slot];
    return (
      <div
        key={key}
        className={`flex min-w-0 items-center gap-2 rounded-xl border-2 bg-[var(--color-surface)] p-2 ${rank === 0 ? "border-rouge" : "border-neutral-200"}`}
        style={medal ? { borderColor: medal } : undefined}
      >
        <span
          className={`grid h-9 min-w-[3.25rem] shrink-0 place-items-center rounded-lg px-1.5 font-display text-base font-bold uppercase leading-none ${
            rank === 0 ? "bg-rouge text-white" : medal ? "text-white" : "bg-neutral-100 text-neutral-700"
          }`}
          style={medal ? { backgroundColor: medal } : undefined}
        >
          {placeName(rank)}
        </span>
        <input
          name={key}
          maxLength={80}
          {...(rank === 0
            ? { defaultValue: defaults?.last ?? "" }
            : { value: values[rank - 1], onChange: (e: ChangeEvent<HTMLInputElement>) => setValues((v) => v.map((x, i) => (i === rank - 1 ? e.target.value : x))) })}
          className="min-w-0 flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-neutral-400"
          placeholder={rank === 1 ? "Ex. Le maillot de la saison" : rank === 0 ? "Ex. Paie sa tournée au Roazhon Park" : "Récompense"}
          aria-label={rank === 0 ? "Récompense du dernier" : `Récompense du ${placeName(rank)}`}
        />
        {onPhotos && (
          <label
            title={photo ? "Changer la photo" : "Ajouter une photo de la récompense"}
            className="relative grid h-9 w-11 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border border-dashed border-neutral-300 text-neutral-500 hover:border-rouge hover:text-rouge"
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.url} alt="" className="h-full w-full object-cover" />
            ) : (
              <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            )}
            <span className="sr-only">{`Photo de la récompense du ${placeName(rank)}`}</span>
            <input type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" className="hidden" onChange={(e) => pick(slot, e.target.files?.[0])} />
          </label>
        )}
        {/* Places ajoutées (4e à 10e) : on peut les retirer */}
        {rank >= 4 && (
          <button
            type="button"
            onClick={() => removePlace(rank)}
            aria-label={`Retirer la ${placeName(rank)} place`}
            title={`Retirer la ${placeName(rank)} place`}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
          >
            <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </svg>
          </button>
        )}
      </div>
    );
  };
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="label">Les récompenses de la ligue</legend>
      <p className="-mt-1 text-xs text-neutral-500">
        Facultatif : remplis seulement les places que tu veux récompenser (ou le gage du dernier). Pour des cadeaux, favorise les commerces
        locaux et la boutique officielle du Stade Rennais.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {places.map(row)}
        {count < 10 && (
          <button
            type="button"
            onClick={() => setCount((c) => Math.min(10, c + 1))}
            className="flex min-h-[3.5rem] items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 text-sm font-semibold text-neutral-600 hover:border-green-600 hover:text-green-700"
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-green-600 text-lg font-bold leading-none text-white">+</span>
            Ajouter la {count + 1}e place
          </button>
        )}
        {row({ key: "reward_last", slot: "last", rank: 0 })}
      </div>
      <LastRuleNote />
    </fieldset>
  );
}

export function LeaveLeagueForm({ leagueId, name }: { leagueId: string; name: string }) {
  const [state, action, pending] = useActionState<LeagueState, FormData>(leaveLeagueAction, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`Quitter la ligue « ${name} » ?`)) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <input type="hidden" name="leagueId" value={leagueId} />
      <button disabled={pending} className="btn-secondary px-3 py-1 text-xs text-red-700">
        Quitter
      </button>
      {state.error && <span className="text-xs text-red-700">{state.error}</span>}
    </form>
  );
}

/** Fenêtre de première connexion : rejoindre une ligue avec son code, ou en créer une. */
export function LeagueOnboarding({
  canCreate,
  logos,
  waitForEvent,
}: {
  canCreate: boolean;
  logos?: Partial<Record<CompetitionCode, string>>;
  /** Attendre la fin d'une autre fenêtre (didacticiel de la première connexion) */
  waitForEvent?: string;
}) {
  const [open, setOpen] = useState(!waitForEvent);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("onboarding-later") === "1") setOpen(false);
  }, []);
  useEffect(() => {
    if (!waitForEvent) return;
    const go = () => {
      if (sessionStorage.getItem("onboarding-later") !== "1") setOpen(true);
    };
    window.addEventListener(waitForEvent, go);
    return () => window.removeEventListener(waitForEvent, go);
  }, [waitForEvent]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!open || !mounted) return null;
  const close = () => setOpen(false);
  // Rendu dans <body> : depuis l'en-tête (sticky), la fenêtre passait sous le menu du bas sur téléphone
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Rejoindre ou créer une ligue" className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:items-center">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-neutral-200 bg-surface p-6 shadow-2xl">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Bienvenue !</h2>
          <p className="mt-1 text-sm text-neutral-600">Les pronostics se jouent entre amis, dans une ligue. Rejoins celle de tes amis ou crée la tienne.</p>
        </div>
        <section className="space-y-2 rounded-xl border border-neutral-200 p-4">
          <h3 className="font-semibold">Rejoindre une ligue</h3>
          <p className="text-xs text-neutral-500">Saisis le code reçu (ou colle le lien d’invitation).</p>
          <JoinLeagueForm onDone={close} />
        </section>
        {canCreate && (
          <section className="space-y-2 rounded-xl border border-neutral-200 p-4">
            <button type="button" onClick={() => setCreating((c) => !c)} aria-expanded={creating} className="flex w-full items-center justify-between font-semibold">
              Créer une ligue
              <span aria-hidden className={`transition-transform ${creating ? "rotate-180" : ""}`}>▾</span>
            </button>
            {creating && <CreateLeagueForm onDone={close} logos={logos} />}
          </section>
        )}
        <div className="text-right">
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem("onboarding-later", "1");
              close();
            }}
            className="text-sm text-neutral-500 underline underline-offset-2"
          >
            Plus tard
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Suppression de la ligue : avertissement avec le nombre de participants, puis « SUPPRIMER » à saisir. */
export function DeleteLeagueForm({ leagueId, name, members }: { leagueId: string; name: string; members: number }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<LeagueState, FormData>(deleteLeagueAction, {});
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (state.success) router.push("/ligues");
  }, [state, router]);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-secondary text-red-700">
        Supprimer la ligue
      </button>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-lg border border-red-300 bg-red-100 p-4 text-sm text-red-800">
      <input type="hidden" name="leagueId" value={leagueId} />
      <p>
        ⚠️ La ligue « <strong>{name}</strong> » contient <strong>{members} participant{members > 1 ? "s" : ""}</strong>. Si tu la supprimes, ils
        ne la verront plus sur leur profil et son classement disparaîtra. Leurs points restent attachés à leur compte.
      </p>
      <label className="block">
        <span className="mb-1 block font-medium">Pour confirmer, écris SUPPRIMER</span>
        <input name="confirm" autoComplete="off" className="input" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={pending} className="rounded bg-[#E53935] px-3 py-1.5 font-semibold text-white disabled:opacity-50">
          {pending ? "Suppression…" : "Supprimer définitivement"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-secondary px-3 py-1.5">
          Annuler
        </button>
        {state.error && <span role="alert">{state.error}</span>}
      </div>
    </form>
  );
}

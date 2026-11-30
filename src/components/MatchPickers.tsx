"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { matchPickersAction, type PickerState, type PickersLeague } from "@/app/actions/pickers";
import { Avatar } from "./Avatar";
import { LeagueAvatar } from "./LeagueAvatar";

/** Icône d'état (comme sur les cartes des prochains matchs) : vert coché · orange crayon (buteur manquant) · rouge « ! ». */
export function PickerStateIcon({ state }: { state: PickerState }) {
  const conf = {
    complete: { bg: "bg-[#097D42]", label: "Pronostic complet", path: <path d="M6 12.5l4 4 8-9" /> },
    score: { bg: "bg-[#F59E0B]", label: "Buteur manquant", path: <path d="M14.5 5.5l4 4L9 19H5v-4z M12.5 7.5l4 4" /> },
    none: { bg: "bg-rouge", label: "Pas de pronostic", path: <path d="M12 6v7 M12 17.5v.5" /> },
  }[state];
  return (
    <span title={conf.label} aria-label={conf.label} role="img" className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${conf.bg} text-white shadow-md`}>
      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {conf.path}
      </svg>
    </span>
  );
}

/** Texte flou : on devine qu'un prono existe, sans pouvoir le lire. */
function Hidden({ state }: { state: PickerState }) {
  if (state === "none") return <span className="whitespace-nowrap text-[11px] italic text-neutral-500">Pas de prono</span>;
  return (
    <span aria-label={state === "complete" ? "Score et buteur pronostiqués (masqués)" : "Score pronostiqué (masqué), buteur manquant"} className="flex items-center gap-1.5 whitespace-nowrap text-xs">
      <span aria-hidden className="select-none font-display font-bold blur-[5px]">2 - 1</span>
      {state === "complete" ? (
        <span aria-hidden className="select-none blur-[5px]">B. Buteur</span>
      ) : (
        <span className="text-[11px] italic text-neutral-500">sans buteur</span>
      )}
    </span>
  );
}

/**
 * Qui a pronostiqué ce match ? Ligues privées en onglets, joueurs complets d'abord.
 * Ordinateur : fenêtre au centre ; téléphone : page plein écran qui glisse depuis la droite.
 * Cliquer en dehors (ou sur ✕) ferme.
 */
export function MatchPickersDialog({
  matchId,
  title,
  onClose,
  onClosing,
}: {
  matchId: string;
  title: string;
  onClose: () => void;
  /** Appelé dès le début de la fermeture (la tuile du match peut revenir sans attendre) */
  onClosing?: () => void;
}) {
  const [leagues, setLeagues] = useState<PickersLeague[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let alive = true;
    matchPickersAction(matchId)
      .then((l) => {
        if (!alive) return;
        setLeagues(l);
        setSel(l[0]?.id ?? null);
      })
      .catch(() => alive && setLeagues([]));
    const raf = requestAnimationFrame(() => setShown(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    // Retour arrière du navigateur (bouton, geste depuis le bord de l'écran) : ferme la fenêtre et revient
    // au calendrier au lieu de quitter la page. On ajoute pour cela une étape dans l'historique.
    window.history.pushState({ ...(window.history.state ?? {}), srfcPickers: true }, "");
    const onPop = () => finish();
    window.addEventListener("popstate", onPop);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
    };
  }, [matchId]); // eslint-disable-line react-hooks/exhaustive-deps
  const closing = useRef(false);
  /** Animation de sortie puis fermeture (une seule fois) */
  const finish = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    onClosing?.();
    setTimeout(onClose, 300);
  };
  /** Fermeture demandée (✕, clic dehors, Échap, glissement) : on retire aussi l'étape ajoutée à l'historique */
  const close = () => {
    if (window.history.state?.srfcPickers) window.history.back(); // déclenche « popstate » → finish()
    else finish();
  };
  // Téléphone : glisser de gauche à droite ramène au calendrier (la page suit le doigt)
  const touch = useRef<{ x: number; y: number; horizontal: boolean | null } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [swipedOut, setSwipedOut] = useState(false);
  const onTouchStart = (e: TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, horizontal: null };
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = touch.current;
    if (!t) return;
    const dx = e.touches[0].clientX - t.x;
    const dy = e.touches[0].clientY - t.y;
    if (t.horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) t.horizontal = Math.abs(dx) > Math.abs(dy);
    if (t.horizontal) setDragX(Math.max(0, dx));
  };
  const onTouchEnd = () => {
    const swiped = touch.current?.horizontal && dragX > 70;
    touch.current = null;
    if (swiped) {
      setSwipedOut(true); // la page continue vers la droite depuis la position du doigt
      close();
    } else setDragX(0);
  };
  const league = leagues?.find((l) => l.id === sel) ?? leagues?.[0];
  const done = league?.players.filter((p) => p.state !== "none").length ?? 0;

  return createPortal(
    <div
      className={`fixed inset-0 z-[95] bg-black/50 transition-opacity duration-300 sm:grid sm:place-items-center sm:p-4 ${shown ? "opacity-100" : "opacity-0"}`}
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Qui a pronostiqué ${title}`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        style={
          swipedOut
            ? { transform: "translateX(100%)", transition: "transform 250ms ease-out" }
            : dragX
              ? { transform: `translateX(${dragX}px)`, transition: "none" }
              : undefined
        }
        className={`pickers-dialog flex h-full w-full flex-col bg-[var(--color-surface)] shadow-2xl transition-transform duration-300 ease-out sm:h-auto sm:max-h-[85vh] sm:max-w-lg sm:rounded-xl ${
          shown ? "translate-x-0 sm:scale-100" : "translate-x-full sm:translate-x-0 sm:scale-95"
        }`}
      >
        <div className="flex items-start gap-3 border-b border-neutral-200 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:pt-3">
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-bold uppercase tracking-wide text-rouge">Qui a pronostiqué ?</p>
            <p className="truncate text-sm text-neutral-600">{title}</p>
          </div>
          <button type="button" onClick={close} aria-label="Fermer" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl hover:bg-neutral-100">
            ✕
          </button>
        </div>
        {leagues === null ? (
          <p className="p-6 text-center text-sm text-neutral-500">Chargement…</p>
        ) : leagues.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-600">Aucune de tes ligues privées ne joue ce match.</p>
        ) : (
          <>
            {/* En-tête : les ligues jouées */}
            <div className="flex gap-2 overflow-x-auto border-b border-neutral-200 px-4 py-2">
              {leagues.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSel(l.id)}
                  aria-pressed={l.id === league?.id}
                  className={`flex shrink-0 items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3 text-sm font-semibold ${
                    l.id === league?.id ? "border-rouge" : "border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  <LeagueAvatar leagueId={l.id} name={l.name} at={l.imageAt} size={26} radius={999} />
                  <span className="max-w-[10rem] truncate">{l.name}</span>
                </button>
              ))}
            </div>
            {league && (
              <>
                <p className="px-4 pt-2 text-xs text-neutral-500">
                  {done}/{league.players.length} joueur{league.players.length > 1 ? "s" : ""} ont pronostiqué
                </p>
                <ul className="flex-1 divide-y divide-neutral-200 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
                  {league.players.map((p) => (
                    <li key={p.id} className="flex items-center gap-2.5 py-1.5 text-sm">
                      {/* Une seule ligne : photo · pseudo · prono flouté · état */}
                      <Avatar userId={p.id} pseudo={p.pseudo} at={p.avatarAt} size={26} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{p.pseudo}</span>
                      <Hidden state={p.state} />
                      <PickerStateIcon state={p.state} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Bouton (ordinateur) qui ouvre la fenêtre « Qui a pronostiqué ? ». */
export function MatchPickersButton({ matchId, title, className = "" }: { matchId: string; title: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        title="Qui a pronostiqué ce match dans mes ligues ?"
        aria-label="Qui a pronostiqué ce match ?"
        className={`grid h-9 w-9 place-items-center rounded-full border border-neutral-300 bg-[var(--color-surface)] text-neutral-600 shadow-sm transition-colors hover:border-rouge hover:text-rouge ${className}`}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M16 14.2c2.6.2 4.4 1.8 5 4.8" />
        </svg>
      </button>
      {open && <MatchPickersDialog matchId={matchId} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

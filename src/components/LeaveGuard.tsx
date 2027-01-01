"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Demande « Quitter sans enregistrer ? » : un bouton qui quitte la page (ex. la flèche Retour) envoie cet événement
 * annulable avant de naviguer ; une page qui a des données non enregistrées l'annule et demande confirmation.
 */
export const LEAVE_EVENT = "app-leave-request";
export function requestLeave(go: () => void) {
  const ev = new CustomEvent<{ go: () => void }>(LEAVE_EVENT, { cancelable: true, detail: { go } });
  if (window.dispatchEvent(ev)) go();
}

/**
 * Tant que `active` est vrai (formulaire commencé) : une fenêtre demande confirmation avant de quitter la page,
 * que ce soit par un lien (menus, en-tête), la flèche Retour, le bouton Précédent du navigateur ou du téléphone,
 * ou en fermant / rechargeant l'onglet (fenêtre du navigateur dans ce dernier cas).
 */
export function LeaveGuard({ active, title, text }: { active: boolean; title: string; text: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<(() => void) | null>(null);
  const armed = useRef(false); // entrée d'historique en plus, pour intercepter « Précédent »
  const leaving = useRef(false);

  // Retire l'entrée d'historique ajoutée, puis exécute `then`
  const disarm = (then: () => void) => {
    if (!armed.current) return then();
    armed.current = false;
    leaving.current = true;
    const done = () => {
      window.removeEventListener("popstate", done);
      leaving.current = false;
      then();
    };
    window.addEventListener("popstate", done);
    window.history.back();
  };

  useEffect(() => {
    if (!active) return;
    // « Précédent » : une entrée identique à la page est ajoutée ; revenir dessus ouvre la fenêtre
    if (!armed.current) {
      window.history.pushState(window.history.state, "", window.location.href);
      armed.current = true;
    }
    const onPop = () => {
      if (leaving.current) return;
      armed.current = false;
      setPending(() => () => {
        leaving.current = true;
        window.history.back();
      });
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.closest("[data-leave-guard]")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      e.preventDefault();
      e.stopPropagation();
      setPending(() => () => disarm(() => router.push(url.pathname + url.search + url.hash)));
    };
    const onRequest = (e: Event) => {
      e.preventDefault();
      const go = (e as CustomEvent<{ go: () => void }>).detail.go;
      setPending(() => () => disarm(go));
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    window.addEventListener(LEAVE_EVENT, onRequest);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(LEAVE_EVENT, onRequest);
    };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  const stay = () => {
    setPending(null);
    // « Précédent » déjà consommé : on remet l'entrée de garde
    if (active && !armed.current) {
      window.history.pushState(window.history.state, "", window.location.href);
      armed.current = true;
    }
  };

  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && stay();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pending) return null;
  return createPortal(
    <div data-leave-guard role="alertdialog" aria-modal="true" aria-labelledby="leave-title" aria-describedby="leave-text" className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-6 shadow-2xl">
        <span aria-hidden className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-rouge/10 text-rouge">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 9v4M12 17h.01" />
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          </svg>
        </span>
        <h2 id="leave-title" className="font-display text-2xl font-bold uppercase leading-tight tracking-wide">
          {title}
        </h2>
        <p id="leave-text" className="mt-2 text-sm text-neutral-600">
          {text}
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => {
              const go = pending;
              setPending(null);
              go();
            }}
            className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
          >
            Quitter quand même
          </button>
          <button type="button" autoFocus onClick={stay} className="rounded-xl bg-rouge px-4 py-2.5 text-sm font-bold text-white hover:bg-rouge-fonce">
            Continuer la création
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

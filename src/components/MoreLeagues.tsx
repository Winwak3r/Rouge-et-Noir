"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const PLUS = (
  <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/**
 * Bouton vert de Mes Ligues. Ordinateur : « Créer / Rejoindre » (page à deux boutons).
 * Téléphone : « + de ligues », qui ouvre une feuille avec le choix entre créer et rejoindre une ligue.
 * `icon` : version ronde (barre compacte au défilement).
 */
export function MoreLeagues({ icon = false, tabIndex }: { icon?: boolean; tabIndex?: number }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false); // pour l'animation d'entrée
  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => setShown(true));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const close = () => {
    setShown(false);
    setTimeout(() => setOpen(false), 220);
  };

  const pill =
    "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-green-600 bg-green-600 py-0.5 pl-0.5 pr-3 text-[13px] font-bold text-white transition-colors hover:border-green-700 hover:bg-green-700";
  const round = "ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-600 text-white shadow-sm transition-colors hover:bg-green-700";
  const circle = (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/60 bg-white text-green-600">{PLUS}</span>
  );

  return (
    <>
      {/* Ordinateur : lien direct vers la page Créer / Rejoindre */}
      <Link href="/ligues/nouvelle" tabIndex={tabIndex} aria-label={icon ? "Créer ou rejoindre une ligue" : undefined} className={`${icon ? round : pill} max-sm:hidden`}>
        {icon ? PLUS : circle}
        {!icon && "Créer / Rejoindre"}
      </Link>
      {/* Téléphone : « + de ligues », avec le choix dans une feuille */}
      <button type="button" tabIndex={tabIndex} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="Plus de ligues : créer ou rejoindre" className={`${icon ? round : pill} sm:hidden`}>
        {icon ? PLUS : circle}
        {!icon && "de ligues"}
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[90] sm:hidden" role="dialog" aria-modal="true" aria-label="Plus de ligues">
            <button
              type="button"
              aria-label="Fermer"
              onClick={close}
              className={`absolute inset-0 bg-black/55 backdrop-blur-sm transition-opacity duration-200 ${shown ? "opacity-100" : "opacity-0"}`}
            />
            <div
              className={`absolute inset-x-0 bottom-0 rounded-t-[1.75rem] bg-surface px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3 shadow-2xl transition-transform duration-300 ease-out ${
                shown ? "translate-y-0" : "translate-y-full"
              }`}
            >
              <span aria-hidden className="mx-auto mb-4 block h-1.5 w-12 rounded-full bg-neutral-300" />
              <p className="text-center font-display text-3xl font-bold uppercase tracking-wide">
                <span className="text-green-600">+</span> de ligues
              </p>
              <p className="mb-5 text-center text-sm text-neutral-600">Lance ta propre ligue ou rejoins celle de tes potes.</p>
              <div className="grid grid-cols-2 gap-3">
                <Choice
                  href="/ligues/nouvelle?mode=creer"
                  color="bg-green-600"
                  delay="delay-75"
                  shown={shown}
                  title="Créer"
                  text="Ta ligue, tes compétitions, tes récompenses"
                  icon={
                    <>
                      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
                      <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
                    </>
                  }
                />
                <Choice
                  href="/ligues/nouvelle?mode=rejoindre"
                  color="bg-rouge"
                  delay="delay-150"
                  shown={shown}
                  title="Rejoindre"
                  text="Avec un code ou un QR code d’invitation"
                  icon={
                    <>
                      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" />
                      <rect x="8" y="8" width="3" height="3" />
                      <rect x="13" y="8" width="3" height="3" />
                      <rect x="8" y="13" width="3" height="3" />
                      <path d="M13 13h3v3" />
                    </>
                  }
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function Choice(props: { href: string; color: string; delay: string; shown: boolean; title: string; text: string; icon: ReactNode }) {
  return (
    <Link
      href={props.href}
      className={`group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-3xl p-4 text-white shadow-lg transition-all duration-500 ease-out active:scale-95 ${props.color} ${props.delay} ${
        props.shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      {/* Grand pictogramme en filigrane */}
      <svg aria-hidden viewBox="0 0 24 24" className="absolute -bottom-6 -right-6 h-32 w-32 rotate-12 text-white/15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {props.icon}
      </svg>
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20 backdrop-blur">
        <svg aria-hidden viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {props.icon}
        </svg>
      </span>
      <span className="relative">
        <span className="block font-display text-2xl font-bold uppercase leading-none tracking-wide">{props.title}</span>
        <span className="mt-1 block text-xs leading-snug text-white/85">{props.text}</span>
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold">
          C’est parti
          <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </span>
    </Link>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Menu « ⋯ » d'une ligue (Mes Ligues) : « Infos et récompenses » (fenêtre) et « Quitter la ligue ».
 * Le menu est placé dans <body>, sous le bouton, et reste toujours entièrement à l'écran (téléphone compris).
 */
export function LeagueMenu({ name, about, quitHref }: { name: string; about: ReactNode; quitHref: string }) {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const W = 240;

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const vw = document.documentElement.clientWidth;
      // aligné à droite du bouton, mais jamais hors de l'écran
      setPos({ top: r.bottom + 6, left: Math.min(Math.max(8, r.right - W), vw - W - 8) });
    };
    place();
    const away = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !menu.current?.contains(t)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const close = () => setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);
  useEffect(() => {
    if (!info) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setInfo(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [info]);

  const item = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-neutral-100";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Plus d’options pour ${name}`}
        title="Plus d’options"
        className="grid h-8 w-8 place-items-center rounded-lg border border-neutral-300 bg-surface text-neutral-700 transition-colors hover:border-neutral-500 hover:text-noir"
      >
        <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open &&
        pos &&
        createPortal(
        <div ref={menu} role="menu" style={{ top: pos.top, left: pos.left, width: W }} className="fixed z-[60] rounded-xl border border-neutral-200 bg-surface p-1 shadow-xl">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setInfo(true);
            }}
            className={item}
          >
            <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </svg>
            Infos et récompenses
          </button>
          <div className="my-1 border-t border-neutral-200" />
          <Link href={quitHref} role="menuitem" className={`${item} text-red-700`}>
            <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
            </svg>
            Quitter la ligue
          </Link>
        </div>,
          document.body,
        )}
      {info &&
        createPortal(
          <div className="fixed inset-0 z-[90] grid place-items-center bg-black/45 p-4 backdrop-blur-sm" onClick={() => setInfo(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Infos de ${name}`}
              onClick={(e) => e.stopPropagation()}
              className="page-enter relative max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-[var(--color-surface)] p-5 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setInfo(false)}
                aria-label="Fermer"
                className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-noir"
              >
                <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
              {about}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

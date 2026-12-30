"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { isPictureUrl, type Prize } from "@/lib/prizes";

// Lots du Général R&N sous le podium : une carte par place (couleur de la médaille), le commerce en avant
// (« Offert par … »), et une fiche du commerce au clic.

const MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };

function Picture({ p, className }: { p: Prize; className: string }) {
  return isPictureUrl(p.picture) ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.picture} alt="" className={`${className} object-contain`} />
  ) : (
    <span aria-hidden className={`${className} grid place-items-center text-3xl sm:text-4xl`}>
      {p.picture || "🎁"}
    </span>
  );
}

/** Carte du lot d'une place du podium */
export function PrizeCard({ p, onOpen, big = false }: { p: Prize; onOpen: (p: Prize) => void; big?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(p)}
      title={`Voir ${p.partner || "le lot"}`}
      className="group block w-full overflow-hidden rounded-xl border-2 bg-surface text-left transition-transform hover:-translate-y-0.5"
      style={{ borderColor: MEDAL[p.rank] }}
    >
      <span className={`block bg-neutral-50 ${big ? "h-20 sm:h-24 lg:h-32" : "h-14 sm:h-20 lg:h-28"}`}>
        <Picture p={p} className="h-full w-full p-1.5" />
      </span>
      <span className="block px-2 py-1.5 sm:px-2.5 sm:py-2 lg:px-3.5 lg:py-3">
        {p.partner && (
          <>
            <span className="block text-[10px] uppercase tracking-wide text-neutral-500">Offert par</span>
            <span className="block truncate text-xs font-bold text-noir sm:text-sm lg:whitespace-normal lg:line-clamp-2 lg:text-base">{p.partner}</span>
          </>
        )}
        {p.title && <span className="mt-0.5 block truncate text-[11px] text-neutral-600 sm:text-xs lg:whitespace-normal lg:line-clamp-2 lg:text-sm lg:text-neutral-700">{p.title}</span>}
        <span className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold text-rouge group-hover:underline sm:text-xs">
          Découvrir
          <svg aria-hidden viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </span>
      </span>
    </button>
  );
}

/** « Lots offerts par A · B · C » au-dessus du podium */
export function PrizeSponsors({ prizes, onOpen }: { prizes: Prize[]; onOpen: (p: Prize) => void }) {
  const named = prizes.filter((p) => p.partner);
  if (named.length === 0) return null;
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 rounded-lg border border-neutral-200 bg-surface px-3 py-1.5 text-xs text-neutral-600">
      <svg aria-hidden viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#C9A24A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
        <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
      </svg>
      <span>Lots de fin de saison offerts par</span>
      {named.map((p, i) => (
        <span key={p.rank} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>·</span>}
          <button type="button" onClick={() => onOpen(p)} className="font-bold text-noir underline-offset-2 hover:text-rouge hover:underline">
            {p.partner}
          </button>
        </span>
      ))}
    </p>
  );
}

/** Fiche du commerce : photo du lot, présentation, adresse, avantage joueurs, lien vers son site */
export function PartnerSheet({ p, onClose }: { p: Prize | null; onClose: () => void }) {
  useEffect(() => {
    if (!p) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [p, onClose]);
  if (!p || typeof document === "undefined") return null;
  const place = p.rank === 1 ? "1er" : `${p.rank}e`;
  return createPortal(
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={p.partner || p.title}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border-2 bg-surface text-noir shadow-2xl"
        style={{ borderColor: MEDAL[p.rank] }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-full bg-surface/90 text-neutral-700 shadow hover:text-noir"
        >
          <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div className="h-40 bg-neutral-50">
          <Picture p={p} className="h-full w-full p-3" />
        </div>
        <div className="space-y-2 p-4">
          <p className="text-xs font-bold uppercase tracking-wide" style={{ color: MEDAL[p.rank] }}>
            Lot du {place} du Général R&amp;N
          </p>
          {p.title && <p className="font-display text-xl font-bold uppercase leading-tight">{p.title}</p>}
          {p.partner && (
            <p className="text-sm">
              Offert par <strong>{p.partner}</strong>
            </p>
          )}
          {p.about && <p className="text-sm text-neutral-700">{p.about}</p>}
          {p.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-1.5 text-sm text-neutral-700 hover:text-rouge"
            >
              <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0">
                <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
              {p.address}
            </a>
          )}
          {p.perk && (
            <p className="rounded-lg border border-dashed border-rouge bg-red-50/60 px-3 py-2 text-sm">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-rouge">Avantage joueurs Rouge &amp; Noir</span>
              {p.perk}
            </p>
          )}
          {p.url && (
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-rouge px-4 py-2 text-sm font-bold text-white hover:bg-[#ff1f33]"
            >
              {p.cta || `Découvrir ${p.partner}`}
              <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Début de saison (personne n'a encore de points) : les lots seuls, « À gagner en fin de saison » */
export function PrizesOnly({ prizes, onOpen }: { prizes: Prize[]; onOpen: (p: Prize) => void }) {
  const by = (r: number) => prizes.find((p) => p.rank === r);
  const order = [by(2), by(1), by(3)];
  return (
    <div className="space-y-2">
      <p className="text-center font-display text-lg font-bold uppercase tracking-wide">À gagner en fin de saison</p>
      <div className="mx-auto grid max-w-xl grid-cols-3 items-end gap-2 sm:gap-4">
        {order.map((p, i) => (p ? <PrizeCard key={p.rank} p={p} onOpen={onOpen} big={p.rank === 1} /> : <span key={i} />))}
      </div>
    </div>
  );
}

/** État de la fiche ouverte */
export function usePartnerSheet() {
  const [open, setOpen] = useState<Prize | null>(null);
  return { open, show: setOpen, close: () => setOpen(null) };
}

/** Aperçu des lots avec leur fiche (Administration › Récompenses) */
export function PrizesPreview({ prizes }: { prizes: Prize[] }) {
  const sheet = usePartnerSheet();
  return (
    <div className="space-y-3">
      <PrizeSponsors prizes={prizes} onOpen={sheet.show} />
      <PrizesOnly prizes={prizes} onOpen={sheet.show} />
      <PartnerSheet p={sheet.open} onClose={sheet.close} />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Adresse de la photo d'une récompense (la date dans l'adresse permet une mise en cache longue). */
export const rewardImageSrc = (leagueId: string, slot: string, at: number) =>
  `/api/league/${encodeURIComponent(leagueId)}/reward-image/${slot}?v=${at}`;

function ImageIcon({ size = 16 }: { size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 16-5-5-9 9" />
    </svg>
  );
}

/** Fenêtre qui montre la photo d'une récompense (fermeture : croix, clic à côté ou Échap). */
export function RewardPhotoDialog({ src, title, onClose }: { src: string; title: string; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <figure className="relative max-h-full max-w-3xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={title} className="max-h-[80dvh] max-w-full rounded-xl object-contain shadow-2xl" />
        <figcaption className="mt-2 text-center text-sm font-semibold text-white">{title}</figcaption>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute -right-3 -top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-[#111111] shadow-lg"
        >
          <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </figure>
    </div>,
    document.body,
  );
}

/** Petite icône « image » à droite d'une récompense : ouvre la photo. */
export function RewardPhotoButton({ src, title }: { src: string; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Voir la photo : ${title}`}
        title="Voir la photo"
        className="inline-grid h-7 w-7 shrink-0 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-rouge"
      >
        <ImageIcon />
      </button>
      {open && <RewardPhotoDialog src={src} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Réduit une photo (JPEG ou PNG) à 1600 px au plus sur son grand côté, en JPEG. */
export async function toRewardJpeg(file: File, max = 1600): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Image illisible."));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k);
    const h = Math.round(img.naturalHeight * k);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) throw new Error("Image illisible.");
    g.fillStyle = "#ffffff"; // PNG transparent : fond blanc
    g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Image illisible."))), "image/jpeg", 0.86));
  } finally {
    URL.revokeObjectURL(url);
  }
}

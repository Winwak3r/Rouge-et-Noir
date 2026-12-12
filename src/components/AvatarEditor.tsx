"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./Avatar";

/** Recadre l'image au carré (centre) et la réduit à 256 px en JPEG : quelques dizaines de Ko, quelle que soit la photo. */
export async function toSquareJpeg(file: File, size = 256): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Image illisible."));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Conversion impossible sur cet appareil.");
    ctx.fillStyle = "#262626"; // fond pour les images transparentes
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Conversion impossible."))), "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Photo de profil de « Mon compte » (en-tête, à côté du pseudo).
 * Ordinateur : au survol, voile sombre avec un crayon et « Changer ».
 * Ordinateur et téléphone : un clic sur la photo propose « Choisir une nouvelle photo » ou « Supprimer la photo ».
 */
export function AvatarEditor(props: { userId: string; pseudo: string; at: number | null; size?: number }) {
  const size = props.size ?? 56;
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<number | null>(props.at);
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

  async function onPick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choisis une image (photo).");
      const blob = await toSquareJpeg(file);
      const fd = new FormData();
      fd.append("file", blob, "avatar.jpg");
      const res = await fetch("/api/profile/avatar", { method: "PUT", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Envoi impossible.");
      setCurrent(data.at);
      setMsg({ ok: true, text: "Photo enregistrée." });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setMenu(false);
    if (!window.confirm("Supprimer ta photo de profil ?")) return;
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/profile/avatar", { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      setCurrent(null);
      setMsg({ ok: true, text: "Photo supprimée." });
      router.refresh();
    } else setMsg({ ok: false, text: "Suppression impossible." });
  }

  const pick = () => {
    setMenu(false);
    input.current?.click();
  };

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        disabled={busy}
        onClick={() => setMenu((m) => !m)}
        aria-label="Changer ma photo de profil"
        aria-haspopup="menu"
        aria-expanded={menu}
        className="group relative block rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rouge"
        style={{ width: size, height: size }}
      >
        <Avatar userId={props.userId} pseudo={props.pseudo} at={current} size={size} />
        {/* Ordinateur : voile avec crayon au survol */}
        <span
          className={`absolute inset-0 flex flex-col items-center justify-center gap-0.5 rounded-full bg-black/60 text-[9px] font-bold uppercase leading-none text-white transition-opacity duration-200 ${
            busy ? "opacity-100" : "opacity-0 lg:group-hover:opacity-100 group-focus-visible:opacity-100"
          }`}
        >
          {busy ? (
            "Envoi…"
          ) : (
            <>
              <PencilIcon size={16} />
              Changer
            </>
          )}
        </span>
        {/* Téléphone : petit crayon posé sur la photo (pas de survol au doigt) */}
        <span className="absolute -bottom-0.5 -right-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-neutral-200 bg-surface text-neutral-600 shadow lg:hidden">
          <PencilIcon size={11} />
        </span>
      </button>

      {menu && (
        <div
          role="menu"
          aria-label="Photo de profil"
          className="pickers-dialog absolute left-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl bg-surface py-1 shadow-xl ring-1 ring-neutral-200"
        >
          <button type="button" role="menuitem" onClick={pick} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold hover:bg-neutral-100">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            {current ? "Choisir une nouvelle photo" : "Ajouter une photo"}
          </button>
          {current && (
            <button type="button" role="menuitem" onClick={remove} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-neutral-100">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              </svg>
              Supprimer la photo
            </button>
          )}
          <p className="border-t border-neutral-200 px-4 py-2 text-[11px] leading-snug text-neutral-500">Image recadrée au carré automatiquement.</p>
        </div>
      )}

      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
      {msg && (
        <p role="status" className={`absolute left-0 top-full z-40 mt-1 whitespace-nowrap text-xs font-semibold ${msg.ok ? "text-green-700" : "text-red-700"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

function PencilIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

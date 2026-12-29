"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Réduit l'image à 800 px au plus sur son grand côté ; un PNG reste en PNG (transparence gardée), le reste en JPEG. */
async function shrink(file: File, max = 800): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Image illisible."));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d");
    if (!g) throw new Error("Image illisible.");
    g.drawImage(img, 0, 0, c.width, c.height);
    const png = file.type === "image/png";
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Image illisible."))), png ? "image/png" : "image/jpeg", 0.88));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Dépôt de l'image d'un lot (Administration › Récompenses) : envoyée tout de suite, elle remplace l'illustration
 * du lot (le champ « Illustration » du formulaire est mis à jour en même temps).
 */
export function GeneralRewardImageUpload({
  slot,
  current,
  inputId,
  endpoint,
}: {
  slot?: string;
  current: string;
  inputId?: string;
  /** Adresse d'envoi (par défaut : l'image du lot `slot`) */
  endpoint?: string;
}) {
  const url = endpoint ?? `/api/general-reward-image/${slot}`;
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [src, setSrc] = useState(current.startsWith("/api/") ? current : null);

  const setField = (v: string) => {
    const el = inputId ? (document.getElementById(inputId) as HTMLInputElement | null) : null;
    if (el) el.value = v;
  };

  const send = async (f: File) => {
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setError("Format non accepté : JPEG, PNG ou WebP.");
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", await shrink(f), f.type === "image/png" ? "lot.png" : "lot.jpg");
      const res = await fetch(url, { method: "PUT", body });
      const data = (await res.json().catch(() => ({}))) as { src?: string; error?: string };
      if (!res.ok || !data.src) throw new Error(data.error ?? "Envoi impossible.");
      setSrc(data.src);
      setField(data.src);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible.");
    } finally {
      setBusy(false);
      if (file.current) file.current.value = "";
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch(url, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { picture?: string; error?: string };
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Suppression impossible.");
    setSrc(null);
    setField(data.picture ?? "");
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-14 w-14 rounded-md border border-neutral-200 bg-neutral-100 object-contain" />
      )}
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && send(e.target.files[0])} />
      <button type="button" disabled={busy} onClick={() => file.current?.click()} className="btn-secondary px-3 py-1.5">
        {busy ? "Envoi…" : src ? "Changer l’image" : "Déposer une image"}
      </button>
      {src && (
        <button type="button" disabled={busy} onClick={remove} className="text-sm font-semibold text-red-700 hover:underline">
          Retirer l’image
        </button>
      )}
      <span className="text-xs text-neutral-500">JPEG, PNG ou WebP. Un PNG détouré garde sa transparence.</span>
      {error && <p className="w-full text-xs text-red-700">{error}</p>}
    </div>
  );
}

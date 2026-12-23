"use client";

import { useState } from "react";
import { drawLeaguePoster, jpegToPdf, POSTER_H, POSTER_W } from "@/lib/league-poster";

/**
 * Gérer : « Télécharger l'affiche (PDF) ». L'affiche A4 paysage est dessinée dans le navigateur (pelouse,
 * couleur dominante de l'image de la ligue, QR code, récompenses) puis enregistrée en PDF.
 */
export function LeaguePosterButton(props: {
  name: string;
  description: string | null;
  imageSrc: string | null;
  qrSrc: string;
  inviteCode: string;
  rewards: { ranks: string[]; last: string } | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      // Polices du site (Barlow Condensed pour les titres, Inter pour les textes)
      const css = getComputedStyle(document.documentElement);
      const barlow = css.getPropertyValue("--font-barlow").trim() || "sans-serif";
      const inter = css.getPropertyValue("--font-inter").trim() || "sans-serif";
      await Promise.all([
        document.fonts.load(`700 100px ${barlow}`),
        document.fonts.load(`600 50px ${inter}`),
        document.fonts.load(`500 50px ${inter}`),
        document.fonts.load(`italic 500 50px ${inter}`),
      ]).catch(() => undefined);

      const canvas = document.createElement("canvas");
      await drawLeaguePoster(canvas, {
        ...props,
        site: window.location.host,
        logoSrc: "/brand/logo-sombre.png",
        displayFont: `${barlow}, sans-serif`,
        textFont: `${inter}, sans-serif`,
      });
      const jpeg = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Affiche impossible à créer."))), "image/jpeg", 0.9));
      const pdf = jpegToPdf(new Uint8Array(await jpeg.arrayBuffer()), POSTER_W, POSTER_H);
      const slug =
        props.name
          .normalize("NFD")
          .replace(/\p{M}/gu, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "ligue";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(pdf);
      a.download = `affiche-${slug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch (e) {
      setError((e as Error).message || "Affiche impossible à créer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={download} disabled={busy} className="btn-primary gap-2">
        <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        {busy ? "Création de l’affiche…" : "Télécharger l’affiche (PDF)"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

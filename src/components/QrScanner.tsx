"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Lecteur de QR code (téléphones et tablettes) : l'appareil photo arrière filme, chaque image est analysée
 * (bibliothèque jsQR, chargée seulement à l'ouverture). Un QR code d'invitation Rouge & Noir (lien
 * « …/rejoindre/CODE ») ouvre l'invitation ; un code seul (8 caractères) est renvoyé à `onCode`.
 */
export function QrScanner({ onClose, onCode }: { onClose: () => void; onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stop = false;
    let timer = 0;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    const handle = (text: string) => {
      const raw = text.trim();
      try {
        const url = new URL(raw);
        const m = /\/rejoindre\/([A-Za-z0-9-]{4,40})\/?$/.exec(url.pathname);
        if (m && (url.origin === window.location.origin || /rougeetnoir-pronostics\.fr$/.test(url.hostname))) {
          setFound(true);
          window.location.href = `/rejoindre/${encodeURIComponent(m[1])}`;
          return true;
        }
      } catch {
        // pas une adresse : peut-être un code seul
      }
      const code = raw.replace(/[\s-]/g, "").toUpperCase();
      if (/^[A-Z0-9]{6,12}$/.test(code)) {
        setFound(true);
        onCode(code);
        return true;
      }
      setError("Ce QR code n’est pas une invitation Rouge & Noir.");
      return false;
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Ton navigateur ne donne pas accès à l’appareil photo. Saisis le code de la ligue.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      } catch (e) {
        const name = (e as DOMException).name;
        setError(
          name === "NotAllowedError"
            ? "Autorise l’accès à l’appareil photo pour scanner le QR code (réglages du navigateur), ou saisis le code."
            : "Appareil photo indisponible. Saisis le code de la ligue.",
        );
        return;
      }
      if (stop) return stream.getTracks().forEach((t) => t.stop());
      const v = video.current!;
      v.srcObject = stream;
      await v.play().catch(() => undefined);
      const jsQR = (await import("jsqr")).default;
      const tick = () => {
        if (stop) return;
        if (v.readyState >= 2 && ctx && v.videoWidth) {
          // image réduite (analyse plus rapide)
          const scale = Math.min(1, 640 / v.videoWidth);
          canvas.width = Math.round(v.videoWidth * scale);
          canvas.height = Math.round(v.videoHeight * scale);
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const res = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
          if (res?.data && handle(res.data)) {
            stop = true;
            navigator.vibrate?.(60);
            return;
          }
        }
        timer = window.setTimeout(tick, 160);
      };
      tick();
    })();

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      stop = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      window.removeEventListener("keydown", onKey);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Scanner le QR code d’une ligue" className="fixed inset-0 z-[96] flex flex-col bg-black text-white">
      <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
      {/* Cadre de visée */}
      <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className={`relative aspect-square w-[68vw] max-w-[320px] rounded-3xl shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] transition-colors ${found ? "ring-4 ring-green-500" : ""}`}>
          {["left-0 top-0 border-l-4 border-t-4 rounded-tl-3xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-3xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-3xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-3xl"].map((c) => (
            <span key={c} className={`absolute h-12 w-12 border-white ${c}`} />
          ))}
          {!found && !error && <span className="qr-scan-line absolute inset-x-4 h-0.5 rounded-full bg-rouge shadow-[0_0_12px_#e1001a]" />}
        </div>
      </div>
      <div className="relative flex items-center justify-between px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <p className="font-display text-xl font-bold uppercase tracking-wide">Scanner une invitation</p>
        <button type="button" onClick={onClose} aria-label="Fermer le lecteur" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25">
          <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="relative mt-auto px-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] text-center">
        {error ? (
          <p role="alert" className="mx-auto max-w-sm rounded-xl bg-rouge px-4 py-3 text-sm font-semibold">
            {error}
          </p>
        ) : (
          <p className="mx-auto max-w-sm rounded-xl bg-black/50 px-4 py-3 text-sm backdrop-blur">
            {found ? "QR code reconnu, ouverture de l’invitation…" : "Vise le QR code de l’invitation ou de l’affiche de la ligue."}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}

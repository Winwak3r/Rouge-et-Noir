"use client";

import { useEffect, useRef, useState } from "react";

const SOURCES = {
  pc: { src: "/landing/clip-pc.mp4", poster: "/landing/clip-pc.jpg" },
  mobile: { src: "/landing/clip-mobile.mp4", poster: "/landing/clip-mobile.jpg" },
};

/**
 * Clip de présentation (page visiteur) : version paysage sur ordinateur, version portrait sur téléphone.
 * Une seule des deux vidéos est chargée. Lecture automatique sans le son, en boucle, seulement quand
 * elle est à l'écran ; un bouton active ou coupe le son.
 */
export function PromoVideo({ className = "" }: { className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [kind, setKind] = useState<"pc" | "mobile" | null>(null);
  const [muted, setMuted] = useState(true);

  // Choix de la version selon la largeur de l'écran
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setKind(mq.matches ? "pc" : "mobile");
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Lecture quand le clip est visible, pause sinon
  useEffect(() => {
    const v = video.current;
    if (!v || !kind) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => undefined);
        else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [kind]);

  const toggleSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted) v.play().catch(() => undefined);
  };

  const s = kind ? SOURCES[kind] : null;
  return (
    <div
      className={`relative mx-auto aspect-[9/16] w-full max-w-[22rem] overflow-hidden rounded-2xl bg-black shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/20 lg:aspect-video lg:max-w-none ${className}`}
    >
      {s && (
        <video
          key={s.src}
          ref={video}
          src={s.src}
          poster={s.poster}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          aria-label="Clip de présentation de Rouge & Noir"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <button
        type="button"
        onClick={toggleSound}
        aria-label={muted ? "Activer le son" : "Couper le son"}
        aria-pressed={!muted}
        className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-black/55 py-1.5 pl-3 pr-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {muted ? "Son" : "Couper"}
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#b00014]">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
            {muted ? (
              <path d="M16 9.5l5 5M21 9.5l-5 5" />
            ) : (
              <>
                <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
                <path d="M18 6.5a8 8 0 0 1 0 11" />
              </>
            )}
          </svg>
        </span>
      </button>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { videoWallpaperFiles, type VideoKey } from "@/lib/animated-wallpapers";

/** Le thème clair ou sombre affiché (attribut data-theme de <html>), suivi en direct */
function useDarkTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.getAttribute("data-theme") === "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

/** Vidéo en boucle, muette ; image fixe si le mouvement est réduit (réglage du téléphone) ou l'onglet masqué */
function LoopVideo({ src, poster, className }: { src: string; poster: string; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setStill(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    const onVis = () => {
      const v = ref.current;
      if (!v) return;
      if (document.hidden) v.pause();
      else void v.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", apply);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  if (still) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={poster} alt="" className={`${className} object-cover`} />;
  }
  return <video ref={ref} key={src} src={src} poster={poster} autoPlay muted loop playsInline preload="auto" disablePictureInPicture className={`${className} object-cover`} />;
}

/**
 * Thème animé en vidéo (ex. « Lumières du stade ») : plein écran, derrière le contenu, la vidéo claire ou sombre
 * selon le thème du site. Une seule vidéo est chargée à la fois.
 */
export function VideoWallpaper({ kind, className = "" }: { kind: VideoKey; className?: string }) {
  const dark = useDarkTheme();
  const f = videoWallpaperFiles(kind)[dark ? "dark" : "light"];
  return (
    <div aria-hidden className={`pointer-events-none fixed inset-0 ${className}`} style={{ zIndex: -1 }}>
      <LoopVideo src={f.src} poster={f.poster} className="vw-video h-full w-full" />
    </div>
  );
}

/** Aperçu (boutique, Mon compte) : les deux versions côte à côte, clair à gauche, sombre à droite */
export function VideoSwatch({ kind, className = "" }: { kind: VideoKey; className?: string }) {
  const f = videoWallpaperFiles(kind);
  return (
    <span aria-hidden className={`grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-200 ${className}`}>
      <LoopVideo src={f.light.mini} poster={f.light.poster} className="h-full w-full" />
      <LoopVideo src={f.dark.mini} poster={f.dark.poster} className="h-full w-full" />
    </span>
  );
}

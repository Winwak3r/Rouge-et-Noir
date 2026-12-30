"use client";

import { useState } from "react";

/**
 * Image d'aperçu d'un article : chargée via le relais du site (contourne les protections anti-« hotlink »),
 * puis en direct si le relais échoue ; si rien ne s'affiche, un visuel de remplacement (et non une image cassée).
 */
export function NewsImage({ src, className, fallback }: { src: string | null; className: string; fallback: React.ReactNode }) {
  const [step, setStep] = useState(0); // 0 : relais, 1 : direct, 2 : remplacement
  if (!src || step === 2) return <>{fallback}</>;
  const url = step === 0 ? `/api/news-image?u=${encodeURIComponent(src)}` : src;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" className={className} onError={() => setStep((s) => s + 1)} />
  );
}

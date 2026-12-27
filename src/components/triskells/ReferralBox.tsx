"use client";

import { useState } from "react";

/** Code et lien de parrainage, à copier ou partager. */
export function ReferralBox({ code, url, used, max, pending }: { code: string; url: string; used: number; max: number; pending: number }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const share = async () => {
    if (navigator.share) {
      await navigator
        .share({ title: "Rouge & Noir", text: `Viens pronostiquer les matchs du Stade Rennais avec moi ! Mon code de parrainage : ${code}`, url })
        .catch(() => undefined);
    } else await copy();
  };
  return (
    <div className="space-y-3 text-sm">
      <p>
        Ton code : <strong className="font-mono text-base tracking-widest">{code}</strong>
      </p>
      <div className="flex gap-2">
        <input readOnly value={url} className="input min-w-0 text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Lien de parrainage" />
        <button type="button" onClick={copy} className="btn-secondary shrink-0 px-3">
          {copied ? "Copié ✓" : "Copier"}
        </button>
        <button type="button" onClick={share} className="btn-primary shrink-0 px-3">
          Partager
        </button>
      </div>
      <p className="text-neutral-600">
        Filleuls cette saison : <strong>{used}/{max}</strong>
        {pending > 0 && ` · ${pending} en attente de leurs 3 premiers pronos`}
      </p>
    </div>
  );
}

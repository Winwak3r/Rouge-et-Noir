// Téléphones dessinés de la page visiteur : un match en direct avec les pronostics, et « Mes Ligues ».
// Tout est fictif (exemple) et dessiné en HTML : net à toutes les tailles, sans capture d'écran à maintenir.
import type { ReactNode } from "react";

/** Coque de téléphone (encoche, bords arrondis) autour d'un écran sombre. */
export function Phone({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure aria-label={label} className="relative mx-auto w-[270px] shrink-0 sm:w-[300px]">
      <div className="rounded-[2.6rem] border-[10px] border-[#1d1d1d] bg-[#0f0f0f] shadow-[0_30px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
        <div className="relative aspect-[9/19] overflow-hidden rounded-[1.9rem] bg-[#121212] text-white">
          <div aria-hidden className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
          <div className="flex h-full flex-col gap-2 px-3 pb-2.5 pt-9">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-sombre.png" alt="" className="mx-auto h-6 w-auto" />
            {children}
            {/* Menu du bas de l'application */}
            <div className="mt-auto grid grid-cols-5 items-end border-t border-white/10 pt-1.5 text-center text-[8px] text-white/60">
              {["Accueil", "Ligues", "Pronos", "Zone mixte", "Compte"].map((l, i) =>
                i === 2 ? (
                  <span key={l} className="mx-auto -mt-4 grid h-9 w-9 place-items-center rounded-full bg-rouge text-[8px] font-bold text-white shadow-lg">
                    {l}
                  </span>
                ) : (
                  <span key={l} className={i === 0 ? "font-bold text-white" : ""}>
                    {l}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

const card = "rounded-xl bg-white/5 p-2 ring-1 ring-white/10";
const caption = "text-[9px] font-bold uppercase tracking-wide text-white/50";

// Pastilles : vert éclatant exact · vert bon écart · vert clair bon résultat · rouge faux
const DOT = { exact: "#00C853", diff: "#66BB6A", outcome: "#B9E4BB", wrong: "#E53935" } as const;
const Dot = ({ tone }: { tone: keyof typeof DOT }) => (
  <span aria-hidden className="inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: DOT[tone] }} />
);

/** Écran 1 : SRFC 2 - 1 PSG en direct (buteur rennais : Lepaul), mon prono et les points en direct de la ligue. */
export function LivePhone() {
  // Score en cours 2 - 1, Lepaul a marqué (1 pt) : exact 4 · bon écart 2 · bon résultat 1
  const rows: Array<{ name: string; score: string; sTone: keyof typeof DOT; scorer: string; hit: boolean; total: number; what: string }> = [
    { name: "Kévin", score: "2 - 1", sTone: "exact", scorer: "E. Lepaul", hit: true, total: 5, what: "Bon score + bon buteur" },
    { name: "Jérémy", score: "2 - 1", sTone: "exact", scorer: "M. Al-Tamari", hit: false, total: 4, what: "Bon score" },
    { name: "Maëlle", score: "1 - 0", sTone: "diff", scorer: "V. Rongier", hit: false, total: 2, what: "Bon écart" },
    { name: "Yann", score: "2 - 0", sTone: "outcome", scorer: "S. Szymański", hit: false, total: 1, what: "Bon résultat" },
  ];
  return (
    <Phone label="Exemple : un match du Stade Rennais en direct et les points des joueurs de la ligue">
      <div className={card}>
        <p className={caption}>Les potes du Roazhon</p>
        <p className="text-sm font-extrabold">
          1er <span className="text-[10px] font-semibold text-white/50">sur 8</span> · <span className="text-green-400">42 pts</span>
        </p>
      </div>
      <div className="space-y-1 rounded-xl border-l-4 border-[#1d4ed8] bg-white/5 p-2 ring-1 ring-white/10">
        <div className="flex gap-1">
          <span className="rounded bg-green-700 px-1.5 py-0.5 text-[8px] font-semibold text-white">Complété</span>
          <span className="inline-flex items-center gap-1 rounded bg-rouge px-1.5 py-0.5 text-[8px] font-semibold text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            En direct · 78’
          </span>
        </div>
        <p className="text-[10px] font-semibold text-[#93b4ff]">Ligue 1 · 15e journée</p>
        <div className="flex items-center justify-between text-sm font-extrabold">
          <span>SRFC</span>
          <span className="font-display text-xl">2 - 1</span>
          <span>PSG</span>
        </div>
        <p className="text-[9px] text-white/60">⚽ E. Lepaul 23’, 61’</p>
        <p className="border-t border-white/10 pt-1 text-[10px] text-white/70">
          <span className="font-bold text-white">Mon prono :</span> <span className="font-display text-xs text-white">2 - 1</span> · E. Lepaul
        </p>
      </div>
      <div className={card}>
        <p className={`${caption} mb-1`}>Pronostics et points</p>
        {rows.map((r) => (
          <div key={r.name} className="border-t border-white/5 py-0.5">
            <p className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">{r.name}</span>
              <span className="rounded bg-[#0B6B39] px-1.5 font-display text-xs leading-tight text-white">
                {r.total} pt{r.total > 1 ? "s" : ""}
              </span>
            </p>
            <p className="flex items-center gap-1 text-[9px] text-white/60">
              <Dot tone={r.sTone} />
              <span className="font-display text-[10px] text-white/85">{r.score}</span>
              <span aria-hidden>·</span>
              <Dot tone={r.hit ? "exact" : "wrong"} />
              <span className="truncate">{r.scorer}</span>
              <span className="ml-auto shrink-0 italic">{r.what}</span>
            </p>
          </div>
        ))}
      </div>
    </Phone>
  );
}

const MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };

/** Écran 2 : « Mes Ligues » (tuiles des ligues, compétitions jouées, classement de la ligue). */
export function LeaguesPhone() {
  const leagues = [
    { name: "Les potes", admin: true, on: true, bg: "repeating-linear-gradient(135deg,#d50000 0 10px,#111 10px 20px)" },
    { name: "Le bureau", admin: false, on: false, bg: "linear-gradient(160deg,#374151,#111827)" },
  ];
  const board = [
    { name: "Jérémy", pts: 8, ex: 2, color: "#d50000" },
    { name: "Kévin", pts: 7, ex: 1, color: "#16a34a" },
    { name: "Maëlle", pts: 5, ex: 0, color: "#a855f7" },
    { name: "Yann", pts: 4, ex: 0, color: "#3b82f6" },
  ];
  return (
    <Phone label="Exemple : la page Mes Ligues avec le classement d'une ligue">
      <div className="flex items-center justify-between">
        <p className="font-display text-2xl font-bold uppercase leading-none text-rouge">Mes ligues</p>
        <span className="rounded-md bg-green-600 px-1.5 py-1 text-[9px] font-bold text-white">+ Créer / Rejoindre</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {leagues.map((l) => (
          <div key={l.name} className="text-center">
            <div
              className={`relative aspect-square overflow-hidden rounded-xl ${l.on ? "ring-2 ring-rouge" : "ring-1 ring-white/20"}`}
              style={{ background: l.bg }}
            >
              {l.admin && <span className="absolute right-0 top-0 rounded-bl-md bg-rouge px-1 text-[7px] font-bold text-white">ADMIN</span>}
            </div>
            <p className={`mt-1 truncate text-[9px] font-semibold ${l.on ? "text-rouge" : ""}`}>{l.name}</p>
          </div>
        ))}
        <div className="text-center">
          <div className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-white/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon-192.png" alt="" className="h-full w-full object-cover" />
          </div>
          <p className="mt-1 truncate text-[9px] font-semibold">Général R&amp;N</p>
        </div>
      </div>
      <div className="grid grid-cols-2 overflow-hidden rounded-md text-center text-[10px] font-bold">
        <span className="bg-rouge py-1.5">Classement</span>
        <span className="bg-white/10 py-1.5 text-white/70">Infos de ligue</span>
      </div>
      <div>
        <p className={`${caption} mb-1`}>Compétitions</p>
        <div className="flex gap-1.5">
          {["L1", "EL", "CDF"].map((c) => (
            <span key={c} className="rounded-md px-1.5 py-0.5 text-[9px] font-bold ring-1 ring-white/30">
              {c} <span className="text-rouge">✓</span>
            </span>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-xl ring-1 ring-white/10">
        <p className="grid grid-cols-[1.6rem_1fr_2.4rem_2.4rem] bg-white/5 px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-white/50">
          <span>Rang</span>
          <span>Pseudo</span>
          <span className="text-right">Points</span>
          <span className="text-right">Exacts</span>
        </p>
        {board.map((b, i) => (
          <p key={b.name} className="grid grid-cols-[1.6rem_1fr_2.4rem_2.4rem] items-center border-t border-white/5 px-2 py-1.5 text-[11px]">
            <span
              className="grid h-5 w-5 place-items-center rounded-full font-display text-[11px] font-bold"
              style={MEDAL[i + 1] ? { boxShadow: `inset 0 0 0 2px ${MEDAL[i + 1]}` } : undefined}
            >
              {i + 1}
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="grid h-5 w-5 place-items-center rounded-full text-[9px] font-bold" style={{ backgroundColor: b.color }}>
                {b.name[0]}
              </span>
              {b.name}
            </span>
            <span className="text-right font-display text-sm font-bold">{b.pts}</span>
            <span className="text-right">{b.ex}</span>
          </p>
        ))}
      </div>
    </Phone>
  );
}

import type { GeneralRewards } from "@/lib/general-rewards";
import { isPictureUrl } from "@/lib/general-rewards";

const MEDALS = [
  { label: "1er", from: "#f7dc7a", to: "#b8862b" },
  { label: "2e", from: "#f1f3f6", to: "#8c939c" },
  { label: "3e", from: "#e8a874", to: "#8a4d27" },
];

/** Médaille ronde avec son ruban (1er, 2e, 3e) */
function Medal({ i }: { i: number }) {
  const m = MEDALS[i];
  return (
    <span aria-hidden className="relative inline-block h-9 w-7 shrink-0">
      <span className="absolute bottom-0 left-0.5 h-3.5 w-2.5 origin-top -rotate-12 bg-rouge [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]" />
      <span className="absolute bottom-0 right-0.5 h-3.5 w-2.5 origin-top rotate-12 bg-rouge [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]" />
      <span
        className="absolute left-0 top-0 grid h-7 w-7 place-items-center rounded-full font-display text-xs font-bold text-[#1a1a1a] shadow-[inset_0_-2px_3px_rgba(0,0,0,0.25),0_2px_4px_rgba(0,0,0,0.4)] ring-2 ring-white/40"
        style={{ background: `radial-gradient(circle at 35% 30%, ${m.from}, ${m.to})` }}
      >
        {m.label}
      </span>
    </span>
  );
}

/** Coupe dorée en relief : coupe, anses, pied et socle noir avec plaque dorée */
function Trophy() {
  return (
    <svg aria-hidden viewBox="0 0 120 130" className="h-11 w-auto shrink-0 drop-shadow-[0_3px_5px_rgba(0,0,0,0.35)] sm:h-12">
      <defs>
        <linearGradient id="rw-gold" x1="0" x2="1">
          <stop offset="0" stopColor="#8a5a12" />
          <stop offset="0.18" stopColor="#d9a336" />
          <stop offset="0.38" stopColor="#fff1b8" />
          <stop offset="0.55" stopColor="#f2c14e" />
          <stop offset="0.8" stopColor="#b9821f" />
          <stop offset="1" stopColor="#6e460c" />
        </linearGradient>
        <linearGradient id="rw-gold-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4c4" />
          <stop offset="1" stopColor="#b07a1a" />
        </linearGradient>
        <linearGradient id="rw-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3a3a" />
          <stop offset="1" stopColor="#0e0e0e" />
        </linearGradient>
      </defs>
      {/* anses */}
      <path d="M30 22c-18 0-22 10-20 20 2 12 14 20 26 22" fill="none" stroke="url(#rw-gold-v)" strokeWidth="6" strokeLinecap="round" />
      <path d="M90 22c18 0 22 10 20 20-2 12-14 20-26 22" fill="none" stroke="url(#rw-gold-v)" strokeWidth="6" strokeLinecap="round" />
      {/* coupe */}
      <path d="M26 12h68v14c0 24-14 40-34 42C40 66 26 50 26 26z" fill="url(#rw-gold)" />
      <ellipse cx="60" cy="12" rx="34" ry="5" fill="#f7d774" />
      <ellipse cx="60" cy="12" rx="30" ry="3.2" fill="#9c6914" />
      {/* reflet */}
      <path d="M40 18c-1 16 3 30 12 40" fill="none" stroke="#fffbe6" strokeOpacity="0.75" strokeWidth="3.5" strokeLinecap="round" />
      {/* tige et nœud */}
      <path d="M54 66h12l-2 16h-8z" fill="url(#rw-gold)" />
      <ellipse cx="60" cy="84" rx="12" ry="4" fill="url(#rw-gold)" />
      <path d="M44 96c2-8 8-11 16-11s14 3 16 11z" fill="url(#rw-gold)" />
      {/* socle */}
      <rect x="36" y="96" width="48" height="10" rx="1.5" fill="url(#rw-base)" />
      <rect x="31" y="106" width="58" height="18" rx="2" fill="url(#rw-base)" />
      <rect x="47" y="110" width="26" height="9" rx="1" fill="url(#rw-gold)" />
    </svg>
  );
}

/**
 * Bandeau « Les récompenses de la saison » du Général R&N : les trois lots et les commerces participants.
 * Fond uni des cartes du site (noir en thème sombre, blanc en clair), contour rouge.
 */
export function GeneralRewardsBanner({ rewards }: { rewards: GeneralRewards }) {
  const places = rewards.places.map((p, i) => ({ ...p, i })).filter((p) => p.title);
  if (places.length === 0) return null;
  return (
    <section
      aria-label={rewards.heading}
      className="relative overflow-hidden rounded-2xl border-2 border-rouge bg-surface text-noir shadow-[0_0_18px_rgba(225,0,26,0.25)]"
    >
      <div className="relative flex flex-col gap-2.5 px-3 py-2.5 sm:px-4 lg:flex-row lg:items-stretch lg:gap-0">
        {/* Titre : la coupe à gauche, le titre à droite, puis la phrase sur deux lignes */}
        <div className="flex flex-col justify-center gap-1.5 lg:w-[22rem] lg:shrink-0 lg:pr-4">
          <div className="flex items-center gap-2.5">
            <Trophy />
            <p className="font-display text-lg font-bold uppercase leading-[1.05] tracking-wide sm:text-xl">
              {rewards.heading.split(" ").slice(0, 2).join(" ")}{" "}
              <span className="text-rouge">{rewards.heading.split(" ").slice(2).join(" ")}</span>
            </p>
          </div>
          {rewards.intro && <p className="line-clamp-2 text-xs leading-snug text-neutral-700 sm:text-[13px]">{rewards.intro}</p>}
        </div>
        {/* Les trois lots */}
        <ul className="grid grid-cols-3 gap-2 lg:flex-1 lg:gap-0">
          {places.map((p) => (
            <li key={p.i} className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-neutral-50 px-1.5 py-1.5 text-center lg:rounded-none lg:border-l lg:border-neutral-200 lg:bg-transparent lg:px-3">
              <div className="flex items-end justify-center gap-1.5">
                <Medal i={p.i} />
                {isPictureUrl(p.picture) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.picture} alt="" className="h-9 w-auto max-w-[4rem] object-contain sm:h-10" />
                ) : (
                  <span aria-hidden className="text-2xl leading-none sm:text-3xl">
                    {p.picture}
                  </span>
                )}
              </div>
              <p className="line-clamp-2 text-xs font-semibold leading-tight sm:text-[13px]">{p.title}</p>
              {p.url && p.cta && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1 rounded-full bg-rouge px-2.5 py-0.5 text-[11px] font-bold text-white shadow transition-colors hover:bg-[#ff1f33] sm:px-3.5 sm:py-1 sm:text-[13px]"
                >
                  <span className="truncate">{p.cta}</span>
                  <svg aria-hidden viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                    <path d="M7 17 17 7M8 7h9v9" />
                  </svg>
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

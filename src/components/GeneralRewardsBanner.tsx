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
    <span aria-hidden className="relative inline-block h-11 w-9 shrink-0">
      <span className="absolute bottom-0 left-1 h-4 w-3 origin-top -rotate-12 bg-rouge [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]" />
      <span className="absolute bottom-0 right-1 h-4 w-3 origin-top rotate-12 bg-rouge [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]" />
      <span
        className="absolute left-0 top-0 grid h-9 w-9 place-items-center rounded-full font-display text-sm font-bold text-neutral-900 shadow-[inset_0_-2px_3px_rgba(0,0,0,0.25),0_2px_4px_rgba(0,0,0,0.4)] ring-2 ring-white/40"
        style={{ background: `radial-gradient(circle at 35% 30%, ${m.from}, ${m.to})` }}
      >
        {m.label}
      </span>
    </span>
  );
}

/**
 * Bandeau « Les récompenses de la saison » du Général R&N : les trois lots et les commerces participants.
 * Toujours sur fond sombre et rouge (comme une affiche), en thème clair comme en sombre.
 */
export function GeneralRewardsBanner({ rewards }: { rewards: GeneralRewards }) {
  const places = rewards.places.map((p, i) => ({ ...p, i })).filter((p) => p.title);
  if (places.length === 0) return null;
  return (
    <section
      aria-label={rewards.heading}
      className="relative overflow-hidden rounded-2xl border-2 border-rouge bg-[#0d0d0f] text-white shadow-[0_0_24px_rgba(225,0,26,0.35)]"
    >
      {/* éclats rouges dans les coins */}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_0%_100%,rgba(225,0,26,0.45),transparent_55%),radial-gradient(ellipse_at_100%_0%,rgba(225,0,26,0.35),transparent_50%)]" />
      <div className="relative flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-stretch lg:gap-0">
        {/* Titre */}
        <div className="flex items-center gap-3 lg:w-64 lg:shrink-0 lg:flex-col lg:items-start lg:justify-center lg:pr-4">
          <span aria-hidden className="text-4xl drop-shadow-[0_2px_6px_rgba(255,190,60,0.5)] sm:text-5xl">
            🏆
          </span>
          <div className="min-w-0">
            <p className="font-display text-xl font-bold uppercase leading-none tracking-wide sm:text-2xl">
              {rewards.heading.split(" ").slice(0, 2).join(" ")}{" "}
              <span className="text-rouge">{rewards.heading.split(" ").slice(2).join(" ")}</span>
            </p>
            {rewards.intro && <p className="mt-1 text-xs text-neutral-300 sm:text-sm">{rewards.intro}</p>}
          </div>
        </div>
        {/* Les trois lots */}
        <ul className="grid grid-cols-3 gap-2 lg:flex-1 lg:gap-0">
          {places.map((p) => (
            <li key={p.i} className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl bg-white/5 px-1.5 py-2 text-center lg:rounded-none lg:border-l lg:border-white/15 lg:bg-transparent lg:px-3">
              <div className="flex items-end justify-center gap-1.5">
                <Medal i={p.i} />
                {isPictureUrl(p.picture) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.picture} alt="" className="h-11 w-auto max-w-[5rem] object-contain sm:h-14" />
                ) : (
                  <span aria-hidden className="text-3xl leading-none sm:text-4xl">
                    {p.picture}
                  </span>
                )}
              </div>
              <p className="line-clamp-3 flex-1 text-xs font-semibold leading-snug sm:text-sm">{p.title}</p>
              {p.url && p.cta && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1 rounded-full bg-rouge px-2.5 py-1 text-[11px] font-bold text-white shadow transition-colors hover:bg-[#ff1f33] sm:px-4 sm:py-1.5 sm:text-sm"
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

import Link from "next/link";
import { LeaguesPhone, LivePhone } from "./SitePreview";
import { distinctNews, fetchNews, type NewsItem } from "@/lib/news";
import { fetchStandings, type StandingRow } from "@/lib/providers/espn-standings";

const RENNES_ID = Number(process.env.ESPN_TEAM_ID ?? 169);
const SEASON = Number(process.env.SEASON_START_YEAR ?? 2026);

const display = "font-display font-bold uppercase leading-[0.95] tracking-wide";
// Textes : police Berthold Block (voir globals.css, .font-block), comme sur la maquette
const text = "font-block leading-snug tracking-wide text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]";

function Buttons() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
      <Link
        href="/inscription"
        className="inline-flex items-center justify-center rounded-xl bg-rouge px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-black/30 transition-transform hover:scale-[1.03] hover:bg-rouge-fonce focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Je m’inscris
      </Link>
      <Link
        href="/connexion"
        className="inline-flex items-center justify-center rounded-xl bg-[#111111] px-7 py-3.5 text-base font-bold text-white ring-1 ring-white/25 transition-transform hover:scale-[1.03] hover:ring-white/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        Je me connecte
      </Link>
    </div>
  );
}

/** Classement réel de Ligue 1 autour du Stade Rennais : deux places avant, deux places après. */
async function loadStandings(): Promise<StandingRow[] | null> {
  try {
    const rows = await fetchStandings("fra.1", SEASON);
    const i = rows.findIndex((r) => r.teamId === RENNES_ID);
    if (i < 0) return null;
    const start = Math.max(0, Math.min(i - 2, rows.length - 5));
    const window = rows.slice(start, start + 5);
    return window;
  } catch {
    return null;
  }
}

// Tableaux de « L'actu SRFC » : sans fond, séparés par des filets blancs épais ; textes en gras italique
const rowLine = "border-t-[3px] border-white";

// Même hauteur de cellule dans les deux tableaux (5 lignes chacun)
const cell = "h-[3.9rem]";
const caption = "mb-2 px-2 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-white/65";

function StandingsTable({ rows }: { rows: StandingRow[] | null }) {
  return (
    <div className="flex h-full flex-col text-white">
      <p className={caption}>Classement Ligue 1</p>
      {rows ? (
        <ol className="border-b-[3px] border-white">
          {rows.map((r) => {
            const us = r.teamId === RENNES_ID;
            return (
              <li
                key={r.teamId}
                className={`grid ${cell} grid-cols-[2.8rem_minmax(0,1fr)_auto] items-center gap-3 px-2 ${rowLine} ${us ? "bg-black text-[#ff3b3b]" : ""}`}
              >
                <span className="text-center font-block text-4xl leading-none">{r.rank}</span>
                <span className="truncate font-block text-2xl tracking-wide">{us ? "SRFC" : r.name.replace("Paris Saint-Germain", "Paris S.G.")}</span>
                <span className="font-block text-2xl tracking-wide tabular-nums">{r.points}pts</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className={`${rowLine} flex flex-1 items-center justify-center border-b-[3px] px-2 py-6 text-center font-sans font-bold italic text-white/80`}>
          Classement indisponible pour le moment.
        </p>
      )}
    </div>
  );
}

const ago = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" }) : null);

function NewsTable({ items }: { items: NewsItem[] | null }) {
  return (
    <div className="flex h-full flex-col border-b-[3px] border-white text-white">
      <p className={caption}>Articles de presse</p>
      {items && items.length > 0 ? (
        <ul>
          {items.map((n) => (
            <li key={n.link} className={`flex ${cell} ${rowLine}`}>
              <a
                href={n.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center gap-3 px-2 text-left transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
              >
                {n.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.image} alt="" className="h-12 w-[4.5rem] shrink-0 rounded-md object-cover" loading="lazy" referrerPolicy="no-referrer" />
                )}
                <span className="min-w-0">
                  <span className="line-clamp-2 font-sans text-sm font-bold leading-snug">{n.title}</span>
                  <span className="mt-0.5 block font-sans text-[11px] italic text-white/60">{[n.source, ago(n.date)].filter(Boolean).join(" · ")}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${rowLine} flex flex-1 items-center px-2 py-6 text-left font-sans font-bold italic text-white/80`}>Pas d’actualité disponible pour le moment.</p>
      )}
    </div>
  );
}

/**
 * Accueil des visiteurs sans compte : deux « pages » plein écran sur le fond rouge & noir animé.
 * 1. Le jeu (titre, accroche, boutons, téléphone : un match en direct et les points des joueurs).
 * 2. Les ligues (téléphone « Mes Ligues ») et l'actu SRFC : vrai classement de Ligue 1 et 4 articles de presse.
 */
export async function Landing() {
  const [standings, news] = await Promise.all([loadStandings(), fetchNews().catch(() => null)]);
  const articles = news ? distinctNews(news, 5) : null;

  return (
    // Pleine largeur, au-delà de la colonne centrale du site
    <div className="recap-bg relative left-1/2 w-screen -translate-x-1/2 text-white" style={{ marginTop: "calc(-1 * var(--main-pt, 1.5rem))" }}>
      {/* Page visiteur en plein écran : en-tête du site masqué, pas de marge en bas, bande rouge sous la barre d'état */}
      <style>{"body > header, header.site-header { display: none !important; } main { padding-bottom: 0 !important; } .status-cap { background-color: #b00014 !important; }"}</style>

      {/* ─── Page 1 : le jeu ─── */}
      <section className="relative flex min-h-[100svh] flex-col px-6 pb-14 pt-6 lg:pb-0 lg:pt-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-rouge-noir.png" alt="Rouge & Noir — Les pronostics" className="mx-auto w-full max-w-[34rem]" />
        {/* Ordinateur : le téléphone commence au niveau de « Le jeu de pronos du » et son fondu s'achève pile en bas de la page */}
        <div className="mx-auto mt-6 grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] items-center gap-10 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="space-y-6 text-center lg:min-h-[513px] lg:self-end lg:pb-16 lg:text-left">
            <h1 className={display}>
              <span className="block whitespace-nowrap text-[7.2vw] text-white sm:text-5xl lg:text-6xl">Le jeu de pronos du</span>
              <span className="mt-2 block">
                <span className="inline-block -rotate-1 whitespace-nowrap bg-white px-3 pb-1 pt-2 text-[8.6vw] leading-none text-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-7xl">
                  Stade Rennais F.C.
                </span>
              </span>
            </h1>
            <p className={`${text} text-xl sm:text-2xl lg:text-[1.7rem]`}>La passion nous rassemble, les pronos nous départagent !</p>
            <Buttons />
            {/* aligné à gauche, au même niveau que « Le jeu de pronos du » */}
            <p className={`${text} pt-4 text-lg sm:text-2xl lg:pt-10 lg:text-[1.7rem]`}>
              Retrouve toutes les compétitions du Stade Rennais F.C.
              <br />
              Prédis les scores… et un buteur !
            </p>
          </div>
          <LivePhone />
        </div>
        <a
          href="#ligues"
          aria-label="Découvrir les ligues"
          className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 animate-bounce text-white/60 hover:text-white sm:block"
        >
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </a>
      </section>

      {/* ─── Page 2 : les ligues et l'actu SRFC ─── */}
      <section id="ligues" className="flex min-h-[100svh] items-center px-6 py-16">
        {/* Téléphone : texte, téléphone puis actu · ordinateur : téléphone à gauche, texte et actu à droite */}
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12">
          <p className={`${text} text-center text-xl sm:text-2xl lg:col-start-2 lg:row-start-1 lg:text-left lg:text-[1.9rem] lg:leading-relaxed`}>
            Crée tes ligues entre potes, avec tes collègues
            <br className="hidden lg:block" /> ou en famille.
            <br />
            Impose-toi et montre qui est le meilleur supporter !
          </p>
          <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <LeaguesPhone />
          </div>
          <div className="lg:col-start-2 lg:row-start-2">
            {/* Même forme que « Stade Rennais F.C. » : texte noir sur un bloc blanc incliné, avec ombre */}
            <h2 className={`${display} mb-6 text-center`}>
              <span className="inline-block -rotate-1 whitespace-nowrap bg-white px-3 pb-1 pt-2 text-5xl leading-none text-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.35)] sm:text-6xl">
                L’actu SRFC
              </span>
            </h2>
            {/* Deux tableaux de 5 lignes de même hauteur */}
              <div className="grid items-start gap-8 md:grid-cols-2 md:gap-10">
              <StandingsTable rows={standings} />
              <NewsTable items={articles} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

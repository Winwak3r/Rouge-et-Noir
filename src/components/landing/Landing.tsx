import Link from "next/link";
import { LeaguesPhone, LivePhone } from "./SitePreview";
import { FitLines } from "./FitLines";
import { PromoVideo } from "./PromoVideo";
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
const rowLine = "border-t border-white/90";

// Même hauteur de cellule dans les deux tableaux (5 lignes chacun)
const cell = "h-[3.9rem]";
const caption = "mb-2 px-2 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-white/65";

function StandingsTable({ rows }: { rows: StandingRow[] | null }) {
  return (
    <div className="flex h-full flex-col text-white">
      <p className={caption}>Classement Ligue 1</p>
      {rows ? (
        <ol className="border-b border-white/90">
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
        <p className={`${rowLine} flex flex-1 items-center justify-center border-b border-white/90 px-2 py-6 text-center font-sans font-bold italic text-white/80`}>
          Classement indisponible pour le moment.
        </p>
      )}
    </div>
  );
}

const ago = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" }) : null);

/** 4 actus en tuiles transparentes (2 × 2) aux bords arrondis : photo, titre, source. Même hauteur que le classement. */
function NewsTiles({ items }: { items: NewsItem[] | null }) {
  return (
    // Ordinateur : posé en absolu dans sa cellule, la hauteur est donc celle du classement (jamais plus)
    <div className="flex h-full flex-col text-white md:absolute md:inset-0">
      <p className={caption}>Articles de presse</p>
      {items && items.length > 0 ? (
        <ul className="grid min-h-[20rem] flex-1 grid-cols-2 grid-rows-2 gap-3 md:min-h-0">
          {items.map((n) => (
            <li key={n.link} className="min-h-0">
              <a
                href={n.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full flex-col overflow-hidden rounded-2xl bg-white/[0.07] ring-1 ring-white/25 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
              >
                {n.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.image} alt="" className="h-14 w-full shrink-0 object-cover" loading="lazy" referrerPolicy="no-referrer" />
                ) : (
                  <span aria-hidden className="h-14 w-full shrink-0 bg-white/5" />
                )}
                {/* Le titre s'affiche en entier : c'est l'image qui rétrécit si besoin */}
                <span className="block min-h-0 flex-1 overflow-hidden px-2.5 pb-1.5 pt-1.5">
                  <span className="block font-sans text-[11px] font-semibold leading-tight">{n.title}</span>
                  {n.source && <span className="mt-0.5 block truncate font-sans text-[9.5px] text-white/60">{n.source}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex flex-1 items-center justify-center rounded-2xl px-2 py-6 text-center font-sans font-bold italic text-white/80 ring-1 ring-white/25">
          Pas d’actualité disponible pour le moment.
        </p>
      )}
    </div>
  );
}

/**
 * Accueil des visiteurs sans compte : trois « pages » plein écran sur le fond rouge & noir animé.
 * 1. Le jeu (titre, accroche, boutons, téléphone : un match en direct et les points des joueurs).
 * 2. Les ligues (téléphone « Mes Ligues ») et le clip de présentation (paysage sur ordinateur, portrait sur téléphone).
 * 3. L'actu SRFC : vrai classement de Ligue 1 et 4 actus en tuiles.
 */
export async function Landing() {
  const [standings, news] = await Promise.all([loadStandings(), fetchNews().catch(() => null)]);
  const articles = news ? distinctNews(news, 4) : null;

  return (
    // Pleine largeur, au-delà de la colonne centrale du site
    <div className="recap-bg relative left-1/2 w-screen -translate-x-1/2 text-white" style={{ marginTop: "calc(-1 * var(--main-pt, 1.5rem))" }}>
      {/* Page visiteur en plein écran : en-tête du site masqué, pas de marge en bas, bande rouge sous la barre d'état */}
      <style>{"body > header, header.site-header { display: none !important; } main { padding-bottom: 0 !important; } .status-cap { background-color: #b00014 !important; }"}</style>

      {/* ─── Page 1 : le jeu ─── */}
      <section className="relative flex min-h-[100svh] flex-col px-6 pb-4 pt-6 sm:pb-14 lg:justify-center lg:px-16 lg:py-12 xl:px-24">
        {/* Ordinateur : logo + contenu forment un bloc centré verticalement, mis à l'échelle de l'écran (.landing-zoom) */}
        <div className="landing-zoom mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-rouge-noir.png" alt="Rouge & Noir — Les pronostics" className="mx-auto w-full max-w-[27rem]" />
        <div className="mt-6 grid w-full flex-1 grid-cols-[minmax(0,1fr)] items-center gap-10 lg:mt-10 lg:flex-none lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-6 text-center lg:text-left">
            <h1 className={display}>
              <span className="block whitespace-nowrap text-[7.2vw] text-white sm:text-5xl lg:text-6xl">Le jeu de pronos du</span>
              <span className="mt-2 block">
                <span className="inline-block -rotate-1 whitespace-nowrap bg-white px-3 pb-1 pt-2 text-[8.6vw] leading-none text-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-7xl">
                  Stade Rennais F.C.
                </span>
              </span>
            </h1>
            <FitLines
              lines={["La passion nous rassemble, les pronos nous départagent !"]}
              mobileLines={["La passion nous rassemble,", "les pronos nous départagent !"]}
              max={120}
              mobile={30}
              lineClassName={text}
            />
            <Buttons />
            {/* aligné à gauche, au même niveau que « Le jeu de pronos du » */}
            {/* Même police et même taille que l'accroche ; le ballon (image fournie) au bout de la 2e ligne */}
            <FitLines
              lines={["Retrouve toutes les compétitions du Stade Rennais F.C.", "Prédis les scores… et un buteur !"]}
              mobileLines={["Retrouve toutes les compétitions", "du Stade Rennais F.C.", "Prédis les scores…", "et un buteur !"]}
              max={120}
              mobile={30}
              className="pt-2 lg:pt-6"
              lineClassName={text}
              after={
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/landing/ballon.png" alt="" aria-hidden className="ml-3 inline-block h-[1.7em] w-auto align-middle" />
              }
            />
          </div>
          <LivePhone />
        </div>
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

      {/* ─── Page 2 : les ligues et le clip de présentation ─── */}
      <section id="ligues" className="relative flex items-center px-6 pb-12 pt-6 sm:min-h-[100svh] sm:py-16 lg:px-16 xl:px-24">
        {/* Téléphone : texte, téléphone puis clip · ordinateur : téléphone à gauche, texte et clip à droite */}
        <div className="landing-zoom mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12">
          <FitLines
            lines={["Crée tes ligues entre potes, avec tes collègues", "ou en famille.", "Impose-toi et montre qui est le meilleur supporter !"]}
            mobileLines={["Crée tes ligues entre potes,", "avec tes collègues ou en famille.", "Impose-toi et montre qui est", "le meilleur supporter !"]}
            max={120}
            mobile={30}
            className="text-center lg:col-start-2 lg:row-start-1 lg:text-left"
            lineClassName={`${text} leading-relaxed`}
          />
          <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <LeaguesPhone />
          </div>
          {/* Clip : version paysage sur ordinateur, version portrait sur téléphone */}
          {/* … et sous le clip, l'inscription (reste dans la 2e page) */}
          <div className="space-y-6 lg:col-start-2 lg:row-start-2 lg:self-center">
            <PromoVideo />
            <div className="flex justify-center">
              <Link
                href="/inscription"
                className="inline-flex items-center justify-center rounded-xl bg-rouge px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-black/30 transition-transform hover:scale-[1.03] hover:bg-rouge-fonce focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Je m’inscris maintenant
              </Link>
            </div>
          </div>
        </div>
        <a
          href="#actu"
          aria-label="Voir l’actu SRFC"
          className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 animate-bounce text-white/60 hover:text-white lg:block"
        >
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </a>
      </section>

      {/* ─── Page 3 : l'actu SRFC (vrai classement de Ligue 1 et 4 articles de presse) ─── */}
      <section id="actu" className="flex items-center px-6 pb-16 pt-6 sm:min-h-[100svh] sm:py-16 lg:px-16 xl:px-24">
        <div className="landing-zoom mx-auto w-full max-w-5xl">
          {/* Même forme que « Stade Rennais F.C. » : texte noir sur un bloc blanc incliné, avec ombre */}
          <h2 className={`${display} mb-8 text-center`}>
            <span className="inline-block -rotate-1 whitespace-nowrap bg-white px-3 pb-1 pt-2 text-5xl leading-none text-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-7xl">
              L’actu SRFC
            </span>
          </h2>
          {/* Deux tableaux de 5 lignes de même hauteur */}
          <div className="grid items-stretch gap-8 md:grid-cols-2 md:gap-10">
            <StandingsTable rows={standings} />
            <div className="relative">
              <NewsTiles items={articles} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

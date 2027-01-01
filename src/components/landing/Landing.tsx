import Link from "next/link";
import type React from "react";
import { LeaguesPhone, LivePhone } from "./SitePreview";
import { MatchPhone, ScorerPhone, type PreviewTeam } from "./MatchPreview";
import { LandingHeader } from "./LandingHeader";
import { INSTALL_CAPTURE_SCRIPT } from "./InstallApp";
import { prisma } from "@/lib/db";
import { clubLogo } from "@/lib/club-logo";
import { clubLogosMode } from "@/lib/club-logo-mode";
import { playerPhotoUrl } from "@/lib/player-photo";
import { instagramUrl } from "@/lib/social";
import { PromoVideo } from "./PromoVideo";
import { distinctNews, fetchNews, type NewsItem } from "@/lib/news";
import { NewsImage } from "@/components/NewsImage";
import { fetchStandings, type StandingRow } from "@/lib/providers/espn-standings";

const RENNES_ID = Number(process.env.ESPN_TEAM_ID ?? 169);
const SEASON = Number(process.env.SEASON_START_YEAR ?? 2026);

const display = "font-display font-bold uppercase leading-[0.95] tracking-wide";
// Textes : police Berthold Block (voir globals.css, .font-block), comme sur la maquette
const text = "font-block tracking-wide text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]";

function Buttons() {
  return (
    <div className="flex flex-row flex-wrap justify-center gap-3 lg:justify-start">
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
                <NewsImage src={n.image} className="h-14 w-full shrink-0 object-cover" fallback={<span aria-hidden className="h-14 w-full shrink-0 bg-white/5" />} />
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

/** Logos des clubs et photo du joueur des téléphones de la 2e diapo (exemple Troyes - SRFC) */
async function loadPreview(): Promise<{ home: PreviewTeam; away: PreviewTeam; photo: string | null }> {
  const fallback = {
    home: { name: "Troyes", short: "Troyes", logo: null, rank: "14e" },
    away: { name: "SRFC", short: "SRFC", logo: null, rank: "6e" },
    photo: null,
  };
  try {
    const [mode, rennes, troyes, rongier] = await Promise.all([
      clubLogosMode(),
      prisma.team.findUnique({ where: { externalId: RENNES_ID }, select: { name: true, logoUrl: true, color1: true, color2: true } }),
      prisma.team.findFirst({ where: { name: { contains: "Troyes", mode: "insensitive" } }, select: { name: true, logoUrl: true, color1: true, color2: true } }),
      prisma.player.findFirst({
        where: { name: { contains: "Rongier", mode: "insensitive" } },
        orderBy: { isActive: "desc" },
        select: { id: true, photoUrl: true, externalId: true, officialPhotoUrl: true, customPhotoAt: true },
      }),
    ]);
    return {
      home: { ...fallback.home, logo: troyes ? clubLogo(troyes, mode) : null },
      away: { ...fallback.away, logo: rennes ? clubLogo(rennes, mode) : null },
      photo: rongier ? playerPhotoUrl(rongier) : null,
    };
  } catch {
    return fallback;
  }
}

/** « @compte » d'après l'adresse Instagram réglée dans l'administration */
function instagramHandle(url: string): string {
  try {
    // https://www.instagram.com/compte/?igsh=… : le compte est le 1er élément du chemin (sans les paramètres)
    const name = new URL(url).pathname.split("/").filter(Boolean)[0];
    return name ? `@${name}` : "Instagram";
  } catch {
    return "Instagram";
  }
}

function InstagramIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <rect x="2.2" y="2.2" width="19.6" height="19.6" rx="5.6" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.3" fill="currentColor" />
    </svg>
  );
}

// Chaque diapo : plein écran, contenu centré sous le bandeau blanc fixe
const side = "relative flex items-center px-5 sm:px-8 lg:px-16 xl:px-24";
// 1re diapo : sous le bandeau fixe ; diapos 2 et 3 : resserrées ; la 4e (actus) garde un grand espace au-dessus
const slide1 = `${side} pb-12 pt-[calc(var(--landing-bar)+env(safe-area-inset-top)+1.5rem)] lg:min-h-[calc(100svh-4rem)]`;
const slide = `${side} pb-12 pt-4 lg:pt-2`;
const slide3 = `${side} pb-16 pt-4 lg:pb-20 lg:pt-2`;
const slide4 = `${side} min-h-[100svh] pb-14 pt-[calc(var(--landing-bar)+env(safe-area-inset-top)+2rem)]`;

/**
 * Téléphone (dessiné à 300 px de large) réduit selon l'écran, en gardant sa place exacte dans la mise en page :
 * 55 % sur téléphone, 75 % sur tablette, 90 % sur ordinateur.
 */
function Scaled({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`h-[336px] w-[165px] shrink-0 sm:h-[458px] sm:w-[225px] lg:h-[550px] lg:w-[270px] ${className}`}>
      <div className="w-[300px] origin-top-left scale-[0.55] sm:scale-75 lg:scale-90">{children}</div>
    </div>
  );
}

function Next({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} aria-label={label} className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 animate-bounce text-white/60 hover:text-white sm:block">
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </a>
  );
}

/**
 * Accueil des visiteurs sans compte : un bandeau blanc fixe et quatre diapos plein écran sur le fond rouge & noir.
 * 1. Le jeu : titre, accroche, Instagram, boutons et un téléphone (match en direct et points de la ligue).
 * 2. Les compétitions : deux téléphones côte à côte (page d'un match, choix du buteur).
 * 3. Les ligues : téléphone « Mes Ligues » et le clip de présentation.
 * 4. L'actu SRFC : vrai classement de Ligue 1 et 4 actus en tuiles.
 */
export async function Landing() {
  const [standings, news, preview, instagram] = await Promise.all([
    loadStandings(),
    fetchNews().catch(() => null),
    loadPreview(),
    instagramUrl().catch(() => null),
  ]);
  const articles = news ? distinctNews(news, 4) : null;

  return (
    <>
      {/* Garde l'invitation à installer l'application si le navigateur l'envoie avant le bouton « Télécharger » */}
      <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE_SCRIPT }} />
      {/* Hors du bloc pleine largeur (décalé par une transformation) : sa position fixe suit bien l'écran */}
      <LandingHeader />
      {/* Pleine largeur, au-delà de la colonne centrale du site */}
      <div className="recap-bg relative left-1/2 w-screen -translate-x-1/2 text-white" style={{ marginTop: "calc(-1 * var(--main-pt, 1.5rem))" }}>
        {/* Page visiteur : en-tête du site remplacé par le bandeau blanc, pas de marge en bas, barre d'état blanche */}
        <style>{"header.site-header { display: none !important; } main { padding-bottom: 0 !important; } .status-cap { background-color: #0e0e0e !important; }"}</style>

        {/* ─── Diapo 1 : le jeu ─── */}
        <section className={slide1}>
          <div className="landing-zoom mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14">
            <div className="py-4 text-center lg:py-8 lg:text-left">
              <h1 className={display}>
                <span className="block whitespace-nowrap text-[7.6vw] text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-[4.6rem]">Le jeu de pronos sur le</span>
                <span className="mt-3 block">
                  <span className="inline-block -rotate-1 whitespace-nowrap bg-white px-4 pb-1.5 pt-2.5 text-[10.4vw] leading-none text-[#111111] shadow-[0_10px_30px_rgba(0,0,0,0.4)] sm:text-7xl lg:text-[6.2rem]">
                    Stade Rennais F.C.
                  </span>
                </span>
              </h1>
              <p className={`${text} mt-8 text-balance text-[5.4vw] leading-[1.3] sm:text-3xl lg:text-[2.15rem]`}>
                La passion nous rassemble, les pronos nous départagent&nbsp;!
              </p>
              {instagram && (
                <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-sans text-[15px] font-semibold text-white/90 sm:text-lg lg:justify-start lg:text-xl">
                  <span>Suis l’actualité du jeu sur Instagram</span>
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 font-bold text-white no-underline hover:text-white/80"
                  >
                    <InstagramIcon className="h-6 w-6 transition-transform group-hover:scale-110 lg:h-7 lg:w-7" />
                    {instagramHandle(instagram)}
                  </a>
                </p>
              )}
              <div className="mt-8">
                <Buttons />
              </div>
            </div>
            <LivePhone full />
          </div>
          <Next href="#competitions" label="Découvrir les compétitions" />
        </section>

        {/* ─── Diapo 2 : les compétitions et le buteur ─── */}
        <section id="competitions" className={`${slide} scroll-mt-[var(--landing-bar)]`}>
          <div className="landing-zoom mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
            <div className="space-y-5 text-center lg:space-y-7 lg:text-left">
              <p className={`${text} text-balance text-[6.4vw] leading-[1.25] sm:text-4xl lg:text-[2.9rem]`}>
                Retrouve toutes les compétitions de la saison.
              </p>
              <p className={`${text} text-balance text-[6.4vw] leading-[1.25] sm:text-4xl lg:text-[2.9rem]`}>
                Prédis les scores… et un buteur rennais&nbsp;!
              </p>
            </div>
            {/* Deux téléphones droits, côte à côte, qui se chevauchent légèrement : la page du match et le choix du buteur */}
            <div className="flex justify-center lg:justify-end">
              <Scaled className="relative z-10 -translate-y-4 sm:-translate-y-6 lg:-translate-y-8">
                <MatchPhone home={preview.home} away={preview.away} />
              </Scaled>
              <Scaled className="-ml-3 translate-y-4 sm:-ml-5 sm:translate-y-6 lg:-ml-6 lg:translate-y-8">
                <ScorerPhone home={preview.home} away={preview.away} photo={preview.photo} />
              </Scaled>
            </div>
          </div>
          <Next href="#ligues" label="Découvrir les ligues" />
        </section>

        {/* ─── Diapo 3 : les ligues et le clip de présentation ─── */}
        <section id="ligues" className={`${slide3} scroll-mt-[var(--landing-bar)]`}>
          {/* Téléphone : texte, téléphone puis clip · ordinateur : téléphone à gauche, texte et clip à droite */}
          <div className="landing-zoom mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-8">
            <p className={`${text} text-center text-[5.6vw] leading-[1.35] sm:text-3xl lg:col-start-2 lg:row-start-1 lg:text-left lg:text-[2.6rem]`}>
              Crée tes ligues entre potes, avec tes collègues ou en famille.
              <br />
              Impose-toi et montre qui est le meilleur supporter&nbsp;!
            </p>
            <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-center">
              <LeaguesPhone full />
            </div>
            {/* Clip : version paysage sur ordinateur, version portrait sur téléphone */}
            <div className="lg:col-start-2 lg:row-start-2 lg:self-center">
              <PromoVideo />
            </div>
          </div>
          <Next href="#actu" label="Voir l’actu SRFC" />
        </section>

        {/* ─── Diapo 4 : l'actu SRFC (vrai classement de Ligue 1 et 4 articles de presse) ─── */}
        <section id="actu" className={slide4}>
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
            <div className="mt-10 flex justify-center">
              <Buttons />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

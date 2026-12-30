import { SponsorLogo } from "./SponsorLogo";
import { SPONSORS, adsEnabled, type SlotId } from "@/lib/sponsors";
import { adSlots, type AdSlot } from "@/lib/ad-slots";

// Emplacements publicitaires. Toujours signalés comme tels (« Partenaire »), sobres, sans animation ni fenêtre
// surgissante : ils ne gênent ni la lecture ni la saisie des pronostics. Contenu de chaque emplacement et
// affichage général réglables dans Administration › Partenaires.

/**
 * Logo d'un partenaire : logo déposé (version du thème clair et du thème sombre), sinon le logo dessiné du
 * partenaire fictif d'origine, sinon son nom en toutes lettres.
 */
function Logo({ ad, className }: { ad: AdSlot; className: string }) {
  if (ad.logo || ad.logoDark)
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ad.logo || ad.logoDark} alt={ad.name} className={`splash-logo-light w-auto max-w-[9rem] object-contain ${className}`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ad.logoDark || ad.logo} alt={ad.name} className={`splash-logo-dark w-auto max-w-[9rem] object-contain ${className}`} />
      </>
    );
  if (ad.name === SPONSORS[ad.fake].name) return <SponsorLogo id={ad.fake} className={`w-auto ${className}`} />;
  return <span className="whitespace-nowrap font-display text-base font-bold uppercase tracking-wide text-noir">{ad.name}</span>;
}

/** Un logo déposé (image) ne contient pas forcément le nom : on l'écrit alors à côté, en gras */
const needsName = (ad: AdSlot) => Boolean(ad.logo || ad.logoDark);

/** Logo (et nom en gras si besoin), cliquable si l'annonceur a un lien (nouvel onglet, lien sponsorisé) */
function LogoLink({ ad, className, withName = true }: { ad: AdSlot; className: string; withName?: boolean }) {
  const logo = (
    <>
      <Logo ad={ad} className={className} />
      {withName && needsName(ad) && <strong className="ml-1.5 whitespace-nowrap text-sm font-bold text-noir">{ad.name}</strong>}
    </>
  );
  return ad.url ? (
    <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer" title={ad.name} className="inline-flex items-center transition-opacity hover:opacity-80">
      {logo}
    </a>
  ) : (
    <span title={ad.name} className="inline-flex items-center">
      {logo}
    </span>
  );
}

/** « Présenté par [logo] » : à côté d'un titre de section (texte réglable par emplacement) */
export async function PresentedBy({ slot, className = "" }: { slot: SlotId; text?: string; className?: string }) {
  if (!(await adsEnabled())) return null;
  const ad = (await adSlots())[slot];
  return (
    <span className={`inline-flex items-center gap-2 text-neutral-700 ${className}`}>
      {ad.text && <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{ad.text}</span>}
      <LogoLink ad={ad} className="h-6 sm:h-7" />
    </span>
  );
}

/** Bandeau fin (une ligne) : logo, accroche, mention « Partenaire », contour de la couleur du logo */
export async function SponsorBand({ slot }: { slot: SlotId }) {
  if (!(await adsEnabled())) return null;
  const ad = (await adSlots())[slot];
  const body = (
    <>
      <span className="flex shrink-0 items-center">
        <Logo ad={ad} className="h-7 sm:h-8" />
      </span>
      {/* Nom du partenaire à côté d'un logo déposé (le logo dessiné ou le nom seul le contiennent déjà) */}
      <span className="min-w-0 flex-1 truncate text-sm text-neutral-700">
        {needsName(ad) && <strong className="font-bold text-noir">{ad.name}</strong>}
        {needsName(ad) && ad.text && <span className="text-neutral-400"> · </span>}
        {ad.text}
      </span>
      <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Partenaire</span>
    </>
  );
  // Contour de la couleur principale du logo : le partenaire ressort sans alourdir la page
  const cls = "flex items-center gap-3 rounded-xl border-2 bg-surface px-3 py-2 text-noir";
  const style = { borderColor: ad.color, boxShadow: `0 0 0 3px ${ad.color}1f` };
  return ad.url ? (
    <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer" aria-label={`Partenaire : ${ad.name}`} className={`${cls} transition-opacity hover:opacity-90`} style={style}>
      {body}
    </a>
  ) : (
    <aside aria-label={`Partenaire : ${ad.name}`} className={cls} style={style}>
      {body}
    </aside>
  );
}

/** Pied de page : « Nos partenaires », les partenaires des emplacements (chacun une fois) */
export async function FooterPartners() {
  if (!(await adsEnabled())) return null;
  const all = Object.values(await adSlots());
  const unique = all.filter((ad, i) => all.findIndex((o) => o.name.toLowerCase() === ad.name.toLowerCase()) === i);
  return (
    <div className="mx-auto mb-4 max-w-5xl px-4">
      <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Nos partenaires</p>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-neutral-700 opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0">
        {/* Logo complet s'il a été déposé, sinon le logo de l'emplacement */}
        {unique.map((ad) => (
          // le logo complet contient déjà le nom
          <LogoLink
            key={ad.name}
            ad={ad.fullLogo || ad.fullLogoDark ? { ...ad, logo: ad.fullLogo, logoDark: ad.fullLogoDark } : ad}
            withName={!(ad.fullLogo || ad.fullLogoDark)}
            className="h-7"
          />
        ))}
      </div>
    </div>
  );
}

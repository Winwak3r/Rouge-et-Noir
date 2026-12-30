import { SponsorLogo } from "./SponsorLogo";
import { FOOTER_SPONSORS, SPONSORS, adsEnabled, slotSponsor, type SlotId, type Sponsor } from "@/lib/sponsors";

// Emplacements publicitaires. Toujours signalés comme tels (« Partenaire »), sobres, sans animation ni fenêtre
// surgissante : ils ne gênent ni la lecture ni la saisie des pronostics. Masquables dans Administration › Partenaires.

/** Logo, cliquable si l'annonceur a un lien (nouvel onglet, lien sponsorisé) */
function LogoLink({ s, className }: { s: Sponsor; className?: string }) {
  const logo = <SponsorLogo id={s.id} className={className} />;
  return s.url ? (
    <a href={s.url} target="_blank" rel="sponsored noopener noreferrer" title={s.name} className="transition-opacity hover:opacity-80">
      {logo}
    </a>
  ) : (
    <span title={s.name}>{logo}</span>
  );
}

/** « Présenté par [logo] » : à côté d'un titre de section */
export async function PresentedBy({ slot, text = "Présenté par", className = "" }: { slot: SlotId; text?: string; className?: string }) {
  if (!(await adsEnabled())) return null;
  const s = slotSponsor(slot);
  return (
    <span className={`inline-flex items-center gap-2 text-neutral-700 ${className}`}>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{text}</span>
      <LogoLink s={s} className="h-6 w-auto sm:h-7" />
    </span>
  );
}

/** Bandeau fin (une ligne) : logo, accroche, mention « Partenaire » */
export async function SponsorBand({ slot }: { slot: SlotId }) {
  if (!(await adsEnabled())) return null;
  const s = slotSponsor(slot);
  const body = (
    <>
      <SponsorLogo id={s.id} className="h-7 w-auto shrink-0 sm:h-8" />
      <span className="min-w-0 flex-1 truncate text-sm text-neutral-700">{s.tagline}</span>
      <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Partenaire</span>
    </>
  );
  // Contour de la couleur principale du logo : le partenaire ressort sans alourdir la page
  const cls = "flex items-center gap-3 rounded-xl border-2 bg-surface px-3 py-2 text-noir";
  const style = { borderColor: s.color, boxShadow: `0 0 0 3px ${s.color}1f` };
  return s.url ? (
    <a href={s.url} target="_blank" rel="sponsored noopener noreferrer" aria-label={`Partenaire : ${s.name}`} className={`${cls} transition-opacity hover:opacity-90`} style={style}>
      {body}
    </a>
  ) : (
    <aside aria-label={`Partenaire : ${s.name}`} className={cls} style={style}>
      {body}
    </aside>
  );
}

/** Pied de page : « Nos partenaires », tous les logos en ligne */
export async function FooterPartners() {
  if (!(await adsEnabled())) return null;
  return (
    <div className="mx-auto mb-4 max-w-5xl px-4">
      <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Nos partenaires</p>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-neutral-700 opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0">
        {FOOTER_SPONSORS.map((id) => (
          <LogoLink key={id} s={SPONSORS[id]} className="h-7 w-auto" />
        ))}
      </div>
    </div>
  );
}

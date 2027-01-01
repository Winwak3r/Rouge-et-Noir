// Téléphones de la 2e diapo de la page visiteur : la page d'un match (onglet « Avant-match ») et le choix du buteur.
// Exemple fictif dessiné en HTML. Les logos et la photo viennent du site (logos des clubs, photo du joueur).
import { Phone } from "./SitePreview";

export interface PreviewTeam {
  name: string;
  short: string;
  logo: string | null;
  rank: string;
}

function Crest({ team, size = 34 }: { team: PreviewTeam; size?: number }) {
  return team.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={team.logo} alt="" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-white/15 font-display text-[11px] font-bold" style={{ width: size, height: size }}>
      {team.short.slice(0, 3)}
    </span>
  );
}

/** En-tête du match : compétition, équipes, classement et le score pronostiqué dans deux cases */
function MatchTop({ home, away, scoreAvatar }: { home: PreviewTeam; away: PreviewTeam; scoreAvatar?: string | null }) {
  const box = "grid h-9 w-8 place-items-center rounded-lg bg-black/40 font-display text-2xl font-bold italic ring-1 ring-white/25";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[9px] text-white/60">
        <span className="text-base leading-none text-white/80">‹</span>
        <span className="rounded bg-[#1d4ed8] px-1.5 py-0.5 text-[8px] font-bold text-white">Ligue 1 · J17</span>
        <span>Sam. 21:00</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
        <div className="flex flex-col items-center gap-1">
          <span className="flex items-center gap-1">
            <span className="rounded bg-white/10 px-1 text-[8px] font-bold text-white/70">{home.rank}</span>
            <Crest team={home} />
          </span>
          <span className="font-display text-sm font-bold uppercase italic leading-none">{home.short}</span>
        </div>
        <div className="flex items-center gap-1">
          <span className={box}>1</span>
          <span className="text-white/50">-</span>
          <span className={`${box} relative`}>
            3
            {scoreAvatar && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={scoreAvatar} alt="" className="absolute -bottom-2 -right-2 h-5 w-5 rounded-full bg-white object-cover object-top ring-2 ring-[#121212]" />
            )}
          </span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="flex items-center gap-1">
            <Crest team={away} />
            <span className="rounded bg-white/10 px-1 text-[8px] font-bold text-white/70">{away.rank}</span>
          </span>
          <span className="font-display text-sm font-bold uppercase italic leading-none">{away.short}</span>
        </div>
      </div>
    </div>
  );
}

function Tabs({ active }: { active: 0 | 1 | 2 }) {
  const tabs = ["Avant-match", "Le buteur", "Les Trésors du Terroir"];
  return (
    <div className="grid grid-cols-3 overflow-hidden rounded-lg text-center text-[8.5px] font-bold leading-tight">
      {tabs.map((t, i) => (
        <span key={t} className={`grid min-h-[1.9rem] place-items-center px-1 ${i === active ? "bg-rouge text-white" : "bg-white/[0.07] text-white/65"}`}>
          {t}
        </span>
      ))}
    </div>
  );
}

const title = "font-display text-[15px] font-bold uppercase italic leading-none tracking-wide text-[#ff3b3b]";
const Save = () => (
  <div className="absolute inset-x-0 bottom-0 bg-rouge px-3 pb-4 pt-3 text-center text-[11px] font-bold italic text-white shadow-[0_-8px_20px_rgba(0,0,0,0.4)]">
    Enregistrer mon pronostic
  </div>
);

const FORM: Record<string, string> = { V: "#16a34a", N: "#737373", D: "#dc2626" };
function Form({ list, pts }: { list: string; pts: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {list.split("").map((r, i) => (
        <span key={i} className="grid h-3.5 w-3.5 place-items-center rounded-[3px] text-[7px] font-bold text-white" style={{ backgroundColor: FORM[r] }}>
          {r}
        </span>
      ))}
      <span className="ml-1 text-[8px] italic text-white/60">{pts} pts</span>
    </span>
  );
}

function Side({ team, rank, venueLabel, venue, form, pts, scorer, goals }: { team: PreviewTeam; rank: string; venueLabel: string; venue: string; form: string; pts: number; scorer: string; goals: number }) {
  const lab = "mt-1 text-[7px] font-bold uppercase tracking-wide text-white/45";
  return (
    <div className="rounded-lg bg-white/[0.06] p-1.5 ring-1 ring-white/10">
      <p className="flex items-center gap-1 text-[10px] font-bold">
        <Crest team={team} size={14} />
        {team.name}
      </p>
      <p className={lab}>Classement</p>
      <p className="text-[9px] font-semibold">{rank}</p>
      <p className={lab}>{venueLabel}</p>
      <p className="text-[9px]">{venue}</p>
      <p className={lab}>Forme (5 dern.)</p>
      <Form list={form} pts={pts} />
      <p className={lab}>Buteurs</p>
      <p className="flex justify-between text-[9px]">
        <span>{scorer}</span>
        <span className="font-display font-bold">{goals}</span>
      </p>
    </div>
  );
}

/** Page d'un match, onglet « Avant-match » : probabilités de victoire et comparatif des deux équipes */
export function MatchPhone({ home, away }: { home: PreviewTeam; away: PreviewTeam }) {
  const probs = [
    { label: home.short, v: 28, c: "#f59e0b" },
    { label: "Match nul", v: 25, c: "#f59e0b" },
    { label: away.short, v: 48, c: "#22c55e" },
  ];
  return (
    <Phone full className="w-[300px]" label="Exemple : la page d'un match avec les probabilités de victoire et le comparatif" bottom={<Save />}>
      <MatchTop home={home} away={away} />
      <Tabs active={0} />
      <p className={title}>Probabilités de victoire</p>
      <div className="grid grid-cols-3 gap-1.5">
        {probs.map((p) => (
          <div key={p.label} className="rounded-lg bg-white/[0.06] py-1.5 text-center ring-1 ring-white/10">
            <p className="truncate px-1 text-[8px] font-bold uppercase text-white/60">{p.label}</p>
            <p className="font-display text-2xl font-bold italic leading-none" style={{ color: p.c }}>
              {p.v}
              <span className="text-sm">%</span>
            </p>
          </div>
        ))}
      </div>
      <p className={title}>Comparatif</p>
      <div className="grid grid-cols-2 gap-1.5">
        <Side team={home} rank="14e · 14 pts" venueLabel="À domicile" venue="16e · 7 pts en 7 m." form="DVDDV" pts={6} scorer="A. Mille" goals={2} />
        <Side team={away} rank="6e · 23 pts" venueLabel="À l’extérieur" venue="17e · 4 pts en 6 m." form="DNDVV" pts={7} scorer="E. Lepaul" goals={5} />
      </div>
    </Phone>
  );
}

/** Même match, onglet « Le buteur » : le buteur rennais choisi et les points qu'il rapporte */
export function ScorerPhone({ home, away, photo }: { home: PreviewTeam; away: PreviewTeam; photo: string | null }) {
  const Avatar = ({ size }: { size: number }) =>
    photo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo} alt="" className="shrink-0 rounded-xl bg-white object-cover object-top" style={{ width: size, height: size }} />
    ) : (
      <span className="grid shrink-0 place-items-center rounded-xl bg-white/15 font-display font-bold" style={{ width: size, height: size }}>
        VR
      </span>
    );
  return (
    <Phone full className="w-[300px]" label="Exemple : le choix du buteur rennais" bottom={<Save />}>
      <MatchTop home={home} away={away} scoreAvatar={photo} />
      <Tabs active={1} />
      <p className={title}>Buteur rennais</p>
      <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.07] p-2 ring-1 ring-white/15">
        <span className="relative">
          <Avatar size={64} />
          <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#111] font-display text-[11px] font-bold ring-1 ring-white/30">21</span>
        </span>
        <span className="min-w-0">
          <span className="block text-[8px] font-bold uppercase tracking-wide text-white/50">Mon buteur</span>
          <span className="block font-display text-lg font-bold italic leading-tight">Valentin Rongier</span>
          <span className="block text-[10px] font-bold italic text-green-400">+3 pts s’il marque</span>
        </span>
      </div>
      <div className="rounded-xl bg-white/[0.05] p-2 ring-1 ring-white/10">
        <p className="mb-1 text-[8px] font-bold uppercase tracking-wide text-white/45">Milieux</p>
        {[
          { n: "V. Rongier", pts: 3, on: true },
          { n: "M. Camara", pts: 4, on: false },
          { n: "S. Szymański", pts: 3, on: false },
        ].map((p) => (
          <p key={p.n} className={`flex items-center gap-2 border-t border-white/5 py-1 text-[10px] ${p.on ? "text-white" : "text-white/70"}`}>
            <span className={`h-3 w-3 rounded-full ring-2 ${p.on ? "bg-rouge ring-rouge/40" : "ring-white/30"}`} />
            <span className="font-semibold italic">{p.n}</span>
            <span className="ml-auto font-bold italic text-orange-400">+{p.pts} pts</span>
          </p>
        ))}
        <p className="mt-1 text-[8px] italic text-white/50">Points figés au coup d’envoi.</p>
      </div>
    </Phone>
  );
}

"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import type { RecapData } from "@/lib/match-recap";
import { teamAbbr } from "@/lib/team-abbr";
import { BonusIcon } from "./BonusIcon";
import { BONUS_INFO, type BonusKind } from "@/lib/scoring/bonus";
import { LeagueAvatar } from "./LeagueAvatar";
import { shortPlayerName } from "@/lib/player-name";

/*
 * Animation « fin de match », plein écran (le site n'est plus visible), une fois par appareil et par résultat publié.
 *  1. faisceau rouge + « Coup de sifflet final » ;
 *  2. les équipes arrivent, le score défile (machine à sous), puis les buteurs réels ;
 *  3. le verdict (victoire : confettis · nul · défaite : crachin) ;
 *  4. « Ton prono » : score, catégorie, buteur et points du match (sans trésor) ;
 *  5. « Dans tes ligues » : Général R&N puis mes ligues (jusqu'à 3), avec le Trésor du Terroir joué et le nouveau rang ;
 *  6. elle reste ouverte : un toucher la ferme une fois terminée (la croix, à tout moment).
 * Téléphone : une colonne · ordinateur : le match à gauche, le prono et les ligues à droite.
 */

const CAT: Record<RecapData["category"], { label: string; color: string }> = {
  EXACT: { label: "Score exact", color: "text-green-400" },
  GOAL_DIFF: { label: "Écart exact", color: "text-lime-300" },
  OUTCOME: { label: "Équipe exacte", color: "text-yellow-400" },
  WRONG: { label: "Raté", color: "text-red-400" },
  MISSING: { label: "Pas de prono", color: "text-neutral-400" },
};
// Trésor perdu : pourquoi
const MISSED: Record<BonusKind, string> = { MENHIRS: "Pas de clean sheet", CREPE_FLAMBEE: "Buteur raté", BIGOUDEN: "Score raté" };

const sg = (n: number) => `${n > 0 ? "+" : ""}${n}`;
const ord = (n: number) => (n === 1 ? "1er" : `${n}e`);
const ptsColor = (n: number) => (n > 0 ? "text-green-400" : n < 0 ? "text-red-400" : "text-white");

/** Nombre qui défile de « from » à « to » quand « start » devient vrai. */
function Count({ from, to, start, step = 100 }: { from: number; to: number; start: boolean; step?: number }) {
  const [v, setV] = useState(from);
  useEffect(() => {
    if (!start) return setV(from);
    if (from === to) return setV(to);
    const dir = to > from ? 1 : -1;
    let cur = from;
    const id = window.setInterval(() => {
      cur += dir;
      setV(cur);
      if (cur === to) clearInterval(id);
    }, step);
    return () => clearInterval(id);
  }, [start, from, to, step]);
  return <>{sg(v)}</>;
}

/** Chiffre du score qui défile comme une machine à sous (de 0 à n, après un tour complet). */
function Reel({ n, roll }: { n: number; roll: boolean }) {
  const last = 10 + n;
  return (
    <span className="inline-block h-[1em] overflow-hidden align-top leading-none">
      <span
        className="flex flex-col"
        style={{ transform: roll ? `translateY(-${last}em)` : "none", transition: roll ? "transform 1.2s cubic-bezier(.15,.85,.25,1)" : "none" }}
      >
        {Array.from({ length: last + 1 }, (_, i) => (
          <span key={i} className="block h-[1em]">
            {i % 10}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Confettis (victoire) ou crachin breton (défaite), sur un canevas plein écran.
 * Le crachin tombe sans s'arrêter tant que l'animation est ouverte, et éclabousse le haut des cartes ([data-rr-surf]),
 * comme le thème « Crachin breton ».
 */
function Particles({ kind }: { kind: "conf" | "rain" | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !kind) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const W = (cv.width = window.innerWidth);
    const H = (cv.height = window.innerHeight);
    let raf = 0;
    const t0 = performance.now();
    if (kind === "conf") {
      const colors = ["#E30613", "#ffffff", "#111111", "#E30613"];
      const ps = Array.from({ length: Math.min(260, Math.round(W / 2.2)) }, (_, i) => ({
        x: W / 2, y: H * 0.3, vx: (Math.random() - 0.5) * W * 0.035, vy: -Math.random() * 13 - 3, r: Math.random() * 6, c: colors[i % 4], w: 4 + Math.random() * 6,
      }));
      const frame = (t: number) => {
        ctx.clearRect(0, 0, W, H);
        for (const p of ps) {
          p.vy += 0.35;
          p.vx *= 0.99;
          p.x += p.vx;
          p.y += p.vy;
          p.r += 0.2;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.r);
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.w / 2, -2, p.w, 4);
          ctx.restore();
        }
        if (t - t0 < 4000) raf = requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, W, H);
      };
      raf = requestAnimationFrame(frame);
      return () => cancelAnimationFrame(raf);
    }
    // Crachin : gouttes fines en continu + éclaboussures sur le haut des cartes
    type Drop = { x: number; y: number; v: number; len: number };
    type Bit = { x: number; y: number; vx: number; vy: number; life: number };
    const n = Math.round(W / 4);
    const newDrop = (y = -20 - Math.random() * H): Drop => ({ x: Math.random() * (W + 40) - 20, y, v: 9 + Math.random() * 6, len: 10 + Math.random() * 8 });
    const drops: Drop[] = Array.from({ length: n }, () => newDrop());
    const bits: Bit[] = [];
    let surfs: DOMRect[] = [];
    let lastScan = 0;
    const frame = (t: number) => {
      if (t - lastScan > 400) {
        // seulement les cartes déjà affichées
        surfs = [...document.querySelectorAll<HTMLElement>("[data-rr-surf]")]
          .filter((el) => Number(getComputedStyle(el).opacity) > 0.5)
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0);
        lastScan = t;
      }
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(160,170,190,.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const d of drops) {
        const y0 = d.y;
        d.y += d.v;
        d.x -= d.v * 0.12;
        // la goutte touche le haut d'une carte : éclaboussure
        const hit = surfs.find((r) => d.x > r.left + 4 && d.x < r.right - 4 && y0 < r.top && d.y >= r.top);
        if (hit) {
          for (let k = 0; k < 3; k++) bits.push({ x: d.x, y: hit.top, vx: (Math.random() - 0.5) * 3, vy: -1.5 - Math.random() * 2, life: 1 });
          Object.assign(d, newDrop(-20));
          continue;
        }
        if (d.y > H + 20) Object.assign(d, newDrop(-20));
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.len * 0.12, d.y - d.len);
      }
      ctx.stroke();
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.vy += 0.25;
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 0.05;
        if (b.life <= 0) {
          bits.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(190,200,215,${(0.7 * b.life).toFixed(2)})`;
        ctx.fillRect(b.x, b.y, 1.6, 1.6);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kind]);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-20 h-full w-full" />;
}

export function MatchRecap({
  data,
  userId,
  partner = null,
  sharePath,
  sharedBy,
}: {
  data: RecapData;
  userId: string;
  /** Lien de partage de cet écran (« /partage/<jeton> ») : bouton « Partager » à la fin */
  sharePath?: string;
  /** Écran partagé (page publique) : pseudo du joueur ; rejoué à chaque visite, sans fermeture */
  sharedBy?: string;
  /** Partenaire (Administration › Partenaires) : logo 3 s après le coup de sifflet, puis en bas des résultats */
  partner?: { name: string; text: string; logo: string; url?: string } | null;
}) {
  const storageKey = `rn-recap:${userId}:${data.key}`;
  const [show, setShow] = useState(false);
  const [t, setT] = useState(0); // horloge de l'animation (ms, par paliers)
  const [closing, setClosing] = useState(false);
  const my = data.my;
  const base = my?.total ?? 0;
  const rows = data.rows;

  // Rennes : victoire / nul / défaite
  const rennes = data.rennesIsHome ? data.home.goals : data.away.goals;
  const opp = data.rennesIsHome ? data.away.goals : data.home.goals;
  const res = rennes > opp ? "win" : rennes < opp ? "loss" : "draw";

  // ─── Chronologie (ms) ───
  const T_INTRO = 200;
  const T_INTRO_OUT = 1300;
  // Publicité du partenaire : 3 s, puis son logo se range en bas de l'écran
  const T_AD = 1500;
  const T_AD_DOCK = T_AD + 3000;
  const AD = partner ? T_AD_DOCK - 1550 + 250 : 0;
  const T_TEAMS = 1550 + AD;
  const T_ROLL = T_TEAMS + 350;
  const goals = [...data.scorers.home.map((g) => ({ side: "home" as const, g })), ...data.scorers.away.map((g) => ({ side: "away" as const, g }))];
  const T_GOALS = T_TEAMS + 1600;
  const T_VERDICT = T_GOALS + 100 + Math.min(goals.length, 8) * 150;
  const T_CARD = T_VERDICT + 500;
  // décompte des points volontairement lent (on a le temps de le suivre)
  const STEP_BASE = 260;
  const STEP_BONUS = 240;
  const T_LEAGUES = T_CARD + 300 + Math.abs(base) * STEP_BASE + 600;
  // chaque ligne : apparition, effet du trésor (+500), puis le rang
  const rowMarks = (() => {
    let cur = T_LEAGUES;
    return rows.map((r) => {
      const appear = cur + 350;
      const fx = appear + 500;
      const gain = r.bonus && r.bonus.points > 0 ? Math.abs(r.points - base) : 0;
      const rank = r.bonus ? fx + (gain ? gain * STEP_BONUS + 400 : 500) : appear + 400;
      cur = rank;
      return { appear, fx, rank };
    });
  })();
  const T_DONE = (rowMarks.length ? rowMarks[rowMarks.length - 1].rank : T_CARD + 1200) + 400;

  useEffect(() => {
    if (!sharedBy) {
      try {
        if (localStorage.getItem(storageKey)) return;
      } catch {
        return;
      }
    }
    let ids: number[] = [];
    const start = () => {
      if (!sharedBy) {
        try {
          localStorage.setItem(storageKey, String(Date.now())); // vue : ne sera plus rejouée sur cet appareil
        } catch {
          return;
        }
      }
      setShow(true);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setT(T_DONE);
        return;
      }
      const marks = new Set<number>([T_INTRO, T_INTRO_OUT, T_TEAMS, T_ROLL, T_VERDICT, T_CARD, T_LEAGUES, T_DONE]);
      if (partner) [T_AD, T_AD_DOCK].forEach((x) => marks.add(x));
      goals.forEach((_, i) => marks.add(T_GOALS + i * 150));
      rowMarks.forEach((m) => [m.appear, m.fx, m.rank].forEach((x) => marks.add(x)));
      ids = [...marks].map((m) => window.setTimeout(() => setT((c) => Math.max(c, m)), m));
    };
    // Écran partenaire en cours : le résultat s'affiche à la fin du chargement
    const splashPending = !!document.querySelector(".partner-splash") && !document.documentElement.hasAttribute("data-splash-seen");
    if (splashPending) window.addEventListener("partner-splash-done", start, { once: true });
    else start();
    return () => {
      window.removeEventListener("partner-splash-done", start);
      ids.forEach(clearTimeout);
    };
  }, [storageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show]);

  if (!show) return null;
  const done = t >= T_DONE;
  function dismiss() {
    if (closing || sharedBy) return; // écran partagé : reste affiché
    setClosing(true);
    window.setTimeout(() => setShow(false), 450);
  }
  const at = (m: number) => t >= m;
  const cat = CAT[data.category];

  const team = (s: RecapData["home"], from: "l" | "r") => (
    <div className={`flex w-[4.75rem] min-w-0 flex-col items-center gap-1 lg:w-[26%] lg:gap-2 ${at(T_TEAMS) ? (from === "l" ? "rr-in-l" : "rr-in-r") : "opacity-0"}`}>
      {s.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.logo} alt="" className="h-12 w-12 object-contain lg:h-24 lg:w-24" />
      ) : (
        <span className="grid h-12 w-12 place-items-center rounded-full bg-neutral-800 font-club text-xl font-black lg:h-24 lg:w-24 lg:text-4xl">{teamAbbr(s.name).slice(0, 1)}</span>
      )}
      <span className="max-w-full truncate font-club text-[15px] font-extrabold uppercase lg:text-2xl">{teamAbbr(s.name)}</span>
    </div>
  );
  const goalLine = (side: "home" | "away") => (
    <div className={`flex min-w-0 flex-col gap-0.5 ${side === "home" ? "items-end text-right" : "items-start text-left"}`}>
      {goals.map((x, i) =>
        x.side === side ? (
          <span key={i} className={`flex items-center gap-1 whitespace-nowrap text-xs text-white/80 lg:text-base ${at(T_GOALS + i * 150) ? "rr-up" : "opacity-0"}`}>
            {side === "away" && <Ball />}
            {x.g}
            {side === "home" && <Ball />}
          </span>
        ) : null,
      )}
    </div>
  );

  const verdict =
    res === "win" ? (
      <span className="rounded-md bg-[#E30613] px-4 py-1 text-white">Victoire !</span>
    ) : res === "draw" ? (
      <span className="rounded-md bg-neutral-300 px-4 py-1 text-neutral-900">Match nul</span>
    ) : (
      <span className="rounded-md border-[3px] border-[#E30613] px-4 py-0.5 text-[#E30613]">Défaite</span>
    );

  // Ligne buteur : nom et statut (aligné avec la ligne du score)
  const scorerName = my?.noScorer ? "Aucun" : my?.scorer ? shortPlayerName(my.scorer.name) : "Non choisi"; // « Q. Merlin »
  const scorerStatus = my?.scorer ? (my.scorerPoints > 0 ? { label: "Trouvé", color: "text-green-400" } : { label: "Raté", color: "text-red-400" }) : null;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Résultat du match"
      onClick={() => done && dismiss()}
      data-shared={sharedBy ? "" : undefined}
      onKeyDown={(e) => done && (e.key === "Enter" || e.key === "Escape" || e.key === " ") && dismiss()}
      tabIndex={-1}
      className={`fixed inset-0 z-[200] overflow-hidden bg-[#0a0a0a] font-club text-white transition-opacity duration-500 ${closing ? "opacity-0" : "opacity-100"} ${
        done && !sharedBy ? "cursor-pointer" : ""
      } ${at(T_VERDICT) && !at(T_VERDICT + 400) ? "rr-shake" : ""}`}
    >
      {/* Faisceau rouge */}
      <div aria-hidden className="rr-sweep pointer-events-none absolute inset-y-0 left-0 w-[45%] bg-[rgba(227,6,19,.35)]" />

      {/* Partager : à la fin (téléphone : en haut à gauche ; ordinateur : en haut à droite, à côté de la croix) */}
      {sharePath && !sharedBy && done && <ShareButton path={sharePath} title={`${data.home.name} ${data.home.goals} - ${data.away.goals} ${data.away.name}`} />}

      {/* Écran partagé : de qui est ce prono */}
      {sharedBy && at(T_TEAMS) && (
        <p className="rr-up fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider ring-1 ring-white/20 lg:text-sm">
          Le prono de {sharedBy}
        </p>
      )}

      {/* Croix « Passer » : seulement une fois les résultats affichés */}
      {at(T_VERDICT) && !sharedBy && (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        aria-label="Passer l’animation"
        className="fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-30 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/30 transition-colors hover:bg-white/20"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      )}

      {/* 1. Coup de sifflet final */}
      {at(T_INTRO) && (
        <div className={`absolute inset-0 z-10 flex flex-col items-center justify-center ${at(T_INTRO_OUT) ? "rr-fadeout" : "rr-slam"}`}>
          <p className="text-2xl font-semibold uppercase tracking-[0.25em] lg:text-5xl">Coup de sifflet final</p>
          <p className="mt-1.5 text-[15px] font-semibold uppercase tracking-[0.2em] text-[#E30613] lg:mt-3 lg:text-2xl">{data.competition}</p>
        </div>
      )}

      {/* Publicité du partenaire : apparaît en grand (3 s), puis se range en bas de l'écran des résultats */}
      {partner && at(T_AD) && (
        <div
          className={`pointer-events-none absolute left-1/2 z-10 flex w-[min(90vw,40rem)] -translate-x-1/2 flex-col items-center transition-all duration-700 ease-[cubic-bezier(.65,0,.35,1)] ${
            at(T_AD_DOCK) ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+1.75rem)] gap-0" : "bottom-1/2 translate-y-1/2 gap-4"
          }`}
        >
          <div className={`relative transition-transform duration-700 ease-[cubic-bezier(.65,0,.35,1)] ${at(T_AD_DOCK) ? "scale-[0.4] lg:scale-[0.32]" : ""} origin-bottom`}>
            {/* Une fois rangé en bas : clic → site du partenaire (sans fermer l'animation) */}
            {partner.url && at(T_AD_DOCK) && (
              <a
                href={partner.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Découvrir ${partner.name || "le partenaire"}`}
                className="pointer-events-auto absolute inset-0 z-10 cursor-pointer rounded-lg"
              />
            )}
            {partner.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partner.logo} alt={partner.name} className="rr-ad-in h-28 w-auto max-w-[85vw] object-contain lg:h-40 lg:max-w-[36rem]" />
            ) : (
              <span className="rr-ad-in block whitespace-nowrap text-5xl font-black uppercase tracking-wide lg:text-7xl">{partner.name}</span>
            )}
          </div>
          {partner.text && (
            <p
              className={`max-w-full truncate text-center text-[clamp(0.8rem,3.8vw,1.5rem)] font-semibold uppercase tracking-wider text-white/80 transition-opacity duration-300 ${
                at(T_AD_DOCK) ? "h-0 opacity-0" : "rr-ad-text"
              }`}
            >
              {partner.text}
            </p>
          )}
        </div>
      )}

      {/* 2 à 5 : le match (gauche sur PC), le prono et les ligues (droite sur PC) */}
      <div
        className={`absolute inset-0 mx-auto flex max-w-6xl flex-col gap-3 overflow-y-auto px-3.5 pt-[calc(max(0.75rem,env(safe-area-inset-top))+2.75rem)] ${partner ? "pb-40 lg:pb-36" : "pb-24 lg:pb-20"} lg:grid lg:grid-cols-2 lg:items-center lg:gap-12 lg:px-10 lg:pt-10 ${
          at(T_TEAMS) ? "" : "invisible"
        }`}
      >
        {/* Le match */}
        <section className="flex flex-col gap-3 lg:gap-6">
          {/* Téléphone : logos resserrés vers le centre (la croix « Passer » reste dégagée) */}
          <div className="flex items-center justify-center gap-2 lg:justify-between lg:gap-0">
            {team(data.home, "l")}
            <div className="flex items-center gap-1.5 text-[62px] font-black leading-none lg:gap-3 lg:text-[140px]" aria-label={`Score final ${data.home.goals} - ${data.away.goals}`}>
              <Reel n={data.home.goals} roll={at(T_ROLL)} />
              <span className="text-[0.5em] text-neutral-500">-</span>
              <Reel n={data.away.goals} roll={at(T_ROLL)} />
            </div>
            {team(data.away, "r")}
          </div>
          {goals.length > 0 && (
            <div className="-mt-1 grid grid-cols-2 gap-x-4 lg:gap-x-8">
              {goalLine("home")}
              {goalLine("away")}
            </div>
          )}
          <div className="flex h-11 justify-center lg:h-20">
            {at(T_VERDICT) && <div className="rr-slam text-[38px] font-black uppercase leading-none tracking-wide lg:text-7xl">{verdict}</div>}
          </div>
        </section>

        {/* Le prono et les ligues */}
        <section className="flex flex-col gap-3 lg:gap-4">
          <div data-rr-surf className={`rounded-2xl border border-neutral-800 bg-[#151515] px-3 py-2.5 lg:px-5 lg:py-4 ${at(T_CARD) ? "rr-up" : "opacity-0"}`}>
            <div className="flex items-baseline justify-between text-xs uppercase tracking-wider text-neutral-500 lg:text-sm">
              <span>{sharedBy ? `Prono de ${sharedBy}` : "Ton prono"}</span>
              <span>Points du match</span>
            </div>
            <div className="mt-1 flex items-center gap-3">
              {/* Trois colonnes alignées : intitulé · score / buteur · statut (même taille pour les deux statuts) */}
              <div className="grid min-w-0 grid-cols-[auto_minmax(0,max-content)_auto] items-center gap-x-2 gap-y-1 uppercase lg:gap-x-3">
                <span className="flex h-7 items-center text-xs tracking-wider text-neutral-500 lg:h-10 lg:text-sm">Score :</span>
                <span className="flex h-7 items-center whitespace-nowrap text-lg font-extrabold lg:h-10 lg:text-2xl">{my?.score ?? "—"}</span>
                <span className={`flex h-7 items-center whitespace-nowrap text-sm font-semibold tracking-wide lg:h-10 lg:text-lg ${cat.color}`}>{cat.label}</span>
                <span className="flex h-7 items-center text-xs tracking-wider text-neutral-500 lg:h-10 lg:text-sm">Buteur :</span>
                <span className="flex h-7 items-center whitespace-nowrap text-lg font-extrabold lg:h-10 lg:text-2xl">{scorerName}</span>
                <span className={`flex h-7 items-center whitespace-nowrap text-sm font-semibold tracking-wide lg:h-10 lg:text-lg ${scorerStatus?.color ?? ""}`}>{scorerStatus?.label ?? ""}</span>
              </div>
              {/* Détail : points du score et points du buteur, en face de chaque ligne */}
              <div className="ml-auto flex shrink-0 flex-col items-end gap-1 text-base font-extrabold tabular-nums leading-none lg:text-2xl">
                <span className={`inline-flex h-7 items-center rounded-md bg-white/10 px-1.5 lg:h-10 lg:px-2 ${ptsColor(my?.scorePoints ?? 0)}`}>
                  <Count from={0} to={my?.scorePoints ?? 0} start={at(T_CARD + 300)} step={STEP_BASE} />
                </span>
                <span className={`inline-flex h-7 items-center rounded-md bg-white/10 px-1.5 lg:h-10 lg:px-2 ${ptsColor(my?.scorerPoints ?? 0)}`}>
                  <Count from={0} to={my?.scorerPoints ?? 0} start={at(T_CARD + 300)} step={STEP_BASE} />
                </span>
              </div>
              <span aria-hidden className="h-[3.75rem] w-px shrink-0 bg-neutral-700 lg:h-[5.25rem]" />
              <span className={`text-[40px] font-black leading-none tabular-nums lg:text-6xl ${at(T_LEAGUES) ? ptsColor(base) : "text-white"}`}>
                <Count from={0} to={base} start={at(T_CARD + 300)} step={STEP_BASE} />
              </span>
            </div>
          </div>

          {rows.length > 0 && (
            <p className={`-mb-1 px-0.5 text-xs uppercase tracking-wider text-neutral-500 lg:text-sm ${at(T_LEAGUES) ? "rr-up" : "opacity-0"}`}>{sharedBy ? "Dans ses ligues" : "Dans tes ligues"}</p>
          )}
          <div className="flex flex-col gap-2 lg:gap-2.5">
            {rows.map((r, i) => {
              const m = rowMarks[i];
              const ok = !!r.bonus && r.bonus.points > 0;
              const moved = r.rank != null && r.rankBefore != null ? r.rankBefore - r.rank : 0;
              return (
                <div
                  key={r.key}
                  data-rr-surf
                  className={`flex h-[52px] items-center gap-2.5 rounded-xl border border-neutral-800 bg-[#151515] px-2.5 lg:h-16 lg:gap-3.5 lg:px-4 ${at(m.appear) ? "rr-up" : "opacity-0"}`}
                >
                  <span className="block h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white lg:h-11 lg:w-11">
                    {r.general ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src="/icon-192.png" alt="" className="h-full w-full object-cover" />
                    ) : (
                      <LeagueAvatar leagueId={r.key} name={r.name} at={r.imageAt} size={44} radius={0} className="!h-full !w-full !ring-0" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 normal-case">
                    <p className={`truncate font-sans font-medium ${r.general ? "text-base lg:text-lg" : "text-sm lg:text-base"}`}>{r.name}</p>
                    {!r.general && (
                      <div className="flex h-5 items-center gap-1.5 lg:h-6">
                        {r.bonus ? (
                          <>
                            <span
                              className={`relative inline-flex items-center gap-1 rounded-full bg-white/10 py-px pl-0.5 pr-2 text-[13px] font-semibold uppercase ${
                                ok ? "text-amber-200" : "text-neutral-500"
                              } ${at(m.fx) ? "rr-glow" : ""}`}
                            >
                              <BonusIcon kind={r.bonus.kind} size={16} />
                              {BONUS_INFO[r.bonus.kind].short}
                              {!ok && <span aria-hidden className={`absolute inset-x-1 top-1/2 h-[1.5px] bg-neutral-400 ${at(m.fx) ? "rr-strike" : "w-0"}`} />}
                            </span>
                            <span className={`text-[13px] font-semibold uppercase ${ok ? "text-yellow-400" : "text-neutral-500"} ${at(m.fx) ? "rr-pulse" : "opacity-0"}`}>
                              {ok ? BONUS_INFO[r.bonus.kind].flash : MISSED[r.bonus.kind]}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-neutral-500">Aucun trésor joué</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="relative w-16 text-right">
                    {ok && at(m.fx) && <span className="rr-fly absolute -top-4 right-0 text-base font-extrabold text-yellow-400">+{r.points - base}</span>}
                    <p className="text-2xl font-black leading-none tabular-nums lg:text-3xl">
                      <Count from={base} to={ok ? r.points : base} start={at(m.fx)} step={STEP_BONUS} />
                    </p>
                    {r.rank != null && (
                      <p
                        className={`text-[13px] font-semibold uppercase lg:text-sm ${moved > 0 ? "text-green-400" : moved < 0 ? "text-red-400" : "text-neutral-400"} ${
                          at(m.rank) ? "rr-up" : "opacity-0"
                        }`}
                      >
                        {ord(r.rank)} {moved > 0 ? `▲${moved}` : moved < 0 ? `▼${-moved}` : "="}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 6. Consigne : l'animation reste ouverte jusqu'au toucher */}
      <div className={`absolute inset-x-[18px] bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-md ${done ? "rr-up" : "opacity-0"}`}>
        {sharedBy ? (
          <a href="/" className="mx-auto block w-fit rounded-full bg-[#E30613] px-5 py-2 text-center text-sm font-bold uppercase tracking-wider text-white hover:bg-[#c00010]">
            Joue toi aussi sur Rouge &amp; Noir
          </a>
        ) : (
          <p className="mt-2 text-center text-xs uppercase tracking-wider text-neutral-500">Touche pour continuer</p>
        )}
      </div>

      {at(T_VERDICT) && <Particles kind={res === "win" ? "conf" : res === "loss" ? "rain" : null} />}
    </div>
  );
  return createPortal(content, document.body);
}

function Ball() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0 text-white/50">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7l4 3-1.5 4.5h-5L8 10z" />
    </svg>
  );
}

/** Partage de l'écran de résultat : feuille de partage du téléphone, sinon lien copié. */
function ShareButton({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async (e: MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}${path}`;
    const text = `Mon prono pour ${title} sur Rouge & Noir`;
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return; // partage annulé
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie ce lien :", url);
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="rr-up fixed left-[max(0.75rem,env(safe-area-inset-left))] top-[max(0.75rem,env(safe-area-inset-top))] z-30 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 pl-2.5 pr-3.5 text-sm font-semibold uppercase tracking-wider text-white ring-1 ring-white/30 transition-colors hover:bg-white/20 lg:left-auto lg:right-[calc(max(0.75rem,env(safe-area-inset-right))+2.75rem)]"
    >
      <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v14" />
      </svg>
      {copied ? "Lien copié !" : "Partager"}
    </button>
  );
}

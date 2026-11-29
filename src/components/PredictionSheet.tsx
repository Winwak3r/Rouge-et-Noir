"use client";

import { useRouter } from "next/navigation";
import { createContext, useActionState, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { savePredictionAction, type PredictionState } from "@/app/actions/predictions";
import { BONUS_INFO, BONUS_KINDS, type BonusKind, type BonusQuotas } from "@/lib/scoring/bonus";
import { BonusIcon } from "./BonusIcon";
import { NO_SCORER, ScorerSelect, type ScorerOption } from "./ScorerSelect";
import { TeamLabel } from "./TeamLabel";
import { PlayerPhoto } from "./PlayerPhoto";
import { teamAbbr } from "@/lib/team-abbr";
import { shortPlayerName } from "@/lib/player-name";
import { Srfc } from "@/components/Srfc";

/** Fermeture de la fiche, fournie par l'accordéon qui l'ouvre. */
export const SheetContext = createContext<{ close: () => void; done?: () => void } | null>(null);

type Side = { name: string; logo: string | null; rennes: boolean; rank?: number | null };

/**
 * Mobile : fiche plein écran d'un match à pronostiquer. En-tête fixe avec le score à saisir,
 * puis trois onglets (Avant-match · Le buteur · Les Trésors du Terroir), et « Enregistrer » toujours en bas.
 */
export function PredictionSheet(props: {
  matchId: string;
  title: string; // « J.10 · dim. 8 nov. 15:00 »
  competitionLogo: string | null;
  home: Side;
  away: Side;
  rennesIsHome: boolean;
  maxGoals: number;
  noScorerBonus: number;
  scorers: ScorerOption[];
  /** Cotes estimées (moyenne des 5 derniers matchs) : les vraies arrivent environ 48 h avant le match */
  oddsEstimated?: boolean;
  lineupPublished: boolean;
  savedScorerOut: string | null;
  initial: { rennesGoals: number; opponentGoals: number; scorerId: string | null; noScorerPick: boolean } | null;
  /** Nombre de chaque trésor par saison (dans chaque ligue) */
  quotas: BonusQuotas;
  /** Mes ligues : un bonus peut s'appliquer à une ou plusieurs d'entre elles */
  leagues: Array<{ id: string; name: string; stock: BonusQuotas; current: { kind: BonusKind } | null }>;
  /** Coupe de France : les Trésors du Terroir ne se jouent pas */
  noBonus?: boolean;
  prematch: ReactNode;
}) {
  const sheet = useContext(SheetContext);
  const router = useRouter();
  const init = props.initial;
  const [state, action, pending] = useActionState<PredictionState, FormData>(savePredictionAction, {});
  const [home, setHome] = useState(init ? String(props.rennesIsHome ? init.rennesGoals : init.opponentGoals) : "");
  const [away, setAway] = useState(init ? String(props.rennesIsHome ? init.opponentGoals : init.rennesGoals) : "");
  const [scorer, setScorer] = useState(init?.scorerId ?? (init?.noScorerPick ? NO_SCORER : ""));
  // Bonus de chaque ligue sur ce match (une trésor au plus par ligue)
  const [perLeague, setPerLeague] = useState<Record<string, BonusKind | "">>(() =>
    Object.fromEntries(props.leagues.map((l) => [l.id, l.current?.kind ?? ""])),
  );
  // Fenêtre « appliquer ce bonus à mes ligues »
  const [popup, setPopup] = useState<BonusKind | null>(null);
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const openPopup = (k: BonusKind) => {
    setDraft(new Set(props.leagues.filter((l) => perLeague[l.id] === k).map((l) => l.id)));
    setPopup(k);
  };
  const applyPopup = () => {
    if (!popup) return;
    setPerLeague((cur) => {
      const next = { ...cur };
      for (const l of props.leagues) {
        if (draft.has(l.id)) next[l.id] = popup;
        else if (next[l.id] === popup) next[l.id] = "";
      }
      return next;
    });
    setPopup(null);
  };

  const [tab, setTab] = useState<"pre" | "bonus" | "scorer">("pre");
  // En-tête réduit dès qu'on fait défiler la fiche (logos, score et noms plus petits).
  // L'en-tête est en position fixe et une cale de hauteur constante réserve sa place : le réduire ne déplace pas
  // le contenu, donc le défilement ne « rebondit » pas entre les deux états.
  useEffect(() => {
    const onTab = (e: Event) => {
      const t = (e as CustomEvent<string>).detail;
      if (t === "pre" || t === "scorer" || t === "bonus") setTab(t);
    };
    window.addEventListener("sheet-tab", onTab);
    return () => window.removeEventListener("sheet-tab", onTab);
  }, []);
  // La zone de contenu défile seule, sous l'en-tête : réduire l'en-tête ne déplace pas le contenu (pas de va-et-vient)
  const bodyRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [progress, setProgress] = useState(0);
  const SHRINK = 140; // px de défilement pour passer de l'en-tête complet à la barre épinglée
  const topRef = useRef<HTMLDivElement>(null);
  const [topPad, setTopPad] = useState(0);
  const progressRef = useRef(0);
  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const measure = () => {
      // la marge suit l'en-tête complet uniquement : pendant la réduction, elle ne bouge pas
      if (progressRef.current === 0) setTopPad(el.getBoundingClientRect().height);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const scroller = bodyRef.current;
    if (!scroller) return;
    scroller.style.overflowAnchor = "none";
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = scroller.scrollTop;
        // Tailles réduites au fil du défilement ; la disposition (noms en sigles…) bascule vers la fin,
        // avec une marge pour ne pas osciller autour du seuil
        const p = Math.min(1, Math.max(0, y / SHRINK));
        progressRef.current = p;
        setProgress(p);
        setCompact((c) => (c ? p > 0.6 : p > 0.85));
      });
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Enregistré : la fiche se ferme et la page se met à jour
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (state.success) {
      if (sheet?.done) sheet.done();
      else {
        router.refresh();
        sheet?.close();
      }
    }
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const goals = Array.from({ length: props.maxGoals + 1 }, (_, i) => i);
  const half = (home === "") !== (away === "");
  const chosen = props.scorers.find((p) => p.id === scorer);
  // 0 but pour Rennes : « Aucun buteur rennais » d'office ; au moins un but : un buteur à choisir (plus d'« Aucun buteur »)
  const rennesZero = (props.rennesIsHome ? home : away) === "0";
  useEffect(() => {
    if (rennesZero) {
      if (scorer !== NO_SCORER) setScorer(NO_SCORER);
      setPerLeague((cur) => Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v === "CREPE_FLAMBEE" ? "" : v])));
    } else if (scorer === NO_SCORER) setScorer("");
  }, [rennesZero]); // eslint-disable-line react-hooks/exhaustive-deps
  // Rennes encaisse au moins un but selon le pronostic : pas de clean sheet, les Menhirs sont retirés
  const rennesConcedes = Number((props.rennesIsHome ? away : home) || 0) > 0;
  useEffect(() => {
    if (!rennesConcedes) return;
    setPerLeague((cur) => Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v === "MENHIRS" ? "" : v])));
  }, [rennesConcedes]);

  const lastName = (full: string) => full.trim().split(/\s+/).slice(1).join(" ") || full;
  const appliedBonuses = props.leagues
    .filter((l) => perLeague[l.id])
    .map((l) => ({ id: l.id, name: l.name, kind: perLeague[l.id] as BonusKind }));
  const scoreBox = (value: string, set: (v: string) => void, name: string, label: string) => (
    <label className="relative block">
      <span className="sr-only">Buts {label}</span>
      <select
        name={name}
        value={value}
        onChange={(e) => set(e.target.value)}
        className="sheet-box cursor-pointer appearance-none border-2 border-neutral-300 bg-neutral-50 text-center font-club font-semibold text-noir transition-colors hover:border-rouge hover:bg-neutral-100 focus:border-rouge focus:outline-none"
        style={{ textAlignLast: "center" }}
      >
        <option value="">–</option>
        {goals.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
      {name === "rennesGoals" && (chosen || scorer === NO_SCORER) && (
        // Vignette du buteur dans le coin bas (droite si Rennes joue à l'extérieur, gauche à domicile) ;
        // son nom (sans le prénom) après la vignette à l'extérieur, avant à domicile — masqué une fois l'en-tête réduit
        <>
          <span className={`pointer-events-none absolute -bottom-2 ${props.rennesIsHome ? "-left-2" : "-right-2"}`}>
            <PlayerPhoto
              name={chosen ? chosen.name : "Aucun buteur rennais"}
              url={chosen ? (chosen.photo ?? null) : "/brand/aucun-buteur.png"}
              size={compact ? 20 : 28}
              className="ring-2 ring-[var(--header-bg)]"
            />
          </span>
          {!compact && (
            <span
              className={`pointer-events-none absolute -bottom-2 hidden h-7 items-center gap-1.5 sm:flex ${
                props.rennesIsHome ? "right-full mr-4 flex-row-reverse" : "left-full ml-4"
              }`}
            >
              <span className="max-w-[7rem] truncate rounded bg-[var(--header-bg)] px-1 text-xs font-semibold text-noir">
                {chosen ? shortPlayerName(chosen.name) : "Aucun buteur"}
              </span>
            </span>
          )}

        </>
      )}
      {name === "rennesGoals" && !compact && appliedBonuses.length > 0 && (
        // Mobile : les trésors en dessous du buteur, une par ligne (icône + ligue, 20 caractères au plus)
        <span
          className={`pointer-events-none absolute top-full flex flex-col gap-1 sm:hidden ${chosen || scorer === NO_SCORER ? "mt-4" : "mt-1.5"} ${
            props.rennesIsHome ? "right-0 items-end" : "left-0 items-start"
          }`}
        >
          {appliedBonuses.slice(0, 3).map((b) => (
            <span
              key={b.id}
              className={`flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold leading-tight text-neutral-600 ${props.rennesIsHome ? "flex-row-reverse" : ""}`}
            >
              <BonusIcon kind={b.kind} size={18} />
              {b.name.length > 20 ? `${b.name.slice(0, 20)}…` : b.name}
            </span>
          ))}
        </span>
      )}
      {name === "rennesGoals" && !compact && appliedBonuses.length > 0 && (
        // Ordinateur : la 1re trésor juste au-dessus du nom du buteur, les suivantes empilées au-dessus
        // (icône + ligue, 20 caractères au plus, 3 au maximum)
        <span
          className={`pointer-events-none absolute bottom-7 hidden flex-col-reverse gap-0.5 sm:flex ${
            props.rennesIsHome ? "right-full mr-4 items-end" : "left-full ml-4 items-start"
          }`}
        >
          {appliedBonuses.slice(0, 3).map((b) => (
            <span key={b.id} className="flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold leading-tight text-neutral-600">
              <BonusIcon kind={b.kind} size={16} />
              {b.name.length > 20 ? `${b.name.slice(0, 20)}…` : b.name}
            </span>
          ))}
        </span>
      )}
    </label>
  );
  const team = (t: Side, side: "home" | "away") => {
    const logo = t.logo ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={t.logo} alt="" className="sheet-logo shrink-0 object-contain" />
    ) : (
      <span className="sheet-logo" />
    );
    const name = compact ? (
      <span className="font-display text-lg font-bold uppercase">{teamAbbr(t.name)}</span>
    ) : (
      <TeamLabel name={t.name} rennes={t.rennes} className="max-w-full truncate font-display text-lg font-bold uppercase" />
    );
    // Classement de l'équipe, dans un macaron gris clair, à l'extérieur du logo (aussi dans l'en-tête réduit)
    const rank =
      t.rank ? (
        <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-neutral-600 ring-1 ring-neutral-200">
          {t.rank === 1 ? "1er" : `${t.rank}e`}
        </span>
      ) : null;
    return (
      <div
        className={`flex min-w-0 items-center gap-1.5 transition-all duration-500 ease-in-out ${
          compact ? (side === "home" ? "flex-row justify-end" : "flex-row-reverse justify-end") : "flex-col gap-0.5"
        }`}
      >
        {compact ? (
          <>
            {rank}
            {name}
            {logo}
          </>
        ) : (
          <>
            <span className={`flex items-center gap-2 ${side === "home" ? "" : "flex-row-reverse"}`}>
              {rank}
              {logo}
            </span>
            {name}
          </>
        )}
      </div>
    );
  };

  const TABS = [
    ["pre", "Avant-match"],
    ["scorer", "Le buteur"],
    ["bonus", "Les Trésors du Terroir"],
  ] as const;

  return (
    <form action={action} className="relative flex h-full min-h-0 flex-col">
      <input type="hidden" name="matchId" value={props.matchId} />
      {!props.noBonus && (
        <>
          <input type="hidden" name="bonusLeagues" value={props.leagues.map((l) => l.id).join(",")} />
          {props.leagues.map((l) => (
            <input key={l.id} type="hidden" name={`bonus_${l.id}`} value={perLeague[l.id] ?? ""} />
          ))}
        </>
      )}
      <input type="hidden" name="scorerId" value={scorer} />


      {/* En-tête fixe : retour, journée, équipes et score à saisir */}
      {/* En-tête et onglets posés par-dessus la zone qui défile : leur réduction ne change jamais la hauteur
          de défilement (sinon le navigateur recale le défilement et l'animation se répète) */}
      <div ref={topRef} className="absolute inset-x-0 top-0 z-10">
      <div className="sheet-head w-full bg-[var(--header-bg)] shadow-sm" style={{ "--p": progress } as CSSProperties}>
      {/* Mobile : place réservée sous les cases pour les trésors affichées sous le buteur */}
      <div
        className={`mx-auto w-full max-w-5xl px-3 pb-3 pt-[calc(env(safe-area-inset-top)+0.5rem)] ${
          !compact && appliedBonuses.length > 0 ? ["", "max-sm:pb-10", "max-sm:pb-14", "max-sm:pb-[4.5rem]"][Math.min(3, appliedBonuses.length)] : ""
        }`}
      >
        <div className="relative flex min-h-9 items-center justify-center">
          <button type="button" onClick={() => sheet?.close()} aria-label="Retour" className="absolute left-0 grid h-9 w-9 place-items-center rounded-full hover:bg-neutral-100">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <p
            className="flex items-center gap-1.5 overflow-hidden text-sm font-semibold text-neutral-600"
            style={{ maxHeight: `${Math.round(32 * (1 - Math.min(1, progress * 1.4)))}px`, opacity: 1 - Math.min(1, progress * 1.6) }}
          >
            {props.competitionLogo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={props.competitionLogo} alt="" className="h-5 w-5 rounded bg-white object-contain p-px" />
            )}
            {props.title}
          </p>
        </div>
        <div
          data-tour="sheet-score"
          className={`grid grid-cols-[1fr_auto_1fr] items-center transition-all duration-500 ease-in-out ${compact ? "-mt-10 gap-1 pl-9 sm:gap-2" : "mt-2 gap-2"}`}
        >
          {team(props.home, "home")}
          <div className={`flex items-center ${compact ? "gap-1 sm:gap-2" : "gap-2"}`}>
            {scoreBox(home, setHome, props.rennesIsHome ? "rennesGoals" : "opponentGoals", props.home.name)}
            <span className="font-display text-2xl font-bold text-neutral-400">–</span>
            {scoreBox(away, setAway, props.rennesIsHome ? "opponentGoals" : "rennesGoals", props.away.name)}
          </div>
          {team(props.away, "away")}
        </div>
        {half && <p className="mt-1 text-center text-xs text-orange-700">Choisis un score pour les deux équipes.</p>}
      </div>

      </div>

      <div className="mx-auto w-full max-w-5xl shrink-0">
      {/* Onglets */}
      {/* Trois onglets de même largeur, sans arrondi, qui remplissent toute la bande ; police adaptée à l'écran */}
      <div role="tablist" className="grid grid-cols-3 divide-x divide-neutral-200 border-y border-neutral-200">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            style={{ fontSize: "clamp(11px, 3.3vw, 15px)" }}
            className={`flex min-h-12 items-center justify-center px-2 py-1.5 text-center font-bold leading-tight transition-colors ${
              tab === k ? "bg-rouge text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      </div>
      </div>
      {/* Marge fixe = hauteur de l'en-tête complet : le contenu commence sous l'en-tête */}
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto [overflow-anchor:none]" style={{ paddingTop: topPad }}>
        <div data-tour="sheet-body" className="mx-auto w-full max-w-5xl px-3 py-4">
        {tab === "pre" && <div>{props.prematch}</div>}

        {tab === "bonus" && props.noBonus && (
          <div className="space-y-2">
            <h4 className="font-display text-xl font-bold uppercase tracking-wide text-rouge sm:text-2xl">Les bonus</h4>
            <p className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700">
              Pas de trésor en Coupe de France : les Trésors du Terroir se jouent uniquement en Ligue 1 et en Europa League.
            </p>
          </div>
        )}
        {tab === "bonus" &&
          !props.noBonus &&
          (props.leagues.length ? (
            <div className="space-y-3">
              <h4 className="font-display text-xl font-bold uppercase tracking-wide text-rouge sm:text-2xl">Les bonus</h4>
              <p className="text-sm text-neutral-600">Facultatif · un trésor par match et par ligue.</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BONUS_KINDS.map((k) => {
                const applied = props.leagues.filter((l) => perLeague[l.id] === k);
                const needsScorer = k === "CREPE_FLAMBEE" && (scorer === "" || scorer === NO_SCORER);
                const needsCleanSheet = k === "MENHIRS" && rennesConcedes;
                const blocked = (needsScorer || needsCleanSheet) && applied.length === 0;
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={blocked}
                    onClick={() => openPopup(k)}
                    className={`bonus-card flex h-full w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors enabled:hover:border-rouge disabled:cursor-not-allowed ${
                      applied.length ? "!border-rouge" : ""
                    }`}
                  >
                    {/* Bonus indisponible : seuls l'icône, le titre et la description sont grisés */}
                    <span className={`shrink-0 ${blocked ? "opacity-40" : ""}`}>
                      <BonusIcon kind={k} size={48} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block font-bold ${blocked ? "opacity-40" : ""}`}>{BONUS_INFO[k].name}</span>
                      <span className={`bonus-card-muted block text-xs ${blocked ? "opacity-40" : ""}`}>{BONUS_INFO[k].effect}</span>
                      {needsScorer && <span className="bonus-card-warn">Choisis d’abord un buteur (onglet « Le buteur »)</span>}
                      {needsCleanSheet && (
                        <span className="bonus-card-warn">
                          Ton prono prévoit que le <span className="max-sm:hidden">Stade Rennais F.C.</span>
                          <span className="sm:hidden">SRFC</span> encaisse un but ; pas de clean sheet possible.
                        </span>
                      )}
                      {applied.length > 0 && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {applied.map((l) => (
                            <span key={l.id} className="rounded-full bg-rouge px-2 py-0.5 text-[11px] font-semibold text-white">
                              ✓ {l.name}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
              </div>

            </div>
          ) : (
            <p className="text-sm text-neutral-600">Rejoins ou crée une ligue pour jouer les Trésors du Terroir.</p>
          ))}

        {tab === "scorer" && (
          <div className="space-y-2">
            <h4 className="font-display text-xl font-bold uppercase tracking-wide text-rouge sm:text-2xl">Buteur rennais</h4>
            {props.oddsEstimated && (
              // jaune d'avertissement et texte brun foncé, identiques dans les deux thèmes
              <p className="rounded-lg border px-3 py-2 text-xs" style={{ backgroundColor: "#FDE047", color: "#3B2600", borderColor: "#EAB308" }}>
                <strong>Points estimés</strong> (moyenne des 5 derniers matchs). Les vrais points arrivent environ 48 h avant le match et
                remplacent ceux-ci : les points de ton buteur pourront changer.
              </p>
            )}
            {scorer === NO_SCORER && (
              <div className="flex items-center gap-4 rounded-2xl bg-[var(--color-surface)] p-3 ring-1 ring-neutral-200">
                <PlayerPhoto name="Aucun buteur rennais" url="/brand/aucun-buteur.png" size={96} shape="card" number={null} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">Automatique (0 but rennais)</p>
                  <p className="font-display text-2xl font-bold leading-tight">Aucun buteur rennais</p>
                  <p className="font-bold text-green-700">
                    +{props.noScorerBonus} pt{props.noScorerBonus > 1 ? "s" : ""} si aucun Rennais ne marque
                  </p>
                </div>
              </div>
            )}
            {chosen && (
              <div className="flex items-center gap-4 rounded-2xl bg-[var(--color-surface)] p-3 ring-1 ring-neutral-200">
                <PlayerPhoto name={chosen.name} url={chosen.photo ?? null} size={96} shape="card" number={chosen.number ?? null} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-500">Mon buteur</p>
                  <p className="font-display text-2xl font-bold leading-tight">{chosen.name}</p>
                  <p className="font-bold text-green-700">
                    +{chosen.bonus} pt{chosen.bonus > 1 ? "s" : ""} s’il marque
                  </p>
                </div>
              </div>
            )}
            <span id={`${props.matchId}-m-scorer`} className="label">
              Buteur rennais
            </span>
            {rennesZero ? (
              <p className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700">
                Tu as pronostiqué <strong>0 but</strong> pour le <Srfc /> : ton pari est automatiquement « Aucun buteur rennais ».
                Pour choisir un buteur, pronostique au moins un but rennais.
              </p>
            ) : (
              <ScorerSelect
                name="scorerIdView"
                value={scorer}
                onChange={setScorer}
                scorers={props.scorers}
                noScorerBonus={0}
                labelledBy={`${props.matchId}-m-scorer`}
                lineupPublished={props.lineupPublished}
              />
            )}
            <p className="text-xs text-neutral-500">
              {scorer === NO_SCORER
                ? ""
                : chosen
                  ? `+${chosen.bonus} point${chosen.bonus > 1 ? "s" : ""} s’il marque (points figés au coup d’envoi).`
                  : "Plus un buteur est improbable, plus il rapporte de points."}
            </p>
            {props.savedScorerOut && scorer === (init?.scorerId ?? "") && (
              <p role="alert" className="rounded-lg border border-red-300 bg-red-100 px-3 py-2 text-xs text-red-800">
                ⚠️ {props.savedScorerOut} ne figure pas sur la feuille de match. Choisis un autre buteur.
              </p>
            )}
          </div>
        )}
      </div>

      </div>
      {popup && (
        <div className="absolute inset-0 z-30 flex items-end bg-black/50" onClick={() => setPopup(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={BONUS_INFO[popup].name}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-5xl space-y-3 rounded-t-3xl bg-surface p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <BonusIcon kind={popup} size={48} />
              <div>
                <p className="font-bold">{BONUS_INFO[popup].name}</p>
                <p className="text-xs text-neutral-600">{BONUS_INFO[popup].effect}</p>
              </div>
            </div>
            <p className="text-xs italic text-neutral-500">« {BONUS_INFO[popup].tagline} »</p>
            <p className="text-sm font-semibold">Dans quelles ligues ?</p>
            <ul className="space-y-2">
              {props.leagues.map((l) => {
                const other = perLeague[l.id] && perLeague[l.id] !== popup ? (perLeague[l.id] as BonusKind) : null;
                const empty = l.stock[popup] <= 0 && perLeague[l.id] !== popup;
                const checked = draft.has(l.id);
                return (
                  <li key={l.id}>
                    <label
                      className={`flex items-center gap-3 rounded-xl border p-3 ${empty ? "cursor-not-allowed border-neutral-200 bg-neutral-100 opacity-60" : checked ? "border-rouge bg-rouge/10" : "border-neutral-200"}`}
                    >
                      <input
                        type="checkbox"
                        disabled={empty}
                        checked={checked}
                        onChange={(e) =>
                          setDraft((d) => {
                            const n = new Set(d);
                            if (e.target.checked) n.add(l.id);
                            else n.delete(l.id);
                            return n;
                          })
                        }
                        className="h-5 w-5 accent-[#e1001a]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-semibold">{l.name}</span>
                          <span
                            title="Trésors restants cette saison dans cette ligue"
                            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${l.stock[popup] > 0 ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-500"}`}
                          >
                            {l.stock[popup]}/{props.quotas[popup]}
                          </span>
                        </span>
                        {empty ? (
                          <span className="block text-xs font-semibold text-neutral-500">⛔ Plus de bonus disponible</span>
                        ) : other && checked ? (
                          <span className="block text-xs text-orange-700">Remplacera « {BONUS_INFO[other].name} »</span>
                        ) : other ? (
                          <span className="block text-xs text-neutral-500">Déjà : {BONUS_INFO[other].name}</span>
                        ) : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPopup(null)} className="rounded-xl border border-neutral-300 px-4 py-3 text-sm font-semibold">
                Annuler
              </button>
              <button type="button" onClick={applyPopup} className="flex-1 rounded-xl bg-rouge py-3 text-sm font-bold text-white">
                Appliquer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barre d'enregistrement, toujours visible */}
      <div className="mx-auto w-full max-w-5xl shrink-0 border-t border-neutral-200 bg-[var(--header-bg)] px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
        {state.success && !pending && (
          <p role="status" className="mx-auto mb-2 max-w-5xl text-sm font-semibold text-green-700">
            ✓ Pronostic enregistré
          </p>
        )}
        {state.error && (
          <p role="alert" className="mx-auto mb-2 max-w-5xl text-sm font-medium text-red-700">
            {state.error}
          </p>
        )}
        <div className="mx-auto flex max-w-5xl gap-2">
          {init && (
            <button
              type="submit"
              name="clearPrediction"
              value="1"
              disabled={pending}
              onClick={() => {
                setHome("");
                setAway("");
                setScorer("");
                setPerLeague({});
              }}
              className="rounded-xl border border-neutral-300 px-3 py-3 text-sm font-semibold"
            >
              Réinitialiser
            </button>
          )}
          <button
            type="submit"
            disabled={pending || half || (home === "" && !init)}
            className="flex-1 rounded-xl bg-rouge py-3 text-base font-bold text-white disabled:opacity-40"
          >
            {pending ? "Enregistrement…" : "Enregistrer mon pronostic"}
          </button>
        </div>
      </div>
    </form>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { completeTutorialAction } from "@/app/actions/auth";
import { onPageScroll } from "@/lib/page-scroll";
import { isPictureUrl, type Prize } from "@/lib/prizes";
import { TriskellIcon } from "./TriskellIcon";

interface Step {
  group: number; // numéro d'étape affiché (1 à 8)
  page: "home" | "match"; // accueil, ou page du prochain match à pronostiquer
  tab?: "pre" | "scorer" | "bonus"; // onglet à ouvrir sur la page du match
  target: string; // repère (attribut data-tour) de l'élément à montrer sur ordinateur
  mobileTarget?: string; // … et sur mobile, s'il est différent
  title: string;
  mobileTitle?: string; // titre sur mobile, s'il est différent
  text: string;
  mobileText?: string;
  /** Barème affiché sous le texte (étape « Les règles ») */
  scale?: boolean;
  /** Visuel sous le texte : la boutique des Triskells, ou les cadeaux du podium du Général R&N */
  visual?: "shop" | "prizes";
  /** Pop-up : si l'élément n'est pas à l'écran, la bulle s'affiche au centre au lieu de sauter l'étape */
  popup?: boolean;
}

const GROUPS = 8;
const STEPS: Step[] = [
  {
    group: 1,
    page: "home",
    target: "calendar",
    mobileTarget: "calendar-nav", // mobile : le bouton central « Pronos » du menu du bas
    title: "Le calendrier",
    mobileTitle: "Calendrier des pronos",
    text: "La page d’accueil de Rouge & Noir. Accède au calendrier et aux résultats des matchs du Stade Rennais : Ligue 1, coupe d’Europe (si qualifié) et Coupe de France. Le match en direct et le prochain match du club s’affichent en tête.",
  },
  {
    group: 2,
    page: "home",
    target: "next-match",
    title: "Les pronostics",
    text: "Ouvre un match du calendrier pour connaître les stats de la rencontre, pronostiquer le score, et un buteur rennais : plus il est improbable, plus il rapporte ! Et pour pimenter le tout, joue les Trésors du Terroir ! 🗿🔥",
  },
  {
    group: 3,
    page: "home",
    target: "leagues",
    title: "Mes Ligues",
    text: "Le classement de chacune de tes ligues, leurs infos et tes Trésors du Terroir restants. Crée une ligue, rejoins-en une avec un code, gère les tiennes et invite tes amis.",
  },
  {
    group: 4,
    page: "home",
    target: "user-menu",
    title: "Ton compte",
    text: "Photo de profil, mot de passe, notifications, déconnexion… Tu peux tout gérer depuis cet espace.",
  },
  {
    group: 5,
    page: "home",
    target: "standings",
    title: "La zone mixte",
    text: "Toute l’actualité du Stade Rennais FC : les infos, les classements officiels, les transferts, et plus encore (effectif, féminines, Bouge !, boutique et billetterie).",
  },
  {
    group: 6,
    page: "home",
    target: "rules",
    title: "Les règles du jeu",
    text: "Tout le fonctionnement du jeu y est expliqué. Pour le score, voici ce que rapporte chaque pronostic :",
    scale: true,
  },
  {
    group: 7,
    page: "home",
    target: "triskells", // compteur de Triskells de l'en-tête (historique et boutique)
    title: "Mes Triskells",
    text: "Tes pronostics et ta fidélité sont récompensés.",
    visual: "shop",
    popup: true,
  },
  {
    group: 8,
    page: "home",
    target: "leagues", // retour sur la tuile Mes Ligues
    title: "Des cadeaux",
    text: "Tes bons pronostics sont récompensés.",
    visual: "prizes",
    popup: true,
  },
];

const MEDAL: Record<number, string> = { 1: "#C9A24A", 2: "#B6BCC4", 3: "#A86B45" };

/** Étape « Mes Triskells » : gagner des Triskells, puis les échanger dans la boutique */
function ShopVisual() {
  const chip = "flex flex-col items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-2 text-center text-[11px] font-semibold leading-tight text-neutral-700";
  return (
    <div className="mt-3 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5" aria-hidden>
      <span className={chip}>
        <span className="text-lg leading-none">🎯</span>
        Tes pronos
      </span>
      <span className="text-neutral-400">+</span>
      <span className={chip}>
        <span className="text-lg leading-none">📅</span>
        Ta fidélité
      </span>
      <span className="text-neutral-400">→</span>
      <span className={`${chip} border-rouge/40 bg-rouge/5 text-rouge`}>
        <TriskellIcon size={20} />
        La Boutique
      </span>
    </div>
  );
}

/** Étape « Des cadeaux » : exemple du podium du Général R&N avec les lots des partenaires */
function PrizesVisual({ prizes }: { prizes: Prize[] }) {
  const podium = [
    { rank: 2, name: "Kévin", color: "#16a34a", h: "h-10" },
    { rank: 1, name: "Jérémy", color: "#e1001a", h: "h-14" },
    { rank: 3, name: "Maëlle", color: "#a855f7", h: "h-7" },
  ] as const;
  return (
    <div className="mt-3 rounded-xl border border-neutral-200 bg-neutral-50 p-2.5" aria-label="Exemple : le podium du Général R&N et ses cadeaux">
      <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-wide text-neutral-500">Général R&amp;N</p>
      <div className="grid grid-cols-3 items-end gap-2">
        {podium.map((p) => {
          const prize = prizes.find((x) => x.rank === p.rank);
          const pic = prize?.picture || "🎁";
          return (
            <div key={p.rank} className="flex min-w-0 flex-col items-center">
              <span className="mb-1 block w-full overflow-hidden rounded-lg border-2 bg-white" style={{ borderColor: MEDAL[p.rank] }}>
                <span className="grid h-11 place-items-center">
                  {isPictureUrl(pic) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pic} alt="" className="h-full w-full object-contain p-1" />
                  ) : (
                    <span className="text-2xl">{pic}</span>
                  )}
                </span>
                <span className="block truncate border-t border-neutral-100 px-1 py-0.5 text-center text-[9px] font-semibold text-neutral-600">
                  {prize?.partner || "Un partenaire"}
                </span>
              </span>
              <span className="grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: p.color }}>
                {p.name[0]}
              </span>
              <span className="mt-0.5 max-w-full truncate text-xs font-bold text-neutral-900">{p.name}</span>
              <span
                className={`mt-1 grid w-full place-items-center rounded-t-md font-display text-base font-bold text-white ${p.h}`}
                style={{ backgroundColor: MEDAL[p.rank] }}
              >
                {p.rank === 1 ? "1er" : `${p.rank}e`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const isMobile = () => typeof window !== "undefined" && !window.matchMedia("(min-width: 640px)").matches;
const titleOf = (s: Step) => (isMobile() && s.mobileTitle ? s.mobileTitle : s.title);
const targetOf = (s: Step) => (isMobile() && s.mobileTarget ? s.mobileTarget : s.target);
// Ordinateur : « Stade Rennais F.C. »
const textOf = (s: Step) =>
  isMobile() ? (s.mobileText ?? s.text) : s.text.replace(/Stade Rennais(?: F\.?C\.?)?/g, "Stade Rennais F.C.");

/** Premier élément visible portant ce repère (certains existent en double : en-tête et barre du bas). */
const findTarget = (t: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${t}"]`)].find((el) => el.getClientRects().length > 0) ?? null;

const PAD = 6; // marge autour de l'élément éclairé
const GAP = 14; // distance entre l'élément et la bulle

type Box = { top: number; left: number; width: number; height: number };

/**
 * Visite guidée en 8 étapes : l'élément décrit reste éclairé, le reste de l'écran est grisé,
 * une bulle munie d'une flèche le désigne. Affichée une fois, sur l'accueil.
 * `waitForEvent` : attendre qu'une autre fenêtre (bienvenue dans la ligue) soit fermée.
 */
export interface TutorialPoints {
  exact: number;
  goalDiff: number;
  outcome: number;
  wrong: number;
  missing: number;
}

const fmt = (n: number) => `${n > 0 ? "+" : ""}${n} point${Math.abs(n) > 1 ? "s" : ""}`;

export function Tutorial({ waitForEvent, points, prizes = [] }: { waitForEvent?: string; points: TutorialPoints; prizes?: Prize[] }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(!waitForEvent);
  const [steps, setSteps] = useState<Step[]>([]);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [open, setOpen] = useState(true);
  const bubble = useRef<HTMLDivElement>(null);
  const [bubbleH, setBubbleH] = useState(160);

  useEffect(() => {
    if (!waitForEvent) return;
    const go = () => setReady(true);
    window.addEventListener(waitForEvent, go);
    return () => window.removeEventListener(waitForEvent, go);
  }, [waitForEvent]);

  // Étapes retenues : celles de la page du match seulement s'il y a un match à pronostiquer
  useEffect(() => {
    if (!ready) return;
    setSteps(STEPS);
  }, [ready]);

  const step = steps[index];
  // Toutes les étapes passées (dernières introuvables) : visite terminée
  useEffect(() => {
    if (steps.length && index >= steps.length) {
      setOpen(false);
      window.dispatchEvent(new Event("tutorial-closed"));
      void completeTutorialAction();
    }
  }, [index, steps.length]);
  const where = step ? "/" : null;
  const onPage = Boolean(where && pathname === where);

  // Aller sur la bonne page (accueil ou page du match), ouvrir l'onglet voulu, puis attendre que l'élément
  // apparaisse ; s'il n'apparaît pas (bouton absent sur cet écran), on passe à l'étape suivante.
  const [found, setFound] = useState(false);
  const [centered, setCentered] = useState(false); // pop-up sans élément à éclairer : bulle au centre
  useEffect(() => {
    if (!step || !where) return;
    setFound(false);
    setCentered(false);
    setBox(null);
    if (pathname !== where) return; // visite guidée seulement sur l'accueil
    let tries = 0;
    const id = setInterval(() => {
      if (findTarget(targetOf(step))) {
        clearInterval(id);
        setFound(true);
      } else if (++tries > 25) {
        clearInterval(id);
        if (step.popup) {
          setCentered(true);
          setFound(true);
        } else setIndex((i) => i + 1);
      }
    }, 160);
    return () => clearInterval(id);
  }, [step, where, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const measure = useCallback(() => {
    if (!step) return;
    const el = findTarget(targetOf(step));
    if (!el) return;
    // Union de l'élément et de ses enfants : le bouton rond du calendrier dépasse de son lien
    const rects = [el, ...el.querySelectorAll<HTMLElement>("*")].map((x) => x.getBoundingClientRect()).filter((x) => x.width && x.height);
    const r = {
      top: Math.min(...rects.map((x) => x.top)),
      left: Math.min(...rects.map((x) => x.left)),
      bottom: Math.max(...rects.map((x) => x.bottom)),
      right: Math.max(...rects.map((x) => x.right)),
      get width() {
        return this.right - this.left;
      },
      get height() {
        return this.bottom - this.top;
      },
    };
    const pad = el.closest("nav") ? 10 : PAD; // barre du bas : marge plus large autour du bouton
    // un élément très haut (calendrier) : on n'éclaire que le haut, visible à l'écran
    const height = Math.min(r.height, window.innerHeight * 0.45);
    setBox({ top: r.top - pad, left: r.left - pad, width: r.width + 2 * pad, height: height + 2 * pad });
  }, [step]);

  // Amener l'élément à l'écran, puis le mesurer (et suivre défilement / redimensionnement)
  useEffect(() => {
    if (!step || !found || centered) return;
    const el = findTarget(targetOf(step));
    // éléments de la barre du bas ou de l'en-tête : toujours visibles, inutile de faire défiler
    if (el && !el.closest("nav, header")) el.scrollIntoView({ block: "center", behavior: "smooth" });
    const t = setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    const offScroll = onPageScroll(measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      offScroll();
    };
  }, [step, measure, found, centered]);

  useLayoutEffect(() => {
    if (bubble.current) setBubbleH(bubble.current.offsetHeight);
  }, [box, index, centered]);

  const finish = () => {
    setOpen(false);
    // fenêtre suivante (sans ligue : rejoindre ou créer une ligue)
    window.dispatchEvent(new Event("tutorial-closed"));
    void completeTutorialAction();
  };

  if (!open || !ready || !onPage || !found || !step || (!box && !centered)) return null;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
  const vh = typeof window !== "undefined" ? window.innerHeight : 768;
  const width = Math.min(340, vw - 24);
  // Pop-up sans élément à éclairer : au centre de l'écran, sans flèche
  const b = box ?? { top: vh / 2, left: vw / 2, width: 0, height: 0 };
  const below = b.top + b.height + GAP + bubbleH < vh - 8 || b.top < bubbleH + GAP + 8;
  // la bulle reste toujours entièrement à l'écran (boutons Passer / Suivant accessibles)
  const top = centered
    ? Math.max(8, (vh - bubbleH) / 2)
    : Math.max(8, Math.min(below ? b.top + b.height + GAP : b.top - GAP - bubbleH, vh - bubbleH - 8));
  const centerX = b.left + b.width / 2;
  const left = Math.min(Math.max(12, centerX - width / 2), vw - width - 12);
  const arrowX = Math.min(Math.max(18, centerX - left), width - 18); // la flèche vise le centre de l'élément
  const last = index === steps.length - 1;
  const groups = Math.min(GROUPS, Math.max(...steps.map((x) => x.group)));

  // Rendu directement dans <body> : rendu dans l'en-tête (sticky, z-30), le didacticiel passait sous le menu du bas (z-40)
  return createPortal(
    <div className="fixed inset-0 z-[120]" role="dialog" aria-modal="true" aria-label={`Didacticiel, étape ${step.group} sur ${groups} : ${titleOf(step)}`}>
      {/* Fond grisé avec une « fenêtre » sur l'élément décrit */}
      {centered || !box ? (
        <div aria-hidden className="absolute inset-0 bg-black/55" />
      ) : (
      <div
        aria-hidden
        className="pointer-events-none absolute rounded-xl ring-2 ring-white transition-all duration-300 ease-out motion-reduce:transition-none"
        style={{ top: box.top, left: box.left, width: box.width, height: box.height, boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)" }}
      />
      )}
      {/* La bulle et sa flèche */}
      <div
        ref={bubble}
        className="absolute rounded-xl border border-neutral-200 bg-surface p-4 shadow-2xl transition-all duration-300 ease-out motion-reduce:transition-none"
        style={{ top, left, width }}
      >
        {!centered && (
        <span
          aria-hidden
          className="absolute h-4 w-4 rotate-45 border-neutral-200 bg-surface"
          style={{
            left: arrowX - 8,
            ...(below ? { top: -8, borderLeftWidth: 1, borderTopWidth: 1 } : { bottom: -8, borderRightWidth: 1, borderBottomWidth: 1 }),
          }}
        />
        )}
        <p className="text-[11px] font-bold uppercase tracking-wide text-rouge">
          Étape {step.group} sur {groups}
        </p>
        <h2 className="mt-0.5 font-display text-xl font-bold uppercase tracking-wide">{titleOf(step)}</h2>
        <p className="mt-1.5 text-sm text-neutral-700">{textOf(step)}</p>
        {step.visual === "shop" && <ShopVisual />}
        {step.visual === "prizes" && <PrizesVisual prizes={prizes} />}
        {step.scale && (
          <table className="mt-2 w-full text-sm">
            <tbody className="divide-y divide-neutral-100">
              {[
                ["Score exact", points.exact],
                ["Bon résultat et bon écart de buts", points.goalDiff],
                ["Bon résultat, mauvais écart", points.outcome],
                ["Mauvais résultat", points.wrong],
                ["Aucun pronostic avant le coup d’envoi", points.missing],
              ].map(([label, n]) => (
                <tr key={label as string}>
                  <td className="py-1 pr-2 text-neutral-700">{label}</td>
                  <td
                    className={`whitespace-nowrap py-1 text-right font-bold tabular-nums ${
                      (n as number) > 0 ? "text-green-700" : (n as number) < 0 ? "text-red-700" : "text-neutral-500"
                    }`}
                  >
                    {fmt(n as number)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-4 flex items-center justify-between gap-3">
          {/* Points de progression */}
          <span className="flex gap-1.5" aria-hidden>
            {Array.from({ length: groups }, (_, g) => (
              <span key={g} className={`h-1.5 w-1.5 rounded-full ${g + 1 === step.group ? "bg-rouge" : "bg-neutral-300"}`} />
            ))}
          </span>
          <span className="flex items-center gap-3">
            {!last && (
              <button type="button" onClick={finish} className="text-xs text-neutral-500 underline underline-offset-2">
                Passer
              </button>
            )}
            <button type="button" autoFocus onClick={() => (last ? finish() : setIndex((i) => i + 1))} className="btn-primary px-4 py-1.5">
              {last ? "C’est parti !" : "Suivant"}
            </button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

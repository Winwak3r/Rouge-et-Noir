"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Group = { title: string; icon: "ball" | "users" | "gift" | "brush"; links: ReadonlyArray<readonly [string, string]> };

const ICONS: Record<Group["icon"], string> = {
  ball: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4 4 3-1.5 4.5h-5L8 10Z",
  users: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 9v-1a4 4 0 0 0-3-3.87M16 4.13a3 3 0 0 1 0 5.74",
  gift: "M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7Zm0 0h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7Z",
  brush: "M9.06 11.9 18.5 2.5a2.1 2.1 0 0 1 3 3l-9.4 9.44M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02Z",
};

/**
 * Menu de l'administration : « Vue d'ensemble » et « Simulation » en tête, puis les rubriques rangées en quatre thèmes.
 * Ordinateur : quatre colonnes ; téléphone : deux. La rubrique ouverte est en rouge ; une bulle signale ce qui attend
 * (ex. commandes à envoyer).
 */
export function AdminNav({ groups, badges = {} }: { groups: ReadonlyArray<Group>; badges?: Record<string, number> }) {
  const path = usePathname();
  const on = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const total = Object.values(badges).reduce((a, b) => a + b, 0);
  const bubble = (n: number) =>
    n > 0 ? (
      <span className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-rouge px-1.5 text-[11px] font-bold leading-none text-white tabular-nums ring-2 ring-[var(--color-surface)]">
        {n > 99 ? "99+" : n}
      </span>
    ) : null;
  return (
    <nav aria-label="Rubriques de l’administration" className="space-y-3">
      {/* En tête : Vue d'ensemble et Simulation */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["/admin", "Vue d’ensemble"],
            ["/admin/simulation", "Simulation"],
          ] as const
        ).map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={on(href) ? "page" : undefined}
            className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
              on(href) ? "border-rouge bg-rouge text-white" : "border-neutral-300 hover:border-rouge hover:text-rouge"
            }`}
          >
            {label}
            {href === "/admin" && total > 0 && !on("/admin") && <span className="h-2 w-2 rounded-full bg-rouge" aria-label="Des éléments attendent" />}
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {groups.map((g) => (
          <section key={g.title} className="rounded-xl border border-neutral-200 bg-[var(--color-surface)] p-2">
            <h2 className="flex items-center gap-1.5 px-2 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <svg aria-hidden viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONS[g.icon]} />
              </svg>
              {g.title}
            </h2>
            <ul className="space-y-0.5">
              {g.links.map(([href, label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={on(href) ? "page" : undefined}
                    className={`flex min-h-9 items-center gap-2 rounded-lg px-2 text-sm transition-colors ${
                      on(href) ? "bg-rouge font-semibold text-white" : "hover:bg-neutral-100"
                    }`}
                  >
                    <span className="min-w-0 truncate">{label}</span>
                    {bubble(badges[href] ?? 0)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}

import Link from "next/link";
import { formatTk, tk } from "@/lib/triskell-rules";
import { TriskellIcon } from "./TriskellIcon";

/** Compteur de Triskells de l'en-tête : ouvre l'historique et la boutique. */
export function TriskellCounter({ balance, className = "" }: { balance: number; className?: string }) {
  // À partir de 1 000 (4 chiffres et plus) : compteur plus petit, pour rester à distance du logo
  const long = balance >= 1000;
  return (
    <Link
      href="/triskells"
      data-tour="triskells"
      aria-label={`Mes Triskells : ${formatTk(balance)}. Historique et boutique`}
      title="Mes Triskells : historique et boutique"
      className={`inline-flex items-center rounded-full border border-neutral-300 bg-surface py-0.5 pl-0.5 font-bold tabular-nums text-neutral-900 shadow-sm transition-colors hover:border-rouge hover:text-rouge focus-visible:outline-2 focus-visible:outline-noir ${
        long ? "h-6 gap-1 pr-2 text-[11px] tracking-tight sm:h-7 sm:text-xs" : "h-7 gap-1.5 pr-2.5 text-[13px] sm:h-8 sm:text-sm"
      } ${className}`}
    >
      <TriskellIcon size={long ? 18 : 22} />
      {tk(balance)}
    </Link>
  );
}

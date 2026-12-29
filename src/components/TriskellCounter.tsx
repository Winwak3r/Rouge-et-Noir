import Link from "next/link";
import { formatTk, tk } from "@/lib/triskell-rules";
import { TriskellIcon } from "./TriskellIcon";

/** Compteur de Triskells de l'en-tête : ouvre l'historique et la boutique. */
export function TriskellCounter({ balance, className = "" }: { balance: number; className?: string }) {
  // 5 chiffres ou plus : un peu plus petit sur ordinateur, pour ne pas chevaucher le logo
  const long = balance >= 10000;
  return (
    <Link
      href="/triskells"
      aria-label={`Mes Triskells : ${formatTk(balance)}. Historique et boutique`}
      title="Mes Triskells : historique et boutique"
      className={`inline-flex h-7 items-center rounded-full border border-neutral-300 bg-surface py-0.5 pl-0.5 text-[13px] font-bold tabular-nums text-neutral-900 shadow-sm transition-colors hover:border-rouge hover:text-rouge focus-visible:outline-2 focus-visible:outline-noir ${
        long ? "gap-1 pr-2 sm:h-7 sm:text-xs sm:tracking-tight" : "gap-1.5 pr-2.5 sm:h-8 sm:text-sm"
      } ${className}`}
    >
      <TriskellIcon size={long ? 20 : 22} />
      {tk(balance)}
    </Link>
  );
}

import Link from "next/link";
import { formatTk } from "@/lib/triskell-rules";
import { TriskellIcon } from "./TriskellIcon";

/** Compteur de Triskells de l'en-tête : ouvre l'historique et la boutique. */
export function TriskellCounter({ balance, className = "" }: { balance: number; className?: string }) {
  return (
    <Link
      href="/triskells"
      aria-label={`Mes Triskells : ${formatTk(balance)}. Historique et boutique`}
      title="Mes Triskells : historique et boutique"
      className={`inline-flex h-7 items-center gap-1.5 rounded-full border border-neutral-300 bg-surface py-0.5 pl-0.5 pr-2.5 text-[13px] font-bold tabular-nums text-neutral-900 shadow-sm transition-colors hover:border-rouge hover:text-rouge focus-visible:outline-2 focus-visible:outline-noir sm:h-8 sm:text-sm ${className}`}
    >
      <TriskellIcon size={22} />
      {formatTk(balance)}
    </Link>
  );
}

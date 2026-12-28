"use client";

import type { MouseEvent } from "react";
import { APP_SCROLL_ID } from "@/lib/page-scroll";

/** Raccourcis vers les rayons : défilement qui laisse le titre du rayon visible sous l'en-tête et les onglets collants. */
export function ShopNav({ sections }: { sections: { id: string; title: string }[] }) {
  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const header = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
    const tabs = document.querySelector('[role="tablist"]')?.getBoundingClientRect().height ?? 0;
    const offset = header + tabs + 16;
    const box = document.getElementById(APP_SCROLL_ID);
    const scrollsInBox = box && box.scrollHeight > box.clientHeight && getComputedStyle(box).overflowY !== "visible";
    if (scrollsInBox) {
      box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - offset, behavior: "smooth" });
    } else {
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - offset, behavior: "smooth" });
    }
  };
  return (
    <nav aria-label="Rayons de la boutique" className="flex flex-wrap gap-2 text-sm">
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          onClick={(e) => go(e, s.id)}
          className="rounded-full bg-surface px-3 py-1 font-semibold ring-1 ring-neutral-200 hover:text-rouge hover:ring-rouge"
        >
          {s.title}
        </a>
      ))}
    </nav>
  );
}

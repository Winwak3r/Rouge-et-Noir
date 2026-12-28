"use client";

import { useActionState } from "react";
import { setMyWallpaperAction } from "@/app/actions/triskells";
import type { AdminState } from "@/app/actions/admin";
import { AnimatedSwatch } from "@/components/AnimatedWallpaper";
import { isAnimatedWallpaper } from "@/lib/animated-wallpapers";

/** Choix du fond d'écran : celui du site, ou un fond acheté dans la boutique. */
export function WallpaperPicker({ current, owned }: { current: string | null; owned: { key: string; name: string }[] }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(setMyWallpaperAction, {});
  const options = [{ key: "", name: "Fond du site (triskells, hermines ou pelouse)" }, ...owned];
  return (
    <form action={action} className="space-y-2 text-sm">
      {options.map((o) => (
        <label key={o.key || "site"} className="flex items-center gap-3">
          <input
            type="radio"
            name="wallpaper"
            value={o.key}
            defaultChecked={(current ?? "") === o.key}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          />
          {o.key &&
            (isAnimatedWallpaper(o.key) ? (
              <AnimatedSwatch kind={o.key} className="h-10 w-20 shrink-0 !rounded-md" />
            ) : (
              <span aria-hidden className={`wp-swatch wp-swatch-${o.key} !h-10 w-20 shrink-0 !rounded-md`}>
                <span />
                <span />
              </span>
            ))}
          <span>{o.name}</span>
        </label>
      ))}
      {pending && <p className="text-xs text-neutral-500">Enregistrement…</p>}
      {state.message && <p className="text-xs text-green-700">{state.message}</p>}
      {state.error && <p className="text-xs text-red-700">{state.error}</p>}
    </form>
  );
}

/** Bouton « Utiliser ce fond » (boutique) pour un fond déjà acheté. */
export function UseWallpaperButton({ wallpaper, active }: { wallpaper: string; active: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(setMyWallpaperAction, {});
  if (active || state.message) {
    return <p className="rounded-lg bg-green-100 px-3 py-2 text-center text-sm font-semibold text-green-800">✓ Ton fond d’écran actuel</p>;
  }
  return (
    <form action={action}>
      <input type="hidden" name="wallpaper" value={wallpaper} />
      <button type="submit" disabled={pending} className="btn-secondary w-full">
        {pending ? "Un instant…" : "✓ À toi · Utiliser ce fond"}
      </button>
      {state.error && <p className="mt-1 text-xs text-red-700">{state.error}</p>}
    </form>
  );
}

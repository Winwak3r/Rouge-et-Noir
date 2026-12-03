import { ActionForm } from "@/components/ActionForm";
import { PageTitle } from "@/components/PageTitle";
import { setWallpaperAction } from "@/app/actions/admin";
import { WALLPAPERS, wallpapers, type Wallpaper } from "@/lib/wallpaper";

// Aperçus : le motif breton de chaque thème et la pelouse (mêmes images que sur le site)
const PREVIEW: Record<"light" | "dark", Record<Wallpaper, string>> = {
  light: { motif: "", pelouse: "/backgrounds/pelouse-clair.jpg" },
  dark: { motif: "", pelouse: "/backgrounds/pelouse-sombre.jpg" },
};

export default async function WallpaperPage() {
  const current = await wallpapers();
  return (
    <div className="space-y-6">
      <div>
        <PageTitle className="page-title">Fond d’écran</PageTitle>
        <p className="mt-1 text-sm text-neutral-600">
          Choisis le fond d’écran du site pour chaque thème. Le changement s’applique à tous les joueurs, sur toutes les pages
          (sauf la page visiteur, qui garde son fond rouge animé).
        </p>
      </div>
      {(["light", "dark"] as const).map((theme) => (
        <section key={theme} className="card space-y-3">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">Thème {theme === "dark" ? "sombre" : "clair"}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(WALLPAPERS) as Wallpaper[]).map((w) => (
              <figure key={w} className={`overflow-hidden rounded-lg border-2 ${current[theme] === w ? "border-rouge" : "border-neutral-200"}`}>
                <div
                  aria-hidden
                  data-wp-preview={theme}
                  className="h-28 w-full"
                  style={
                    w === "pelouse"
                      ? { background: `url(${PREVIEW[theme].pelouse}) center / cover no-repeat` }
                      : { backgroundColor: theme === "dark" ? "#0a0a0a" : "#ffffff", backgroundImage: "var(--wallpaper)" }
                  }
                />
                <figcaption className="px-3 py-2 text-xs text-neutral-600">{WALLPAPERS[w]}</figcaption>
              </figure>
            ))}
          </div>
          <ActionForm
            action={setWallpaperAction}
            className="flex flex-wrap items-center gap-2"
            submits={[
              { label: "Motif breton", value: `${theme}:motif`, primary: current[theme] === "motif" },
              { label: "Pelouse", value: `${theme}:pelouse`, primary: current[theme] === "pelouse" },
            ]}
          >
            <span className="text-sm">
              Actuellement : <strong>{current[theme] === "pelouse" ? "pelouse" : "motif breton"}</strong>
            </span>
          </ActionForm>
        </section>
      ))}
    </div>
  );
}

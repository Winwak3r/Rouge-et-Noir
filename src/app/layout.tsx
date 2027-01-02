import type { Metadata, Viewport } from "next";
import { ViewportPin } from "@/components/ViewportPin";
import type { ReactNode } from "react";
import { Barlow_Condensed, Inter } from "next/font/google";
import { cookies } from "next/headers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ScrollTopOnLoad } from "@/components/ScrollTopOnLoad";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import { wallpapers } from "@/lib/wallpaper";
import { AnimatedWallpaper } from "@/components/AnimatedWallpaper";
import { isChristmasPeriod, isAnimatedWallpaper, isVideoWallpaper } from "@/lib/animated-wallpapers";
import { VideoWallpaper } from "@/components/VideoWallpaper";
import { SHOP_WALLPAPERS } from "@/lib/triskell-shop";
import { PartnerSplash, SPLASH_SEEN_SCRIPT } from "@/components/PartnerSplash";
import { SponsorLogo } from "@/components/SponsorLogo";
import { partnerSplash } from "@/lib/partner-splash";
import { adsEnabled } from "@/lib/sponsors";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-barlow" });

export const metadata: Metadata = {
  title: { default: "Rouge & Noir — Les Pronostics", template: "%s · Rouge & Noir" },
  description: "Pronostiquez chaque match du Stade Rennais, marquez des points et défiez vos amis.",
  applicationName: "Rouge & Noir",
  appleWebApp: { capable: true, title: "Rouge & Noir", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

const NO_PINCH_SCRIPT =
  "['gesturestart','gesturechange'].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault()},{passive:false})});" +
  "document.addEventListener('touchmove',function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});";

export const viewport: Viewport = {
  viewportFit: "cover", // barre du bas au-dessus de la zone du geste d'accueil (iPhone)
  // Pas de zoom (pincement ni zoom automatique sur un champ) : sur iPhone, un zoom décalait les barres fixes
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Thème choisi sur cet appareil (cookie) ; clair par défaut. Posé côté serveur : aucun clignotement.
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  // Fonds d'écran réglés dans l'administration (un par thème)
  const wp = await wallpapers();
  // Fond d'écran personnel du joueur connecté (acheté dans la boutique des Triskells) : prioritaire sur celui du site
  const me = await getCurrentUser().catch(() => null);
  // Fenêtre partenaire d'accueil (Administration › Partenaires)
  const splash = await partnerSplash();
  // seulement pour un joueur connecté (pas sur les pages de connexion / visiteurs)
  const showSplash = !!me && splash.enabled && (await adsEnabled());
  const myWp = me
    ? await prisma.user
        .findUnique({ where: { id: me.id }, select: { wallpaper: true } })
        // thème retiré de la boutique : retour au fond du site
        .then((u) => (u?.wallpaper && SHOP_WALLPAPERS.some((w) => w.key === u.wallpaper) ? u.wallpaper : undefined))
        .catch(() => undefined)
    : undefined;
  // Du 15 décembre au 5 janvier : neige de Noël offerte à la place du fond du site (pas du thème personnel)
  const noel = !myWp && isChristmasPeriod();
  return (
    <html suppressHydrationWarning lang="fr" data-theme={theme} data-wp-light={wp.light} data-wp-dark={wp.dark} data-wp-user={myWp} className={`${inter.variable} ${barlow.variable}`}>
      <body className="min-h-screen overflow-x-clip bg-page font-sans text-neutral-900 antialiased">
        {/* Écran de chargement partenaire : en tête de page, avant le site, pour qu'il n'apparaisse jamais derrière */}
        {showSplash && <script dangerouslySetInnerHTML={{ __html: SPLASH_SEEN_SCRIPT }} />}
        {/* iPhone (Safari ignore « user-scalable=no ») : le pincement est bloqué pour garder les barres fixes en place */}
        <script dangerouslySetInnerHTML={{ __html: NO_PINCH_SCRIPT }} />
        {showSplash && (
          <PartnerSplash
            name={splash.name}
            text={splash.text}
            url={splash.url}
            partnerLogo={
              splash.logo || splash.logoDark ? (
                // Un logo pour chaque thème (celui du thème clair sert aussi en sombre s'il n'y en a qu'un)
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={splash.logo || splash.logoDark} alt={splash.name} className="splash-logo-light max-h-20 w-auto max-w-[10rem] object-contain sm:max-h-24" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={splash.logoDark || splash.logo} alt={splash.name} className="splash-logo-dark max-h-20 w-auto max-w-[10rem] object-contain sm:max-h-24" />
                </>
              ) : (
                <SponsorLogo id="kafe" className="h-14 w-auto sm:h-16" />
              )
            }
          />
        )}
        {/* Thème animé acheté dans la boutique des Triskells (crachin, confettis, fumigènes…) ; sinon, à Noël, la neige offerte */}
        {isAnimatedWallpaper(myWp) && <AnimatedWallpaper kind={myWp} className="anim-wp-user" />}
        {noel && <AnimatedWallpaper kind="anim-neige" className="anim-wp-noel" />}
        {isVideoWallpaper(myWp) && <VideoWallpaper kind={myWp} className="anim-wp-user" />}
        {/* Téléphone : la page défile dans ce conteneur, le menu du bas (posé dans <body>) ne bouge jamais */}
        {/* iPhone : bande opaque sous la barre d'état ; Safari ne floute plus le contenu qui passe dessous */}
        <div aria-hidden className="status-cap" />
        {/* En-tête et menu du bas calés sur l’écran visible, quel que soit le zoom (iPhone) */}
        <ViewportPin />
        {/* Colonne pleine hauteur : le pied de page reste en bas même quand la page est courte */}
        <div id="app-scroll" className="flex flex-col sm:min-h-screen">
          <Header />
          <main className="mx-auto w-full max-w-5xl flex-[1_0_auto] px-4 pb-10 pt-3 sm:pb-16">
            <ScrollTopOnLoad />
            {children}
          </main>
          <Footer />
        </div>
      </body>
    </html>
  );
}

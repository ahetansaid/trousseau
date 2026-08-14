import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trousseau",
  description: "Répertoire des dossiers clients",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

/**
 * Applique le thème mémorisé avant le premier rendu.
 * Sans ce script, la page s'afficherait un instant dans le thème du système
 * avant de basculer sur le choix de l'utilisateur.
 */
const THEME_AU_PLUS_TOT = `(function(){try{var t=localStorage.getItem('trousseau-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t)}}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_AU_PLUS_TOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

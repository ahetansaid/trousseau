"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { seDeconnecter } from "@/app/connexion/actions";
import type { UtilisateurSession } from "@/lib/types";
import BasculeTheme from "./bascule-theme";
import { BoutonGuide } from "./guide/guide";
import styles from "./shell.module.css";

type Entree = {
  href: string;
  titre: string;
  court: string;
  adminSeul?: boolean;
  icone: React.ReactNode;
};

const ENTREES: Entree[] = [
  {
    href: "/bord",
    titre: "Répertoire",
    court: "Répertoire",
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M9 9v11" />
      </svg>
    ),
  },
  {
    href: "/clients",
    titre: "Fiches clients",
    court: "Fiches",
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="8" r="3.4" />
        <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
      </svg>
    ),
  },
  {
    href: "/inventaire",
    titre: "Inventaire",
    court: "Inventaire",
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M8 6h12M8 12h12M8 18h12" />
        <path d="M4 6h.01M4 12h.01M4 18h.01" />
      </svg>
    ),
  },
  {
    href: "/administration",
    titre: "Administration",
    court: "Réglages",
    adminSeul: true,
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2.5M12 18.5V21M4.2 7.5l2.2 1.3M17.6 15.2l2.2 1.3M4.2 16.5l2.2-1.3M17.6 8.8l2.2-1.3" />
      </svg>
    ),
  },
];

export default function Rail({ utilisateur }: { utilisateur: UtilisateurSession }) {
  const chemin = usePathname();
  const admin = utilisateur.role === "admin";
  const [panneau, setPanneau] = useState(false);

  const entrees = ENTREES.filter((e) => admin || !e.adminSeul);
  const estActif = (href: string) => chemin === href || chemin.startsWith(href + "/");

  /* le panneau se referme dès qu'on change de page */
  useEffect(() => setPanneau(false), [chemin]);

  /* et il ne doit pas laisser la page défiler derrière lui */
  useEffect(() => {
    document.body.style.overflow = panneau ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [panneau]);

  const reglages = (
    <>
      <BoutonGuide />

      <span className={styles.etiquette}>Thème</span>
      <div data-guide="theme">
        <BasculeTheme />
      </div>

      <Link href="/compte" className={styles.qui}>
        <span className={styles.quiNom}>{utilisateur.nom}</span>
        <span className={`${styles.role} ${admin ? styles.roleAdmin : ""}`}>
          {admin ? "Administrateur" : "Lecteur"} · mon compte
        </span>
      </Link>

      <form action={seDeconnecter}>
        <button type="submit" className={styles.sortir}>
          Se déconnecter
        </button>
      </form>
    </>
  );

  return (
    <>
      {/* ── en-tête, sur petit écran seulement ── */}
      <header className={styles.enteteMobile}>
        <span className={styles.marqueMobile}>Trousseau</span>
        <button
          type="button"
          className={styles.boutonPanneau}
          onClick={() => setPanneau(true)}
          aria-label="Ouvrir les réglages"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="5" r="1.6" />
            <circle cx="12" cy="12" r="1.6" />
            <circle cx="12" cy="19" r="1.6" />
          </svg>
        </button>
      </header>

      {/* ── rail latéral, sur grand écran ── */}
      <aside className={styles.rail}>
        <div className={styles.marque}>
          <span className={styles.nom}>Trousseau</span>
          <span className={styles.sous}>Répertoire clients</span>
        </div>

        <nav className={styles.nav} data-guide="navigation">
          {entrees.map((e) => (
            <Link
              key={e.href}
              href={e.href}
              className={`${styles.lien} ${estActif(e.href) ? styles.actif : ""}`}
              aria-current={estActif(e.href) ? "page" : undefined}
            >
              <span className={styles.icone}>{e.icone}</span>
              {e.titre}
            </Link>
          ))}
        </nav>

        <div className={styles.pied}>{reglages}</div>
      </aside>

      {/* ── panneau des réglages, sur petit écran ── */}
      {panneau ? (
        <>
          <div className={styles.voile} onClick={() => setPanneau(false)} />
          <div className={styles.panneau} role="dialog" aria-label="Réglages">
            <div className={styles.panneauTete}>
              <span className={styles.nom}>Trousseau</span>
              <button
                type="button"
                className={styles.boutonPanneau}
                onClick={() => setPanneau(false)}
                aria-label="Fermer"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div className={styles.panneauCorps}>{reglages}</div>
          </div>
        </>
      ) : null}

      {/* ── navigation basse, sur petit écran ── */}
      <nav className={styles.navBasse}>
        {entrees.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            className={`${styles.ongletBas} ${estActif(e.href) ? styles.ongletActif : ""}`}
            aria-current={estActif(e.href) ? "page" : undefined}
          >
            <span className={styles.icone}>{e.icone}</span>
            <span className={styles.ongletTexte}>{e.court}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

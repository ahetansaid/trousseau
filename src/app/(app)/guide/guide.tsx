"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ETAPES, type EtapeGuide } from "./etapes";
import styles from "./guide.module.css";

const CLE_VU = "trousseau-guide-vu";
const CLE_ETAPE = "trousseau-guide-etape";
const MARGE = 12;

type Cadre = { top: number; left: number; width: number; height: number };

/**
 * Visite guidée.
 *
 * Le parcours traverse plusieurs écrans : chaque étape déclare la page sur
 * laquelle elle se joue, et le guide y navigue lui-même. L'étape courante est
 * mémorisée, ce qui lui permet de reprendre après le changement de page.
 */
export default function Guide({ admin }: { admin: boolean }) {
  const router = useRouter();
  const chemin = usePathname();

  const etapes = ETAPES.filter((e) => admin || !e.adminSeul);
  const [ouvert, setOuvert] = useState(false);
  const [index, setIndex] = useState(0);
  const [cadre, setCadre] = useState<Cadre | null>(null);
  const [pret, setPret] = useState(false);

  const etape: EtapeGuide | undefined = etapes[index];

  /* ── ouverture : automatique la première fois, sinon à la demande ── */
  useEffect(() => {
    const reprise = sessionStorage.getItem(CLE_ETAPE);
    if (reprise !== null) {
      setIndex(Number(reprise));
      setOuvert(true);
      return;
    }
    if (localStorage.getItem(CLE_VU)) return;
    const t = setTimeout(() => setOuvert(true), 900);
    return () => clearTimeout(t);
  }, []);

  /* ── le guide peut être rappelé depuis le rail ── */
  useEffect(() => {
    function relancer() {
      setIndex(0);
      setOuvert(true);
    }
    window.addEventListener("trousseau:guide", relancer);
    return () => window.removeEventListener("trousseau:guide", relancer);
  }, []);

  /* ── navigation vers la page de l'étape ── */
  useEffect(() => {
    if (!ouvert || !etape) return;
    if (etape.page && etape.page !== chemin) {
      sessionStorage.setItem(CLE_ETAPE, String(index));
      router.push(etape.page);
    }
  }, [ouvert, etape, chemin, index, router]);

  /* ── repérage de la cible, et suivi quand la page bouge ── */
  const situer = useCallback(() => {
    if (!ouvert || !etape) return;
    if (etape.page && etape.page !== chemin) return;

    if (!etape.cible) {
      setCadre(null);
      setPret(true);
      return;
    }

    const noeud = document.querySelector<HTMLElement>(`[data-guide="${etape.cible}"]`);
    if (!noeud) {
      setCadre(null);
      setPret(true);
      return;
    }

    const r = noeud.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      noeud.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    setCadre({
      top: r.top - MARGE / 2,
      left: r.left - MARGE / 2,
      width: r.width + MARGE,
      height: r.height + MARGE,
    });
    setPret(true);
  }, [ouvert, etape, chemin]);

  useEffect(() => {
    setPret(false);
    const t1 = setTimeout(situer, 60);
    const t2 = setTimeout(situer, 420); // après les animations d'entrée de page
    window.addEventListener("resize", situer);
    window.addEventListener("scroll", situer, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", situer);
      window.removeEventListener("scroll", situer, true);
    };
  }, [situer]);

  /* ── commandes ── */
  const fermer = useCallback(() => {
    setOuvert(false);
    setCadre(null);
    localStorage.setItem(CLE_VU, "1");
    sessionStorage.removeItem(CLE_ETAPE);
  }, []);

  const avancer = useCallback(() => {
    if (index >= etapes.length - 1) {
      fermer();
      return;
    }
    setIndex((i) => i + 1);
  }, [index, etapes.length, fermer]);

  const reculer = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    if (!ouvert) return;
    function touche(e: KeyboardEvent) {
      if (e.key === "Escape") fermer();
      else if (e.key === "ArrowRight" || e.key === "Enter") avancer();
      else if (e.key === "ArrowLeft") reculer();
    }
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [ouvert, fermer, avancer, reculer]);

  if (!ouvert || !etape) return null;
  if (etape.page && etape.page !== chemin) return null;

  const dernier = index === etapes.length - 1;

  const contenu = (
    <>
      <span className={styles.compteur}>
        Étape {index + 1} sur {etapes.length}
      </span>
      <h2 className={styles.titre}>{etape.titre}</h2>
      <p className={styles.texte}>{etape.texte}</p>

      <div className={styles.jauge} aria-hidden="true">
        {etapes.map((_, i) => (
          <i key={i} className={i <= index ? styles.faite : ""} />
        ))}
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.btnDiscret} onClick={fermer}>
          {dernier ? "Fermer" : "Passer"}
        </button>
        <span className={styles.espace} />
        {index > 0 ? (
          <button type="button" className={styles.btn} onClick={reculer}>
            Précédent
          </button>
        ) : null}
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimaire}`}
          onClick={avancer}
          autoFocus
        >
          {dernier ? "J'ai compris" : "Suivant"}
        </button>
      </div>
    </>
  );

  /* ── sans cible : bulle au centre, voile plein ── */
  if (!cadre) {
    return (
      <>
        <div className={styles.voilePlein} onClick={fermer} />
        <div className={styles.bulleCentree} role="dialog" aria-label={etape.titre}>
          {contenu}
        </div>
      </>
    );
  }

  /* ── avec cible : projecteur, et bulle placée du côté le plus large ── */
  const largeurBulle = Math.min(368, window.innerWidth - 32);
  const placeEnDessous = cadre.top + cadre.height + 190 < window.innerHeight;
  const placeADroite = cadre.left + cadre.width + largeurBulle + 28 < window.innerWidth;

  let top: number;
  let left: number;
  let pointe: string;

  if (placeADroite && cadre.width < window.innerWidth * 0.5) {
    top = Math.max(16, Math.min(cadre.top, window.innerHeight - 260));
    left = cadre.left + cadre.width + 16;
    pointe = styles.pointeGauche;
  } else if (placeEnDessous) {
    top = cadre.top + cadre.height + 16;
    left = Math.max(16, Math.min(cadre.left, window.innerWidth - largeurBulle - 16));
    pointe = styles.pointeHaut;
  } else {
    top = Math.max(16, cadre.top - 235);
    left = Math.max(16, Math.min(cadre.left, window.innerWidth - largeurBulle - 16));
    pointe = styles.pointeBas;
  }

  const decalagePointe =
    pointe === styles.pointeGauche
      ? { top: Math.min(Math.max(cadre.top + cadre.height / 2 - top - 6, 14), 200) }
      : { left: Math.min(Math.max(cadre.left + cadre.width / 2 - left - 6, 16), largeurBulle - 28) };

  return (
    <>
      <div
        className={styles.projecteur}
        style={{ top: cadre.top, left: cadre.left, width: cadre.width, height: cadre.height }}
        onClick={fermer}
      />
      <div
        className={styles.halo}
        style={{ top: cadre.top, left: cadre.left, width: cadre.width, height: cadre.height }}
      />
      <div
        className={`${styles.bulle} ${pret ? styles.entree : ""}`}
        style={{ top, left }}
        role="dialog"
        aria-label={etape.titre}
        key={index}
      >
        <span className={`${styles.pointe} ${pointe}`} style={decalagePointe} />
        {contenu}
      </div>
    </>
  );
}

/** Bouton de rappel, posé dans le rail. */
export function BoutonGuide() {
  return (
    <button
      type="button"
      className={styles.rappel}
      onClick={() => window.dispatchEvent(new Event("trousseau:guide"))}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.6 9.2a2.5 2.5 0 1 1 3.2 2.4c-.5.2-.8.7-.8 1.2v.6" />
        <path d="M12 17h.01" />
      </svg>
      Revoir le guide
    </button>
  );
}

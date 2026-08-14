"use client";

import { useEffect, useState } from "react";
import styles from "./shell.module.css";

type Mode = "light" | "dark" | "systeme";

const CLE = "trousseau-theme";

const CHOIX: { mode: Mode; titre: string; abrege: string }[] = [
  { mode: "light", titre: "Thème clair", abrege: "Clair" },
  { mode: "dark", titre: "Thème sombre", abrege: "Sombre" },
  { mode: "systeme", titre: "Suivre le système", abrege: "Auto" },
];

/**
 * Trois positions plutôt que deux : « Auto » suit le réglage du système, ce qui
 * est le comportement par défaut. Le choix est mémorisé dans le navigateur et
 * appliqué avant le premier rendu par le script du gabarit, pour éviter que la
 * page s'affiche brièvement dans le mauvais thème.
 */
export default function BasculeTheme() {
  const [mode, setMode] = useState<Mode>("systeme");

  useEffect(() => {
    const memorise = localStorage.getItem(CLE);
    if (memorise === "light" || memorise === "dark") setMode(memorise);
  }, []);

  function choisir(m: Mode) {
    setMode(m);
    if (m === "systeme") {
      localStorage.removeItem(CLE);
      document.documentElement.removeAttribute("data-theme");
    } else {
      localStorage.setItem(CLE, m);
      document.documentElement.setAttribute("data-theme", m);
    }
  }

  return (
    <div className={styles.bascule} role="group" aria-label="Thème de l'interface">
      {CHOIX.map((c) => (
        <button
          key={c.mode}
          type="button"
          title={c.titre}
          aria-pressed={mode === c.mode}
          onClick={() => choisir(c.mode)}
        >
          {c.abrege}
        </button>
      ))}
    </div>
  );
}

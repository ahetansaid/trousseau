"use client";

import { useCallback, useMemo, useState } from "react";

export type Sens = "asc" | "desc";

/**
 * Tri d'un tableau côté navigateur.
 *
 * Le volume visé — quelques centaines de lignes — tient largement en mémoire :
 * trier ici évite un aller-retour serveur à chaque clic d'en-tête.
 *
 * Les valeurs nulles vont toujours en fin de liste, quel que soit le sens :
 * une date d'expiration absente n'est pas « plus petite » qu'une autre, elle
 * est hors sujet.
 */
export function useTri<T>(lignes: T[], colonneInitiale: keyof T & string, sensInitial: Sens = "asc") {
  const [colonne, setColonne] = useState<string>(colonneInitiale);
  const [sens, setSens] = useState<Sens>(sensInitial);

  const basculer = useCallback(
    (cle: string) => {
      if (cle === colonne) setSens((s) => (s === "asc" ? "desc" : "asc"));
      else {
        setColonne(cle);
        setSens("asc");
      }
    },
    [colonne],
  );

  const triees = useMemo(() => {
    const copie = [...lignes];
    const facteur = sens === "asc" ? 1 : -1;

    copie.sort((a, b) => {
      const va = (a as Record<string, unknown>)[colonne];
      const vb = (b as Record<string, unknown>)[colonne];

      const aVide = va === null || va === undefined || va === "";
      const bVide = vb === null || vb === undefined || vb === "";
      if (aVide && bVide) return 0;
      if (aVide) return 1;
      if (bVide) return -1;

      if (typeof va === "number" && typeof vb === "number") return (va - vb) * facteur;
      return String(va).localeCompare(String(vb), "fr", { numeric: true }) * facteur;
    });

    return copie;
  }, [lignes, colonne, sens]);

  return { triees, colonne, sens, basculer };
}

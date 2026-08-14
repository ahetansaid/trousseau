"use client";

import styles from "./tableau.module.css";

/** En-tête de colonne cliquable. La flèche n'apparaît qu'au survol ou si la colonne trie. */
export default function EnteteTriable({
  cle,
  titre,
  colonne,
  sens,
  onTri,
  aDroite,
  colle,
}: {
  cle: string;
  titre: string;
  colonne: string;
  sens: "asc" | "desc";
  onTri: (cle: string) => void;
  aDroite?: boolean;
  colle?: boolean;
}) {
  const actif = colonne === cle;
  return (
    <th
      className={colle ? styles.colle : undefined}
      aria-sort={actif ? (sens === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        className={`${styles.entete} ${actif ? styles.actif : ""} ${
          actif && sens === "desc" ? styles.descendant : ""
        }`}
        style={aDroite ? { justifyContent: "flex-end" } : undefined}
        onClick={() => onTri(cle)}
      >
        {titre}
        <span className={styles.fleche} aria-hidden="true">
          ▲
        </span>
      </button>
    </th>
  );
}

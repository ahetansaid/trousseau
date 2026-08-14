"use client";

import { useState, useTransition } from "react";
import { archiverClient, retablirClient } from "../actions";
import styles from "../fiche.module.css";

/**
 * Archivage et rétablissement.
 *
 * L'archivage demande une confirmation explicite : c'est réversible, mais un
 * client qui disparaît des listes sans qu'on l'ait voulu se remarque tard.
 */
export default function Archiver({ id, archive }: { id: number; archive: boolean }) {
  const [confirme, setConfirme] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function agir(quoi: "archiver" | "retablir") {
    demarrer(async () => {
      const r = quoi === "archiver" ? await archiverClient(id) : await retablirClient(id);
      if (r?.erreur) setErreur(r.erreur);
      setConfirme(false);
    });
  }

  if (archive) {
    return (
      <button
        type="button"
        className={styles.btn}
        onClick={() => agir("retablir")}
        disabled={enCours}
      >
        {enCours ? "…" : "Rétablir"}
      </button>
    );
  }

  if (!confirme) {
    return (
      <>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnDanger}`}
          onClick={() => setConfirme(true)}
        >
          Archiver
        </button>
        {erreur ? <span className={styles.faute}>{erreur}</span> : null}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className={`${styles.btn} ${styles.btnDanger}`}
        onClick={() => agir("archiver")}
        disabled={enCours}
      >
        {enCours ? "Archivage…" : "Confirmer l'archivage"}
      </button>
      <button type="button" className={styles.btn} onClick={() => setConfirme(false)}>
        Annuler
      </button>
    </>
  );
}

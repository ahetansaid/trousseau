"use client";

import { useState, useTransition } from "react";
import { archiverElement } from "../actions";
import styles from "../element.module.css";

export default function ArchiverElement({ id }: { id: number }) {
  const [confirme, setConfirme] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function archiver() {
    demarrer(async () => {
      const r = await archiverElement(id);
      if (r?.erreur) setErreur(r.erreur);
      setConfirme(false);
    });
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
        onClick={archiver}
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

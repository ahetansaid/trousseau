"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { archiverClient, supprimerClient } from "../clients/actions";
import styles from "../tableau.module.css";

type Etape = "repos" | "choix" | "confirmationSuppression";

/**
 * Modifier, archiver, supprimer — depuis la ligne du répertoire.
 *
 * Deux gestes distincts, volontairement : archiver sort la fiche des listes et
 * se rétablit, supprimer efface pour de bon avec ses accès et ses pièces. La
 * suppression demande une confirmation écrite dans la ligne même, pour qu'un
 * clic de trop ne la déclenche pas.
 */
export default function ActionsLigne({ id, nom }: { id: number; nom: string }) {
  const [etape, setEtape] = useState<Etape>("repos");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function agir(quoi: "archiver" | "supprimer") {
    demarrer(async () => {
      const r = quoi === "archiver" ? await archiverClient(id) : await supprimerClient(id);
      if (r?.erreur) setErreur(r.erreur);
      setEtape("repos");
    });
  }

  if (etape === "confirmationSuppression") {
    return (
      <span className={styles.confirmation}>
        <span className={styles.confirmationTexte}>Supprimer définitivement ?</span>
        <button
          type="button"
          className={styles.boutonDanger}
          disabled={enCours}
          onClick={() => agir("supprimer")}
        >
          {enCours ? "…" : "Oui, supprimer"}
        </button>
        <button type="button" className={styles.actionCellule} onClick={() => setEtape("repos")}>
          annuler
        </button>
      </span>
    );
  }

  if (etape === "choix") {
    return (
      <span className={styles.actions}>
        <button
          type="button"
          className={styles.actionCellule}
          disabled={enCours}
          onClick={() => agir("archiver")}
          title="Sort du répertoire, se rétablit à tout moment"
        >
          Archiver
        </button>
        <button
          type="button"
          className={styles.actionDanger}
          onClick={() => setEtape("confirmationSuppression")}
          title="Efface la fiche, ses accès et ses pièces jointes"
        >
          Supprimer
        </button>
        <button type="button" className={styles.actionCellule} onClick={() => setEtape("repos")}>
          ×
        </button>
      </span>
    );
  }

  return (
    <span className={styles.actions}>
      <Link
        href={`/clients/${id}/modifier`}
        className={styles.actionIcone}
        title={`Modifier ${nom}`}
        aria-label={`Modifier ${nom}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z" />
          <path d="M13.5 6.5l4 4" />
        </svg>
      </Link>

      <button
        type="button"
        className={styles.actionIcone}
        onClick={() => setEtape("choix")}
        title={`Archiver ou supprimer ${nom}`}
        aria-label={`Archiver ou supprimer ${nom}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
          <path d="M10 11v6M14 11v6" />
        </svg>
      </button>

      {erreur ? <span className={styles.faute}>{erreur}</span> : null}
    </span>
  );
}

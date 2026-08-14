"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "../fiche.module.css";

export type ElementResume = {
  id: number;
  libelle: string;
  categorie: string;
  typeLibelle: string;
  reference: string;
  aSecret: boolean;
  jours: number | null;
  niveau: "aucun" | "ok" | "attention" | "critique";
  echeance: string;
};

const ONGLETS = [
  { cle: "document", titre: "Documents" },
  { cle: "acces", titre: "Accès" },
  { cle: "autre", titre: "Autres" },
];

export default function ListeElements({
  clientId,
  elements,
  admin,
}: {
  clientId: number;
  elements: ElementResume[];
  admin: boolean;
}) {
  const presents = ONGLETS.filter((o) => elements.some((e) => e.categorie === o.cle));
  const [actif, setActif] = useState(presents[0]?.cle ?? "document");
  const visibles = elements.filter((e) => e.categorie === actif);

  if (!elements.length) {
    return (
      <div className={styles.attente}>
        Aucun document ni accès enregistré pour ce client.
        {admin ? (
          <>
            <br />
            <Link href={`/clients/${clientId}/elements/nouveau`} className={styles.lienAttente}>
              Ajouter le premier élément
            </Link>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className={styles.onglets} role="tablist">
        {presents.map((o) => {
          const n = elements.filter((e) => e.categorie === o.cle).length;
          return (
            <button
              key={o.cle}
              type="button"
              role="tab"
              aria-selected={actif === o.cle}
              className={styles.onglet}
              onClick={() => setActif(o.cle)}
            >
              {o.titre}
              <span className={styles.ongletN}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.elListe}>
        {visibles.map((e, i) => (
          <Link
            key={e.id}
            href={`/clients/${clientId}/elements/${e.id}`}
            className={styles.elItem}
            style={{ "--i": i } as React.CSSProperties}
          >
            <span className={styles.elCorps}>
              <span className={styles.elTitre}>
                {e.libelle}
                <span className={`${styles.puce} ${styles.puceNeutre}`}>{e.typeLibelle}</span>
                {e.aSecret ? (
                  <span className={`${styles.puce} ${styles.puceAccent}`}>secret</span>
                ) : null}
              </span>
              {e.reference ? <span className={styles.elRef}>{e.reference}</span> : null}
            </span>

            <span
              className={`${styles.elEcheance} ${
                e.niveau === "critique"
                  ? styles.txtCritique
                  : e.niveau === "attention"
                    ? styles.txtAttention
                    : styles.txtSourdine
              }`}
            >
              {e.echeance}
            </span>

            <span className={styles.fleche} aria-hidden="true">
              →
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}

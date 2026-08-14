"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { initiales } from "@/lib/format";
import { useTri } from "../tri";
import EnteteTriable from "../entete-triable";
import styles from "../tableau.module.css";
import cartes from "./clients.module.css";

export type LigneClient = {
  id: number;
  nom: string;
  type: string;
  ville: string | null;
  telephone: string | null;
  email: string | null;
  statut: string;
  documents: number;
  acces: number;
  elements: number;
  prochaine: string | null;
  jours: number | null;
};

const CLE_VUE = "trousseau-vue-clients";

function delai(jours: number | null): { texte: string; classe: string } {
  if (jours === null) return { texte: "—", classe: styles.faible };
  if (jours < 0) return { texte: `expiré · ${Math.abs(jours)} j`, classe: styles.txtCritique };
  if (jours <= 30) return { texte: `dans ${jours} j`, classe: styles.txtAttention };
  return { texte: `dans ${jours} j`, classe: styles.faible };
}

export default function VuesClients({
  lignes,
  admin,
  requete,
}: {
  lignes: LigneClient[];
  admin: boolean;
  requete: string;
}) {
  const [vue, setVue] = useState<"cartes" | "tableau">("cartes");
  const { triees, colonne, sens, basculer } = useTri<LigneClient>(lignes, "nom");

  useEffect(() => {
    const memorise = localStorage.getItem(CLE_VUE);
    if (memorise === "tableau" || memorise === "cartes") setVue(memorise);
  }, []);

  function choisir(v: "cartes" | "tableau") {
    setVue(v);
    localStorage.setItem(CLE_VUE, v);
  }

  return (
    <>
      <div className={styles.outils}>
        <div className={styles.bascule} role="group" aria-label="Présentation">
          <button type="button" aria-pressed={vue === "cartes"} onClick={() => choisir("cartes")}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="4" width="18" height="7" rx="2" />
              <rect x="3" y="13" width="18" height="7" rx="2" />
            </svg>
            Fiches
          </button>
          <button type="button" aria-pressed={vue === "tableau"} onClick={() => choisir("tableau")}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M3 9h18M9 9v11M15 9v11" />
            </svg>
            Tableau
          </button>
        </div>

        <span className={styles.espace} />

        <a
          className={styles.exporter}
          href={`/clients/export${requete ? `?${requete}` : ""}`}
          download
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 3v12M8 11l4 4 4-4" />
            <path d="M4 19h16" />
          </svg>
          Exporter en CSV
        </a>
      </div>

      {vue === "cartes" ? (
        <div className={cartes.liste} data-guide="liste">
          {triees.map((c, i) => (
            <Link
              key={c.id}
              href={`/clients/${c.id}`}
              className={`${cartes.item} ${c.statut === "archive" ? cartes.archive : ""}`}
              style={{ "--i": i } as React.CSSProperties}
            >
              <span className={cartes.jeton}>{initiales(c.nom)}</span>
              <span className={cartes.corps}>
                <span className={cartes.nom}>{c.nom}</span>
                <span className={cartes.sous}>
                  {[c.ville, c.type === "particulier" ? "particulier" : "société"]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className={cartes.stats}>
                <span className={cartes.stat}>
                  <span className={cartes.statN}>{c.elements}</span>
                  <span className={cartes.statL}>éléments</span>
                </span>
              </span>
              <span
                className={`${cartes.puce} ${
                  c.statut === "actif" ? cartes.puceOk : cartes.puceNeutre
                }`}
              >
                {c.statut}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className={styles.cadre} data-guide="liste">
          <div className={styles.defile}>
            <table className={styles.grille}>
              <thead>
                <tr>
                  <EnteteTriable cle="nom" titre="Client" colonne={colonne} sens={sens} onTri={basculer} colle />
                  <EnteteTriable cle="type" titre="Type" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="ville" titre="Ville" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="telephone" titre="Téléphone" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="email" titre="Email" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="documents" titre="Docs" colonne={colonne} sens={sens} onTri={basculer} aDroite />
                  <EnteteTriable cle="acces" titre="Accès" colonne={colonne} sens={sens} onTri={basculer} aDroite />
                  <EnteteTriable cle="jours" titre="Prochaine échéance" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="statut" titre="Statut" colonne={colonne} sens={sens} onTri={basculer} />
                </tr>
              </thead>
              <tbody>
                {triees.map((c, i) => {
                  const d = delai(c.jours);
                  return (
                    <tr key={c.id} style={{ "--i": i } as React.CSSProperties}>
                      <td className={styles.colle}>
                        <Link href={`/clients/${c.id}`} className={styles.lien}>
                          {c.nom}
                        </Link>
                      </td>
                      <td className={styles.faible}>
                        {c.type === "particulier" ? "particulier" : "société"}
                      </td>
                      <td>{c.ville ?? <span className={styles.faible}>—</span>}</td>
                      <td className={styles.mono}>
                        {c.telephone ?? <span className={styles.faible}>—</span>}
                      </td>
                      <td className={styles.faible}>{c.email ?? "—"}</td>
                      <td className={styles.num}>{c.documents}</td>
                      <td className={styles.num}>{c.acces}</td>
                      <td className={d.classe}>{d.texte}</td>
                      <td>
                        <span
                          className={`${styles.puce} ${
                            c.statut === "actif"
                              ? styles.puceOk
                              : c.statut === "archive"
                                ? styles.puceAttention
                                : styles.puceNeutre
                          }`}
                        >
                          {c.statut}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.pied}>
            <span>
              {triees.length} ligne{triees.length > 1 ? "s" : ""}
            </span>
            <span>Cliquez un en-tête pour trier</span>
            {admin ? <span>Aucun mot de passe n&apos;apparaît dans cette vue ni dans l&apos;export</span> : null}
          </div>
        </div>
      )}
    </>
  );
}

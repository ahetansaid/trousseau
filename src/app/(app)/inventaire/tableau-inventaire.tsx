"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTri } from "../tri";
import EnteteTriable from "../entete-triable";
import styles from "../tableau.module.css";

export type LigneElement = {
  id: number;
  clientId: number;
  client: string;
  categorie: string;
  type: string;
  libelle: string;
  reference: string;
  aSecret: boolean;
  emission: string | null;
  expiration: string | null;
  jours: number | null;
  statut: string;
};

const CATEGORIES = [
  { cle: "", titre: "Tout" },
  { cle: "document", titre: "Documents" },
  { cle: "acces", titre: "Accès" },
  { cle: "autre", titre: "Autres" },
];

const ECHEANCES = [
  { cle: "", titre: "Toutes les échéances" },
  { cle: "expire", titre: "Déjà expiré" },
  { cle: "30", titre: "Sous 30 jours" },
  { cle: "90", titre: "Sous 3 mois" },
  { cle: "sans", titre: "Sans échéance" },
];

function dateCourte(iso: string | null): string {
  if (!iso) return "—";
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
}

function delai(jours: number | null): { texte: string; classe: string } {
  if (jours === null) return { texte: "—", classe: styles.faible };
  if (jours < 0) return { texte: `expiré · ${Math.abs(jours)} j`, classe: styles.txtCritique };
  if (jours <= 30) return { texte: `dans ${jours} j`, classe: styles.txtAttention };
  return { texte: `dans ${jours} j`, classe: styles.faible };
}

export default function TableauInventaire({ lignes }: { lignes: LigneElement[] }) {
  const [categorie, setCategorie] = useState("");
  const [echeance, setEcheance] = useState("");
  const [recherche, setRecherche] = useState("");

  const filtrees = useMemo(() => {
    const q = recherche.toLowerCase().trim();
    return lignes.filter((l) => {
      if (categorie && l.categorie !== categorie) return false;

      if (echeance === "expire" && !(l.jours !== null && l.jours < 0)) return false;
      if (echeance === "30" && !(l.jours !== null && l.jours >= 0 && l.jours <= 30)) return false;
      if (echeance === "90" && !(l.jours !== null && l.jours >= 0 && l.jours <= 90)) return false;
      if (echeance === "sans" && l.jours !== null) return false;

      if (!q) return true;
      return (
        l.libelle.toLowerCase().includes(q) ||
        l.client.toLowerCase().includes(q) ||
        l.type.toLowerCase().includes(q) ||
        l.reference.toLowerCase().includes(q)
      );
    });
  }, [lignes, categorie, echeance, recherche]);

  const { triees, colonne, sens, basculer } = useTri<LigneElement>(filtrees, "client");

  const requete = new URLSearchParams();
  if (categorie) requete.set("categorie", categorie);
  if (echeance) requete.set("echeance", echeance);
  if (recherche.trim()) requete.set("q", recherche.trim());

  return (
    <>
      <div className={styles.outils}>
        <div className={styles.bascule} role="group" aria-label="Catégorie">
          {CATEGORIES.map((c) => (
            <button
              key={c.cle}
              type="button"
              aria-pressed={categorie === c.cle}
              onClick={() => setCategorie(c.cle)}
            >
              {c.titre}
            </button>
          ))}
        </div>

        <select
          className={styles.exporter}
          value={echeance}
          onChange={(e) => setEcheance(e.target.value)}
          aria-label="Filtrer par échéance"
          style={{ cursor: "pointer" }}
        >
          {ECHEANCES.map((e) => (
            <option key={e.cle} value={e.cle}>
              {e.titre}
            </option>
          ))}
        </select>

        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Filtrer…"
          aria-label="Filtrer l'inventaire"
          className={styles.exporter}
          style={{ minWidth: "11rem" }}
        />

        <span className={styles.espace} />

        <a
          className={styles.exporter}
          href={`/inventaire/export${requete.toString() ? `?${requete}` : ""}`}
          download
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 3v12M8 11l4 4 4-4" />
            <path d="M4 19h16" />
          </svg>
          Exporter en CSV
        </a>
      </div>

      <div className={styles.cadre}>
        {triees.length === 0 ? (
          <div className={styles.vide}>Aucun élément ne correspond à ces filtres.</div>
        ) : (
          <div className={styles.defile}>
            <table className={styles.grille}>
              <thead>
                <tr>
                  <EnteteTriable cle="client" titre="Client" colonne={colonne} sens={sens} onTri={basculer} colle />
                  <EnteteTriable cle="libelle" titre="Élément" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="type" titre="Type" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="reference" titre="Référence" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="emission" titre="Émission" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="expiration" titre="Expiration" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="jours" titre="Échéance" colonne={colonne} sens={sens} onTri={basculer} />
                </tr>
              </thead>
              <tbody>
                {triees.map((l, i) => {
                  const d = delai(l.jours);
                  return (
                    <tr key={l.id} style={{ "--i": i } as React.CSSProperties}>
                      <td className={styles.colle}>
                        <Link href={`/clients/${l.clientId}`} className={styles.lien}>
                          {l.client}
                        </Link>
                      </td>
                      <td>
                        <Link href={`/clients/${l.clientId}/elements/${l.id}`} className={styles.lien}>
                          {l.libelle}
                        </Link>
                        {l.aSecret ? (
                          <span className={`${styles.puce} ${styles.puceAccent}`} style={{ marginLeft: ".45rem" }}>
                            secret
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <span
                          className={`${styles.puce} ${
                            l.categorie === "acces" ? styles.puceAccent : styles.puceNeutre
                          }`}
                        >
                          {l.type}
                        </span>
                      </td>
                      <td className={styles.mono}>
                        {l.reference || <span className={styles.faible}>—</span>}
                      </td>
                      <td className={`${styles.num} ${styles.faible}`}>{dateCourte(l.emission)}</td>
                      <td className={styles.num}>{dateCourte(l.expiration)}</td>
                      <td className={d.classe}>{d.texte}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.pied}>
          <span>
            {triees.length} ligne{triees.length > 1 ? "s" : ""}
            {triees.length !== lignes.length ? ` sur ${lignes.length}` : ""}
          </span>
          <span>Cliquez un en-tête pour trier</span>
          <span>Les mots de passe n&apos;apparaissent ni ici ni dans l&apos;export</span>
        </div>
      </div>
    </>
  );
}

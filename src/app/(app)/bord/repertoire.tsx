"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { revelerSecret } from "../clients/[id]/elements/actions";
import { useTri } from "../tri";
import EnteteTriable from "../entete-triable";
import ActionsLigne from "./actions-ligne";
import type { LigneBord } from "./donnees";
import styles from "../tableau.module.css";

/** Cellule du mot de passe : masquée, révélée sur demande, copiable. */
function CelluleSecret({
  ligne,
  admin,
}: {
  ligne: LigneBord;
  admin: boolean;
}) {
  const [valeur, setValeur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const [enCours, demarrer] = useTransition();

  if (!ligne.aSecret || !ligne.elementId || !ligne.cleSecret) {
    return <span className={styles.faible}>—</span>;
  }
  if (!admin) {
    return <span className={styles.faible}>réservé</span>;
  }

  if (valeur === null) {
    return (
      <button
        type="button"
        className={styles.actionCellule}
        disabled={enCours}
        onClick={() =>
          demarrer(async () => {
            const r = await revelerSecret(ligne.elementId!, ligne.cleSecret!);
            setValeur(r.valeur ?? "");
          })
        }
      >
        <span className={styles.points} aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        {enCours ? "…" : "Révéler"}
      </button>
    );
  }

  return (
    <span className={styles.secretOuvert}>
      <code>{valeur || "(vide)"}</code>
      <button
        type="button"
        className={styles.actionCellule}
        onClick={() => {
          navigator.clipboard?.writeText(valeur);
          setCopie(true);
          setTimeout(() => setCopie(false), 1600);
        }}
      >
        {copie ? "copié" : "copier"}
      </button>
      <button type="button" className={styles.actionCellule} onClick={() => setValeur(null)}>
        masquer
      </button>
    </span>
  );
}

export default function Repertoire({
  lignes,
  admin,
}: {
  lignes: LigneBord[];
  admin: boolean;
}) {
  const [recherche, setRecherche] = useState("");

  const filtrees = useMemo(() => {
    const q = recherche.toLowerCase().trim();
    if (!q) return lignes;
    return lignes.filter((l) =>
      [l.nom, l.email, l.telephone, l.identifiant, l.compte, l.notes]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [lignes, recherche]);

  const { triees, colonne, sens, basculer } = useTri<LigneBord>(filtrees, "nom");

  return (
    <>
      <div className={styles.outils}>
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Rechercher un client, un email, un numéro…"
          aria-label="Rechercher"
          className={styles.champRecherche}
        />

        <span className={styles.espace} />

        <a className={styles.exporter} href="/clients/export" download>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 3v12M8 11l4 4 4-4" />
            <path d="M4 19h16" />
          </svg>
          Exporter
        </a>

        {admin ? (
          <Link href="/clients/nouveau" className={styles.ajouter}>
            + Nouveau client
          </Link>
        ) : null}
      </div>

      <div className={styles.cadre}>
        {triees.length === 0 ? (
          <div className={styles.vide}>
            {recherche ? (
              "Aucun client ne correspond à cette recherche."
            ) : (
              <>
                Le répertoire est vide.
                {admin ? (
                  <>
                    <br />
                    <Link href="/clients/nouveau" className={styles.lien}>
                      Enregistrer le premier client
                    </Link>
                  </>
                ) : null}
              </>
            )}
          </div>
        ) : (
          <div className={styles.defile}>
            <table className={styles.grille}>
              <thead>
                <tr>
                  <EnteteTriable cle="nom" titre="Client" colonne={colonne} sens={sens} onTri={basculer} colle />
                  <EnteteTriable cle="email" titre="Email" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="telephone" titre="Numéro" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="compte" titre="Compte" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="identifiant" titre="Identifiant" colonne={colonne} sens={sens} onTri={basculer} />
                  <th>
                    <span className={styles.enteteFixe}>Mot de passe</span>
                  </th>
                  <EnteteTriable cle="notes" titre="Autres informations" colonne={colonne} sens={sens} onTri={basculer} />
                  {admin ? (
                    <th className={styles.colonneActions}>
                      <span className={styles.enteteFixe}>Actions</span>
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {triees.map((l, i) => (
                  <tr key={l.id} style={{ "--i": i } as React.CSSProperties}>
                    <td className={styles.colle}>
                      <Link href={`/clients/${l.id}`} className={styles.lien}>
                        {l.nom}
                      </Link>
                      {l.autres > 0 ? (
                        <span className={`${styles.puce} ${styles.puceNeutre}`} style={{ marginLeft: ".45rem" }}>
                          +{l.autres}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      {l.email ? (
                        <a href={`mailto:${l.email}`} className={styles.lienDoux}>
                          {l.email}
                        </a>
                      ) : (
                        <span className={styles.faible}>—</span>
                      )}
                    </td>
                    <td className={styles.mono}>
                      {l.telephone ? (
                        <a href={`tel:${l.telephone.replace(/\s/g, "")}`} className={styles.lienDoux}>
                          {l.telephone}
                        </a>
                      ) : (
                        <span className={styles.faible}>—</span>
                      )}
                    </td>
                    <td>
                      {l.compte ? (
                        <span className={`${styles.puce} ${styles.puceAccent}`}>{l.compte}</span>
                      ) : (
                        <span className={styles.faible}>—</span>
                      )}
                    </td>
                    <td className={styles.mono}>
                      {l.identifiant ?? <span className={styles.faible}>—</span>}
                    </td>
                    <td>
                      <CelluleSecret ligne={l} admin={admin} />
                    </td>
                    <td className={styles.notes} title={l.notes ?? ""}>
                      {l.notes || <span className={styles.faible}>—</span>}
                    </td>
                    {admin ? (
                      <td className={styles.colonneActions}>
                        <ActionsLigne id={l.id} nom={l.nom} />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.pied}>
          <span>
            {triees.length} client{triees.length > 1 ? "s" : ""}
            {triees.length !== lignes.length ? ` sur ${lignes.length}` : ""}
          </span>
          <span>Cliquez un en-tête pour trier</span>
          {admin ? <span>Chaque mot de passe révélé est enregistré au journal</span> : null}
        </div>
      </div>
    </>
  );
}

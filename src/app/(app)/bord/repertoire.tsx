"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { revelerSecret } from "../clients/[id]/elements/actions";
import { useTri } from "../tri";
import EnteteTriable from "../entete-triable";
import ActionsLigne from "./actions-ligne";
import type { CleSecrete, LigneBord } from "./donnees";
import styles from "../tableau.module.css";

/**
 * Cellule d'un code secret : masquée, révélée sur demande, copiable.
 *
 * La valeur ne traverse le réseau qu'au clic, et ce clic part au journal.
 * Trois colonnes du tableau s'appuient dessus : MasterPin, Verificon et le
 * mot de passe.
 */
function CelluleSecret({
  elementId,
  cle,
  rempli,
  admin,
}: {
  elementId: number | null;
  cle: CleSecrete;
  rempli: boolean;
  admin: boolean;
}) {
  const [valeur, setValeur] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const [enCours, demarrer] = useTransition();

  if (!rempli || !elementId) return <span className={styles.faible}>—</span>;
  if (!admin) return <span className={styles.faible}>réservé</span>;

  if (valeur === null) {
    return (
      <button
        type="button"
        className={styles.actionCellule}
        disabled={enCours}
        onClick={() =>
          demarrer(async () => {
            const r = await revelerSecret(elementId, cle);
            setValeur(r.valeur ?? "");
          })
        }
      >
        <span className={styles.points} aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        {enCours ? "…" : "voir"}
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
        ×
      </button>
    </span>
  );
}

export default function Repertoire({ lignes, admin }: { lignes: LigneBord[]; admin: boolean }) {
  const [recherche, setRecherche] = useState("");

  const filtrees = useMemo(() => {
    const q = recherche.toLowerCase().trim();
    if (!q) return lignes;
    return lignes.filter((l) =>
      [l.nom, l.email, l.telephone, l.pernum, l.observation]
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
          placeholder="Rechercher un nom, un email, un PERNUM…"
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
            + Nouvel enregistrement
          </Link>
        ) : null}
      </div>

      <div className={styles.cadre}>
        {triees.length === 0 ? (
          <div className={styles.vide}>
            {recherche ? (
              "Aucune ligne ne correspond à cette recherche."
            ) : (
              <>
                Le répertoire est vide.
                {admin ? (
                  <>
                    <br />
                    <Link href="/clients/nouveau" className={styles.lien}>
                      Enregistrer la première ligne
                    </Link>
                  </>
                ) : null}
              </>
            )}
          </div>
        ) : (
          <div className={styles.defile}>
            <table className={`${styles.grille} ${styles.quadrille}`}>
              <thead>
                <tr>
                  <th className={`${styles.colle} ${styles.numeroLigne}`}>
                    <span className={styles.enteteFixe}>#</span>
                  </th>
                  <EnteteTriable cle="nom" titre="Nom et Prénom" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="email" titre="Email" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="pernum" titre="PERNUM" colonne={colonne} sens={sens} onTri={basculer} />
                  <th>
                    <span className={styles.enteteFixe}>MasterPin</span>
                  </th>
                  <th>
                    <span className={styles.enteteFixe}>Verificon</span>
                  </th>
                  <th>
                    <span className={styles.enteteFixe}>Mot de passe</span>
                  </th>
                  <EnteteTriable cle="telephone" titre="Numéro de tél" colonne={colonne} sens={sens} onTri={basculer} />
                  <EnteteTriable cle="observation" titre="Observation" colonne={colonne} sens={sens} onTri={basculer} />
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
                    <td className={`${styles.colle} ${styles.numeroLigne}`} data-libelle="#">{i + 1}</td>

                    <td data-libelle="Nom et Prénom" className={styles.cellulePrincipale}>
                      <Link href={`/clients/${l.id}`} className={styles.lien}>
                        {l.nom}
                      </Link>
                      {l.autres > 0 ? (
                        <span
                          className={`${styles.puce} ${styles.puceNeutre}`}
                          style={{ marginLeft: ".4rem" }}
                        >
                          +{l.autres}
                        </span>
                      ) : null}
                    </td>

                    <td data-libelle="Email">
                      {l.email ? (
                        <a href={`mailto:${l.email}`} className={styles.lienDoux}>
                          {l.email}
                        </a>
                      ) : (
                        <span className={styles.faible}>—</span>
                      )}
                    </td>

                    <td className={styles.mono} data-libelle="PERNUM">
                      {l.pernum ?? <span className={styles.faible}>—</span>}
                    </td>

                    <td data-libelle="MasterPin">
                      <CelluleSecret
                        elementId={l.elementId}
                        cle="masterpin"
                        rempli={l.secrets.masterpin}
                        admin={admin}
                      />
                    </td>
                    <td data-libelle="Verificon">
                      <CelluleSecret
                        elementId={l.elementId}
                        cle="verificon"
                        rempli={l.secrets.verificon}
                        admin={admin}
                      />
                    </td>
                    <td data-libelle="Mot de passe">
                      <CelluleSecret
                        elementId={l.elementId}
                        cle="mot_de_passe"
                        rempli={l.secrets.mot_de_passe}
                        admin={admin}
                      />
                    </td>

                    <td className={styles.mono} data-libelle="Numéro de tél">
                      {l.telephone ? (
                        <a href={`tel:${l.telephone.replace(/\s/g, "")}`} className={styles.lienDoux}>
                          {l.telephone}
                        </a>
                      ) : (
                        <span className={styles.faible}>—</span>
                      )}
                    </td>

                    <td className={styles.notes} title={l.observation ?? ""} data-libelle="Observation">
                      {l.observation || <span className={styles.faible}>—</span>}
                    </td>

                    {admin ? (
                      <td className={styles.colonneActions} data-libelle="Actions">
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
            {triees.length} ligne{triees.length > 1 ? "s" : ""}
            {triees.length !== lignes.length ? ` sur ${lignes.length}` : ""}
          </span>
          <span>Cliquez un en-tête pour trier</span>
          {admin ? <span>Chaque code révélé est enregistré au journal</span> : null}
        </div>
      </div>
    </>
  );
}

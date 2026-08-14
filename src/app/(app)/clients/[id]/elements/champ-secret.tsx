"use client";

import { useState, useTransition } from "react";
import { revelerSecret } from "./actions";
import styles from "./element.module.css";

/**
 * Champ secret.
 *
 * Trois états : masqué, révélé, en cours de saisie. La valeur en clair ne
 * traverse le réseau que sur demande explicite, et cette demande est enregistrée
 * au journal. Le lecteur ne voit jamais le bouton.
 */
export default function ChampSecret({
  elementId,
  cle,
  libelle,
  requis,
  rempli,
  aide,
  admin,
}: {
  elementId: number | null;
  cle: string;
  libelle: string;
  requis?: boolean;
  rempli: boolean;
  aide?: string;
  admin: boolean;
}) {
  const [revele, setRevele] = useState<string | null>(null);
  const [saisie, setSaisie] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function reveler() {
    if (!elementId) return;
    demarrer(async () => {
      const r = await revelerSecret(elementId, cle);
      if (r.erreur) setErreur(r.erreur);
      else setRevele(r.valeur ?? "");
    });
  }

  if (!admin) {
    return (
      <div className={styles.champ}>
        <label>{libelle}</label>
        <div className={styles.boiteSecret}>
          <span className={styles.refuse}>Réservé à l&apos;administrateur</span>
        </div>
      </div>
    );
  }

  /* création, ou remplacement demandé : champ de saisie ordinaire */
  if (saisie || !rempli) {
    return (
      <div className={styles.champ}>
        <label htmlFor={`champ_${cle}`}>
          {libelle} {requis && !rempli ? <span className={styles.req}>*</span> : null}
        </label>
        <input
          id={`champ_${cle}`}
          name={`champ_${cle}`}
          type="text"
          autoComplete="off"
          spellCheck={false}
          className={styles.mono}
          placeholder={rempli ? "Nouvelle valeur" : ""}
          autoFocus={saisie}
        />
        <span className={styles.aide}>
          {rempli ? "Laissez vide pour conserver la valeur actuelle. " : ""}
          Chiffré en base. {aide ?? ""}
        </span>
        {rempli ? (
          <button type="button" className={styles.lien} onClick={() => setSaisie(false)}>
            Annuler le remplacement
          </button>
        ) : null}
      </div>
    );
  }

  /* valeur déjà en base : masquée, révélable */
  return (
    <div className={styles.champ}>
      <label>{libelle}</label>
      <div className={styles.boiteSecret}>
        {revele === null ? (
          <span className={styles.points} aria-label="Valeur masquée">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        ) : (
          <span className={`${styles.valeurRevelee} ${styles.mono}`}>{revele || "(vide)"}</span>
        )}

        {revele === null ? (
          <button type="button" className={styles.lien} onClick={reveler} disabled={enCours}>
            {enCours ? "…" : "Révéler"}
          </button>
        ) : (
          <>
            <button
              type="button"
              className={styles.lien}
              onClick={() => navigator.clipboard?.writeText(revele)}
            >
              Copier
            </button>
            <button type="button" className={styles.lien} onClick={() => setRevele(null)}>
              Masquer
            </button>
          </>
        )}
      </div>

      {erreur ? <span className={styles.faute}>{erreur}</span> : null}
      <span className={styles.aide}>
        Chaque révélation est enregistrée au journal.{" "}
        <button type="button" className={styles.lien} onClick={() => setSaisie(true)}>
          Remplacer la valeur
        </button>
      </span>
      {/* champ vide : sans saisie, l'action conserve la valeur existante */}
      <input type="hidden" name={`champ_${cle}`} value="" />
    </div>
  );
}

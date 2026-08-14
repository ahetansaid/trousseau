"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ChampDefinition } from "@/lib/types";
import type { DonneesAffichables } from "@/lib/elements";
import type { EtatElement } from "./actions";
import ChampSecret from "./champ-secret";
import styles from "./element.module.css";

function Valider({ intitule }: { intitule: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${styles.btn} ${styles.btnPrimaire}`} disabled={pending}>
      {pending ? "Enregistrement…" : intitule}
    </button>
  );
}

export type EnteteElement = {
  libelle: string;
  dateEmission: string | null;
  dateExpiration: string | null;
  notes: string | null;
};

/**
 * Formulaire construit à partir de la définition du type.
 *
 * Aucun champ n'est écrit en dur : ajouter un champ à un type suffit à le faire
 * apparaître ici. C'est ce qui permet d'ajouter un type sans développement.
 */
export default function FormulaireElement({
  action,
  type,
  champs,
  valeurs,
  entete,
  elementId,
  admin,
  intitule,
  retour,
}: {
  action: (precedent: EtatElement, donnees: FormData) => Promise<EtatElement>;
  type: { code: string; libelle: string; categorie: string; aEcheance: boolean };
  champs: ChampDefinition[];
  valeurs: DonneesAffichables;
  entete?: EnteteElement;
  elementId: number | null;
  admin: boolean;
  intitule: string;
  retour: string;
}) {
  const [etat, envoyer] = useActionState<EtatElement, FormData>(action, {});
  const f = etat.champs ?? {};
  const lecture = !admin;

  return (
    <form action={envoyer} className={styles.carte}>
      <div className={styles.bandeauType}>
        <b>Formulaire généré depuis le type « {type.libelle} »</b>
        <span>
          · {champs.length} champ{champs.length > 1 ? "s" : ""} défini
          {champs.length > 1 ? "s" : ""} · catégorie {type.categorie}
        </span>
      </div>

      <div className={styles.form}>
        {etat.erreur ? (
          <p className={styles.erreur} role="alert">
            {etat.erreur}
          </p>
        ) : null}

        <div
          className={`${styles.champ} ${styles.champLarge} ${f.libelle ? styles.champFaute : ""}`}
        >
          <label htmlFor="libelle">
            Libellé <span className={styles.req}>*</span>
          </label>
          <input
            id="libelle"
            name="libelle"
            defaultValue={entete?.libelle ?? ""}
            disabled={lecture}
            required
            autoFocus={!entete}
            placeholder={`${type.libelle} — nom du client`}
          />
          {f.libelle ? <span className={styles.faute}>{f.libelle}</span> : null}
        </div>

        <div className={styles.champ}>
          <label htmlFor="dateEmission">Date d&apos;émission</label>
          <input
            id="dateEmission"
            name="dateEmission"
            type="date"
            defaultValue={entete?.dateEmission ?? ""}
            disabled={lecture}
          />
        </div>

        {type.aEcheance ? (
          <div className={styles.champ}>
            <label htmlFor="dateExpiration">Date d&apos;expiration</label>
            <input
              id="dateExpiration"
              name="dateExpiration"
              type="date"
              defaultValue={entete?.dateExpiration ?? ""}
              disabled={lecture}
            />
            <span className={styles.aide}>Alimente l&apos;alerte sur les échéances.</span>
          </div>
        ) : null}

        {champs.map((champ) => {
          const v = valeurs[champ.cle];

          if (champ.type === "secret") {
            return (
              <ChampSecret
                key={champ.cle}
                elementId={elementId}
                cle={champ.cle}
                libelle={champ.libelle}
                requis={champ.requis}
                rempli={v?.rempli ?? false}
                aide={champ.aide}
                admin={admin}
              />
            );
          }

          const id = `champ_${champ.cle}`;
          const faute = f[champ.cle];
          const large = champ.type === "texte_long";

          return (
            <div
              key={champ.cle}
              className={`${styles.champ} ${large ? styles.champLarge : ""} ${
                faute ? styles.champFaute : ""
              }`}
            >
              <label htmlFor={id}>
                {champ.libelle} {champ.requis ? <span className={styles.req}>*</span> : null}
              </label>

              {champ.type === "liste" ? (
                <select id={id} name={id} defaultValue={v?.valeur ?? ""} disabled={lecture}>
                  <option value="">—</option>
                  {(champ.options ?? []).map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              ) : large ? (
                <textarea id={id} name={id} defaultValue={v?.valeur ?? ""} disabled={lecture} />
              ) : (
                <input
                  id={id}
                  name={id}
                  type={champ.type === "date" ? "date" : champ.type === "url" ? "url" : "text"}
                  inputMode={champ.type === "nombre" ? "numeric" : undefined}
                  defaultValue={v?.valeur ?? ""}
                  disabled={lecture}
                />
              )}

              {faute ? <span className={styles.faute}>{faute}</span> : null}
              {champ.aide ? <span className={styles.aide}>{champ.aide}</span> : null}
            </div>
          );
        })}

        <div className={`${styles.champ} ${styles.champLarge}`}>
          <label htmlFor="notes">Notes</label>
          <textarea id="notes" name="notes" defaultValue={entete?.notes ?? ""} disabled={lecture} />
        </div>
      </div>

      {admin ? (
        <div className={styles.pied}>
          <Link href={retour} className={styles.btn}>
            Annuler
          </Link>
          <Valider intitule={intitule} />
        </div>
      ) : null}
    </form>
  );
}

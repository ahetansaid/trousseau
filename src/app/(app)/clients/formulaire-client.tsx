"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EtatFiche } from "./actions";
import type { Client } from "@/lib/db/schema";
import styles from "./fiche.module.css";

function Valider({ intitule }: { intitule: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={`${styles.btn} ${styles.btnPrimaire}`}
      disabled={pending}
    >
      {pending ? "Enregistrement…" : intitule}
    </button>
  );
}

export default function FormulaireClient({
  action,
  client,
  intitule,
  retour,
}: {
  action: (precedent: EtatFiche, donnees: FormData) => Promise<EtatFiche>;
  client?: Client;
  intitule: string;
  retour: string;
}) {
  const [etat, envoyer] = useActionState<EtatFiche, FormData>(action, {});
  const f = etat.champs ?? {};

  return (
    <form action={envoyer} className={styles.carte}>
      <div className={styles.form}>
        {etat.erreur ? (
          <p className={styles.erreur} role="alert">
            {etat.erreur}
          </p>
        ) : null}

        <div className={`${styles.champ} ${styles.champLarge} ${f.nom ? styles.champFaute : ""}`}>
          <label htmlFor="nom">
            Nom du client <span className={styles.req}>*</span>
          </label>
          <input
            id="nom"
            name="nom"
            defaultValue={client?.nom ?? ""}
            required
            autoFocus={!client}
            placeholder="SOGEBAT SARL, Marc Adjovi…"
          />
          {f.nom ? <span className={styles.faute}>{f.nom}</span> : null}
        </div>

        <div className={styles.champ}>
          <label htmlFor="type">Type</label>
          <select id="type" name="type" defaultValue={client?.type ?? "societe"}>
            <option value="societe">Société</option>
            <option value="particulier">Particulier</option>
          </select>
        </div>

        <div className={styles.champ}>
          <label htmlFor="statut">Statut</label>
          <select
            id="statut"
            name="statut"
            defaultValue={client?.statut === "inactif" ? "inactif" : "actif"}
          >
            <option value="actif">Actif</option>
            <option value="inactif">Inactif</option>
          </select>
        </div>

        <div className={styles.champ}>
          <label htmlFor="telephone">Téléphone</label>
          <input
            id="telephone"
            name="telephone"
            defaultValue={client?.telephone ?? ""}
            placeholder="+229 01 97 00 00 00"
          />
        </div>

        <div className={`${styles.champ} ${f.email ? styles.champFaute : ""}`}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={client?.email ?? ""}
            placeholder="contact@exemple.bj"
          />
          {f.email ? <span className={styles.faute}>{f.email}</span> : null}
        </div>

        <div className={styles.champ}>
          <label htmlFor="ville">Ville</label>
          <input
            id="ville"
            name="ville"
            defaultValue={client?.ville ?? ""}
            placeholder="Cotonou"
          />
        </div>

        <div className={styles.champ}>
          <label htmlFor="adresse">Adresse</label>
          <input id="adresse" name="adresse" defaultValue={client?.adresse ?? ""} />
        </div>

        <div className={`${styles.champ} ${styles.champLarge}`}>
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            name="notes"
            defaultValue={client?.notes ?? ""}
            placeholder="Ce qu'il est utile de savoir sur ce dossier."
          />
        </div>
      </div>

      <div className={styles.pied}>
        <Link href={retour} className={styles.btn}>
          Annuler
        </Link>
        <Valider intitule={intitule} />
      </div>
    </form>
  );
}

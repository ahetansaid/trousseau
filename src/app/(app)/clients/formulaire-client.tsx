"use client";

import Link from "next/link";
import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EtatFiche } from "./actions";
import type { Client } from "@/lib/db/schema";
import styles from "./fiche.module.css";

function Valider({ intitule }: { intitule: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${styles.btn} ${styles.btnPrimaire}`} disabled={pending}>
      {pending ? "Enregistrement…" : intitule}
    </button>
  );
}

export type TypeAcces = { code: string; libelle: string };

/**
 * Saisie d'un client.
 *
 * À la création, le formulaire prend aussi l'accès principal — identifiant et
 * mot de passe — pour que noter un client tienne en un seul écran. Le mot de
 * passe est chiffré à l'enregistrement, comme partout ailleurs.
 */
export default function FormulaireClient({
  action,
  client,
  intitule,
  retour,
  typesAcces = [],
}: {
  action: (precedent: EtatFiche, donnees: FormData) => Promise<EtatFiche>;
  client?: Client;
  intitule: string;
  retour: string;
  typesAcces?: TypeAcces[];
}) {
  const [etat, envoyer] = useActionState<EtatFiche, FormData>(action, {});
  const [voirPlus, setVoirPlus] = useState(false);
  const [voirMdp, setVoirMdp] = useState(false);
  const f = etat.champs ?? {};
  const creation = !client;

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
            autoFocus={creation}
            placeholder="SOGEBAT SARL, Marc Adjovi…"
          />
          {f.nom ? <span className={styles.faute}>{f.nom}</span> : null}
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
          <label htmlFor="telephone">Numéro de téléphone</label>
          <input
            id="telephone"
            name="telephone"
            defaultValue={client?.telephone ?? ""}
            placeholder="+229 01 97 00 00 00"
          />
        </div>

        {creation && typesAcces.length ? (
          <>
            <div className={styles.separateur}>
              <span>Compte d&apos;accès</span>
            </div>

            <div className={styles.champ}>
              <label htmlFor="acces_type">Type de compte</label>
              <select id="acces_type" name="acces_type" defaultValue="PERNUM">
                {typesAcces.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.libelle}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.champ}>
              <label htmlFor="acces_identifiant">Identifiant</label>
              <input
                id="acces_identifiant"
                name="acces_identifiant"
                autoComplete="off"
                placeholder="Identifiant du compte"
              />
            </div>

            <div className={`${styles.champ} ${styles.champLarge}`}>
              <label htmlFor="acces_motdepasse">Mot de passe</label>
              <div className={styles.enveloppeMdp}>
                <input
                  id="acces_motdepasse"
                  name="acces_motdepasse"
                  type={voirMdp ? "text" : "password"}
                  autoComplete="new-password"
                  spellCheck={false}
                  placeholder="Il sera chiffré à l'enregistrement"
                />
                <button
                  type="button"
                  className={styles.oeil}
                  onClick={() => setVoirMdp((v) => !v)}
                  aria-label={voirMdp ? "Masquer" : "Afficher"}
                >
                  {voirMdp ? "Masquer" : "Afficher"}
                </button>
              </div>
              <span className={styles.aide}>
                Laissez vide si ce client n&apos;a pas de compte. D&apos;autres accès et documents
                s&apos;ajoutent ensuite depuis sa fiche.
              </span>
            </div>
          </>
        ) : null}

        <div className={`${styles.champ} ${styles.champLarge}`}>
          <label htmlFor="notes">Autres informations</label>
          <textarea
            id="notes"
            name="notes"
            defaultValue={client?.notes ?? ""}
            placeholder="Ce qu'il est utile de savoir sur ce dossier."
          />
        </div>

        {/* les champs plus rares restent disponibles, sans encombrer l'écran */}
        {voirPlus || !creation ? (
          <>
            <div className={styles.champ}>
              <label htmlFor="ville">Ville</label>
              <input id="ville" name="ville" defaultValue={client?.ville ?? ""} placeholder="Cotonou" />
            </div>

            <div className={styles.champ}>
              <label htmlFor="adresse">Adresse</label>
              <input id="adresse" name="adresse" defaultValue={client?.adresse ?? ""} />
            </div>

            <div className={styles.champ}>
              <label htmlFor="type">Type de client</label>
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
          </>
        ) : (
          <button
            type="button"
            className={`${styles.champLarge} ${styles.plus}`}
            onClick={() => setVoirPlus(true)}
          >
            + Ville, adresse, type de client
          </button>
        )}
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

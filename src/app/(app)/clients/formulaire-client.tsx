"use client";

import Link from "next/link";
import { useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EtatFiche } from "./actions";
import type { Client } from "@/lib/db/schema";
import { ACCEPT_HTML } from "@/lib/fichiers-const";
import styles from "./fiche.module.css";

function taille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}

function Valider({ intitule }: { intitule: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${styles.btn} ${styles.btnPrimaire}`} disabled={pending}>
      {pending ? "Enregistrement…" : intitule}
    </button>
  );
}

export type TypeAcces = { code: string; libelle: string };

/** Le compte d'accès déjà enregistré, s'il y en a un. */
export type AccesExistant = {
  code: string;
  identifiant: string;
  aMotDePasse: boolean;
};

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
  acces,
}: {
  action: (precedent: EtatFiche, donnees: FormData) => Promise<EtatFiche>;
  client?: Client;
  intitule: string;
  retour: string;
  typesAcces?: TypeAcces[];
  acces?: AccesExistant | null;
}) {
  const [etat, envoyer] = useActionState<EtatFiche, FormData>(action, {});
  const [voirPlus, setVoirPlus] = useState(false);
  const [voirMdp, setVoirMdp] = useState(false);
  const [piece, setPiece] = useState<{ nom: string; taille: number } | null>(null);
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

        {typesAcces.length ? (
          <>
            <div className={styles.separateur}>
              <span>Compte d&apos;accès</span>
            </div>

            <div className={styles.champ}>
              <label htmlFor="acces_type">Type de compte</label>
              <select
                id="acces_type"
                name="acces_type"
                defaultValue={acces?.code ?? "PERNUM"}
              >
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
                defaultValue={acces?.identifiant ?? ""}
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
                  placeholder={
                    acces?.aMotDePasse
                      ? "Enregistré — saisir pour remplacer"
                      : "Il sera chiffré à l'enregistrement"
                  }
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
                {acces?.aMotDePasse
                  ? "Un mot de passe est déjà enregistré. Laissez ce champ vide pour le conserver."
                  : "Laissez vide si ce client n'a pas de compte. D'autres accès et documents s'ajoutent depuis sa fiche."}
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

        <div className={`${styles.champ} ${styles.champLarge}`}>
          <label htmlFor="piece">Pièce jointe</label>
          <label className={`${styles.depot} ${piece ? styles.depotRempli : ""}`} htmlFor="piece">
            <input
              id="piece"
              name="piece"
              type="file"
              accept={ACCEPT_HTML}
              className={styles.inputFichier}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPiece(f ? { nom: f.name, taille: f.size } : null);
              }}
            />
            {piece ? (
              <>
                <strong>{piece.nom}</strong>
                <span>{taille(piece.taille)} — cliquez pour changer</span>
              </>
            ) : (
              <>
                <strong>Choisir un fichier</strong>
                <span>Scan ou photo — PDF, JPEG, PNG. 5 Mo au plus.</span>
              </>
            )}
          </label>
          {f.fichier ? <span className={styles.faute}>{f.fichier}</span> : null}
          {piece && piece.taille > 5 * 1024 * 1024 ? (
            <span className={styles.faute}>Ce fichier dépasse 5 Mo et sera refusé.</span>
          ) : null}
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

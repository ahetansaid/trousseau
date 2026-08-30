"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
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

/** Ce qui est déjà enregistré pour ce client, pour pré-remplir. */
export type AccesExistant = {
  pernum: string;
  masterpin: boolean;
  verificon: boolean;
  motDePasse: boolean;
};

/** Champ de code secret : masqué, avec bascule d'affichage. */
function ChampCode({
  nom,
  libelle,
  dejaRempli,
}: {
  nom: string;
  libelle: string;
  dejaRempli: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={styles.champ}>
      <label htmlFor={nom}>{libelle}</label>
      <div className={styles.enveloppeMdp}>
        <input
          id={nom}
          name={nom}
          type={visible ? "text" : "password"}
          autoComplete="off"
          spellCheck={false}
          placeholder={dejaRempli ? "Enregistré — saisir pour remplacer" : ""}
        />
        <button
          type="button"
          className={styles.oeil}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer" : "Afficher"}
        >
          {visible ? "Masquer" : "Afficher"}
        </button>
      </div>
      {dejaRempli ? (
        <span className={styles.aide}>Laissez vide pour conserver la valeur actuelle.</span>
      ) : null}
    </div>
  );
}

/**
 * Saisie d'une ligne du répertoire.
 *
 * Les champs suivent l'ordre exact des colonnes du tableau, pour qu'on
 * retrouve à la saisie ce qu'on lit à l'écran. Les trois codes du compte
 * PERNUM sont chiffrés à l'enregistrement.
 */
export default function FormulaireClient({
  action,
  client,
  intitule,
  retour,
  acces,
}: {
  action: (precedent: EtatFiche, donnees: FormData) => Promise<EtatFiche>;
  client?: Client;
  intitule: string;
  retour: string;
  acces?: AccesExistant | null;
}) {
  const [etat, envoyer] = useActionState<EtatFiche, FormData>(action, {});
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
            Nom et Prénom <span className={styles.req}>*</span>
          </label>
          <input
            id="nom"
            name="nom"
            defaultValue={client?.nom ?? ""}
            required
            autoFocus={creation}
            placeholder="Hadi Landou"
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
            placeholder="nom@exemple.com"
          />
          {f.email ? <span className={styles.faute}>{f.email}</span> : null}
        </div>

        <div className={styles.champ}>
          <label htmlFor="pernum_pernum">PERNUM</label>
          <input
            id="pernum_pernum"
            name="pernum_pernum"
            autoComplete="off"
            defaultValue={acces?.pernum ?? ""}
            placeholder="Numéro PERNUM"
          />
        </div>

        <ChampCode nom="pernum_masterpin" libelle="MasterPin" dejaRempli={acces?.masterpin ?? false} />
        <ChampCode nom="pernum_verificon" libelle="Verificon" dejaRempli={acces?.verificon ?? false} />
        <ChampCode
          nom="pernum_motdepasse"
          libelle="Mot de passe"
          dejaRempli={acces?.motDePasse ?? false}
        />

        <div className={styles.champ}>
          <label htmlFor="telephone">Numéro de tél</label>
          <input
            id="telephone"
            name="telephone"
            defaultValue={client?.telephone ?? ""}
            placeholder="+229 01 97 00 00 00"
          />
        </div>

        <div className={`${styles.champ} ${styles.champLarge}`}>
          <label htmlFor="notes">Observation</label>
          <textarea
            id="notes"
            name="notes"
            defaultValue={client?.notes ?? ""}
            placeholder="Ce qu'il est utile de retenir sur cette ligne."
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
                const fichier = e.target.files?.[0];
                setPiece(fichier ? { nom: fichier.name, taille: fichier.size } : null);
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

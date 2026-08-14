"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { seConnecter, type EtatConnexion } from "./actions";
import styles from "./connexion.module.css";

function Bouton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={`${styles.valider} ${pending ? styles.enCours : ""}`}
      disabled={pending}
    >
      {pending ? "Vérification…" : "Se connecter"}
    </button>
  );
}

export default function Formulaire() {
  const [etat, action] = useActionState<EtatConnexion, FormData>(seConnecter, {});
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className={styles.form}>
      <div className={styles.champ}>
        <label htmlFor="email">Adresse email</label>
        <div className={styles.enveloppe}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            autoFocus
            placeholder="vous@exemple.bj"
          />
        </div>
      </div>

      <div className={styles.champ}>
        <label htmlFor="motDePasse">Mot de passe</label>
        <div className={styles.enveloppe}>
          <input
            id="motDePasse"
            name="motDePasse"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className={styles.oeil}
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            {visible ? "Masquer" : "Afficher"}
          </button>
        </div>
      </div>

      {etat.erreur ? (
        <p className={styles.erreur} role="alert" key={etat.erreur}>
          {etat.erreur}
        </p>
      ) : null}

      <Bouton />
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { seConnecter, type EtatConnexion } from "./actions";
import styles from "./connexion.module.css";

function Bouton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.valider} disabled={pending}>
      {pending ? "Vérification…" : "Se connecter"}
    </button>
  );
}

export default function Formulaire() {
  const [etat, action] = useActionState<EtatConnexion, FormData>(seConnecter, {});

  return (
    <form action={action} className={styles.form}>
      <div className={styles.champ}>
        <label htmlFor="email">Adresse email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
        />
      </div>

      <div className={styles.champ}>
        <label htmlFor="motDePasse">Mot de passe</label>
        <input
          id="motDePasse"
          name="motDePasse"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      {etat.erreur ? (
        <p className={styles.erreur} role="alert">
          {etat.erreur}
        </p>
      ) : null}

      <Bouton />
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { changerMotDePasse, type EtatMotDePasse } from "./actions";
import styles from "./compte.module.css";

function Valider() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.valider} disabled={pending}>
      {pending ? "Enregistrement…" : "Changer le mot de passe"}
    </button>
  );
}

const REGLES = [
  { test: (v: string) => v.length >= 12, texte: "au moins 12 caractères" },
  { test: (v: string) => /[a-z]/.test(v), texte: "une minuscule" },
  { test: (v: string) => /[A-Z]/.test(v), texte: "une majuscule" },
  { test: (v: string) => /[0-9]/.test(v), texte: "un chiffre" },
];

export default function FormulaireMotDePasse() {
  const [etat, envoyer] = useActionState<EtatMotDePasse, FormData>(changerMotDePasse, {});
  const [nouveau, setNouveau] = useState("");
  const [visible, setVisible] = useState(false);

  return (
    <form action={envoyer} className={styles.form}>
      <div className={`${styles.champ} ${etat.champ === "actuel" ? styles.faux : ""}`}>
        <label htmlFor="actuel">Mot de passe actuel</label>
        <input id="actuel" name="actuel" type="password" autoComplete="current-password" required />
      </div>

      <div className={`${styles.champ} ${etat.champ === "nouveau" ? styles.faux : ""}`}>
        <label htmlFor="nouveau">Nouveau mot de passe</label>
        <div className={styles.enveloppe}>
          <input
            id="nouveau"
            name="nouveau"
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            required
            value={nouveau}
            onChange={(e) => setNouveau(e.target.value)}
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

        <ul className={styles.regles}>
          {REGLES.map((r) => {
            const ok = r.test(nouveau);
            return (
              <li key={r.texte} className={ok ? styles.regleOk : ""}>
                <span aria-hidden="true">{ok ? "✓" : "○"}</span> {r.texte}
              </li>
            );
          })}
        </ul>
      </div>

      <div className={`${styles.champ} ${etat.champ === "confirmation" ? styles.faux : ""}`}>
        <label htmlFor="confirmation">Confirmer le nouveau mot de passe</label>
        <input
          id="confirmation"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>

      {etat.erreur ? (
        <p className={styles.erreur} role="alert">
          {etat.erreur}
        </p>
      ) : null}
      {etat.message ? (
        <p className={styles.succes} role="status">
          {etat.message}
        </p>
      ) : null}

      <Valider />
    </form>
  );
}

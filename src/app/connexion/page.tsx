import { redirect } from "next/navigation";
import { lireSession } from "@/lib/auth/session";
import Formulaire from "./formulaire";
import styles from "./connexion.module.css";

export const metadata = { title: "Connexion — Trousseau" };

/** Trois fiches abstraites, sans faux texte : des barres qui suggèrent une fiche client. */
function Fiches() {
  return (
    <div className={styles.pile} aria-hidden="true">
      <div className={styles.fiche}>
        <div className={styles.ligneFiche}>
          <span className={styles.pastille} />
          <span className={`${styles.barre} ${styles.moyenne}`} />
        </div>
        <span className={`${styles.barre} ${styles.pleine}`} />
        <span className={`${styles.barre} ${styles.courte} ${styles.accent}`} />
      </div>

      <div className={styles.fiche}>
        <div className={styles.ligneFiche}>
          <span className={styles.pastille} />
          <span className={`${styles.barre} ${styles.courte}`} />
        </div>
        <div className={styles.ligneFiche}>
          <span className={styles.points}>
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        </div>
      </div>

      <div className={styles.fiche}>
        <div className={styles.ligneFiche}>
          <span className={styles.pastille} />
          <span className={`${styles.barre} ${styles.moyenne}`} />
        </div>
        <span className={`${styles.barre} ${styles.pleine}`} />
      </div>
    </div>
  );
}

export default async function PageConnexion() {
  if (await lireSession()) redirect("/bord");

  return (
    <main className={styles.page}>
      <section className={styles.decor}>
        <div className={styles.marque}>
          <span className={styles.nom}>Trousseau</span>
          <span className={styles.sous}>Répertoire clients</span>
        </div>

        <Fiches />

        <div className={styles.argument}>
          <span className={styles.argumentTitre}>
            Ce que vous détenez pour vos clients, à un endroit
          </span>
          <span className={styles.argumentTexte}>
            Documents administratifs, accès, échéances. Les mots de passe sont chiffrés en base
            et ne s&apos;affichent que sur demande — chaque consultation est enregistrée.
          </span>
        </div>
      </section>

      <section className={styles.cote}>
        <div className={styles.boite}>
          <div className={styles.marqueMobile}>
            <span className={styles.nom}>Trousseau</span>
            <span className={styles.sous}>Répertoire clients</span>
          </div>

          <div className={styles.accroche}>
            <h1>Connexion</h1>
            <p>Accès réservé. Chaque tentative est enregistrée.</p>
          </div>

          <Formulaire />

          <p className={styles.pied}>
            Mot de passe perdu ? Il n&apos;est pas récupérable : un nouveau doit être généré
            depuis le poste d&apos;administration.
          </p>
        </div>
      </section>
    </main>
  );
}

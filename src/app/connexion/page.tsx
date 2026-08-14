import Image from "next/image";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/auth/session";
import Formulaire from "./formulaire";
import styles from "./connexion.module.css";

export const metadata = { title: "Connexion — Trousseau" };

export default async function PageConnexion() {
  if (await lireSession()) redirect("/bord");

  return (
    <main className={styles.page}>
      <section className={styles.decor}>
        <Image
          src="/classeurs.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 54rem) 0px, 52vw"
          className={styles.photo}
        />

        <div className={styles.contenuDecor}>
          <div className={styles.marque}>
            <span className={styles.nom}>Trousseau</span>
            <span className={styles.sous}>Répertoire clients</span>
          </div>

          <span className={styles.filet} />

          <div className={styles.argument}>
            <span className={styles.argumentTitre}>
              Ce que vous détenez pour vos clients, ailleurs que dans un classeur
            </span>
            <span className={styles.argumentTexte}>
              Documents administratifs, accès, échéances. Les mots de passe sont chiffrés en base
              et ne s&apos;affichent que sur demande — chaque consultation est enregistrée.
            </span>
          </div>
        </div>

        <span className={styles.credit}>Photographie : Pexels</span>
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

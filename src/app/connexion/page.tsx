import { redirect } from "next/navigation";
import { lireSession } from "@/lib/auth/session";
import Formulaire from "./formulaire";
import styles from "./connexion.module.css";

export const metadata = { title: "Connexion — Trousseau" };

export default async function PageConnexion() {
  if (await lireSession()) redirect("/bord");

  return (
    <main className={styles.page}>
      <div className={styles.boite}>
        <div className={styles.marque}>
          <span className={styles.nom}>Trousseau</span>
          <span className={styles.sous}>Répertoire clients</span>
        </div>

        <div className={styles.carte}>
          <Formulaire />
        </div>

        <p className={styles.pied}>
          Accès réservé. Toute tentative de connexion est enregistrée.
        </p>
      </div>
    </main>
  );
}

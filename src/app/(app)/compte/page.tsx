import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { utilisateur } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { dateFr } from "@/lib/format";
import FormulaireMotDePasse from "./formulaire-mot-de-passe";
import styles from "./compte.module.css";

export const metadata = { title: "Mon compte — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageCompte() {
  const moi = await exigerUtilisateur();
  const [compte] = await db
    .select({
      nom: utilisateur.nom,
      email: utilisateur.email,
      role: utilisateur.role,
      derniereConnexion: utilisateur.derniereConnexion,
    })
    .from(utilisateur)
    .where(eq(utilisateur.id, moi.id))
    .limit(1);

  return (
    <div className={styles.zone}>
      <h1 className={styles.titre}>Mon compte</h1>
      <p className={styles.sous}>
        Changez votre mot de passe. Les autres appareils encore connectés seront déconnectés.
      </p>

      <div className={styles.identite}>
        <span className={styles.identiteNom}>{compte.nom}</span>
        <span className={styles.identiteLigne}>{compte.email}</span>
        {compte.derniereConnexion ? (
          <span className={styles.identiteLigne}>
            Dernière connexion : {dateFr(compte.derniereConnexion)}
          </span>
        ) : null}
        <span className={styles.role}>
          {compte.role === "admin" ? "Administrateur" : "Lecteur"}
        </span>
      </div>

      <FormulaireMotDePasse />
    </div>
  );
}

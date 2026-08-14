import Link from "next/link";
import { exigerAdminPage } from "@/lib/auth/garde";
import { creerClient } from "../actions";
import FormulaireClient from "../formulaire-client";
import styles from "../fiche.module.css";

export const metadata = { title: "Nouveau client — Trousseau" };

export default async function PageNouveauClient() {
  await exigerAdminPage();

  return (
    <div className={styles.zone}>
      <Link href="/clients" className={styles.retour}>
        <span className={styles.f}>←</span> Tous les clients
      </Link>
      <h1 className={styles.titre}>Nouveau client</h1>
      <FormulaireClient action={creerClient} intitule="Créer le client" retour="/clients" />
    </div>
  );
}

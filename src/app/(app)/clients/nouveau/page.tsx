import Link from "next/link";
import { exigerAdminPage } from "@/lib/auth/garde";
import { creerClient } from "../actions";
import FormulaireClient from "../formulaire-client";
import styles from "../fiche.module.css";

export const metadata = { title: "Nouvel enregistrement — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageNouveauClient() {
  await exigerAdminPage();

  return (
    <div className={styles.zone}>
      <Link href="/bord" className={styles.retour}>
        <span className={styles.f}>←</span> Répertoire
      </Link>
      <h1 className={styles.titre}>Nouvel enregistrement</h1>
      <FormulaireClient action={creerClient} intitule="Enregistrer" retour="/bord" />
    </div>
  );
}

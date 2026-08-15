import { exigerUtilisateur } from "@/lib/auth/garde";
import { lireBord } from "./donnees";
import Repertoire from "./repertoire";
import styles from "./bord.module.css";

export const metadata = { title: "Répertoire — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageBord() {
  const moi = await exigerUtilisateur();
  const lignes = await lireBord();

  return (
    <div className={styles.large}>
      <div className={styles.tete}>
        <h1>Répertoire</h1>
        <span className={styles.date}>
          {lignes.length} client{lignes.length > 1 ? "s" : ""}
        </span>
      </div>

      <Repertoire lignes={lignes} admin={moi.role === "admin"} />
    </div>
  );
}

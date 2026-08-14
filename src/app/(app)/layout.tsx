import { exigerUtilisateur } from "@/lib/auth/garde";
import Rail from "./rail";
import Guide from "./guide/guide";
import styles from "./shell.module.css";

/**
 * Toutes les pages de ce segment exigent une session valide.
 * La garde s'exécute côté serveur avant tout rendu.
 */
export default async function LayoutApplication({
  children,
}: {
  children: React.ReactNode;
}) {
  const utilisateur = await exigerUtilisateur();

  return (
    <div className={styles.app}>
      <Rail utilisateur={utilisateur} />
      <main className={styles.contenu}>{children}</main>
      <Guide admin={utilisateur.role === "admin"} />
    </div>
  );
}

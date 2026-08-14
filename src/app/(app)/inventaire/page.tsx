import { exigerUtilisateur } from "@/lib/auth/garde";
import { lireInventaire } from "./donnees";
import TableauInventaire from "./tableau-inventaire";
import styles from "../clients/clients.module.css";

export const metadata = { title: "Inventaire — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageInventaire() {
  await exigerUtilisateur();
  const lignes = await lireInventaire();

  const expires = lignes.filter((l) => l.jours !== null && l.jours < 0).length;
  const proches = lignes.filter((l) => l.jours !== null && l.jours >= 0 && l.jours <= 30).length;

  return (
    <div style={{ maxWidth: "72rem", animation: "monter .55s var(--ressort) both" }}>
      <div className={styles.tete}>
        <h1>Inventaire</h1>
      </div>

      <p className={styles.compte}>
        {lignes.length === 0
          ? "Aucun élément enregistré pour l'instant."
          : `${lignes.length} élément${lignes.length > 1 ? "s" : ""} détenu${
              lignes.length > 1 ? "s" : ""
            } pour vos clients` +
            (expires ? ` · ${expires} expiré${expires > 1 ? "s" : ""}` : "") +
            (proches ? ` · ${proches} sous 30 jours` : "")}
      </p>

      {lignes.length ? (
        <TableauInventaire lignes={lignes} />
      ) : (
        <div className={styles.vide}>
          <p style={{ margin: 0 }}>
            L&apos;inventaire se remplira à mesure que vous rattacherez des documents et des accès
            à vos clients.
          </p>
        </div>
      )}
    </div>
  );
}

import styles from "./a-venir.module.css";

/**
 * Écran d'attente pour les segments dont l'étape n'est pas encore réalisée.
 * Évite les liens morts dans le rail. Chaque page le remplace à son étape.
 */
export default function AVenir({
  titre,
  etape,
  contenu,
}: {
  titre: string;
  etape: string;
  contenu: string;
}) {
  return (
    <div className={styles.zone}>
      <h1 className={styles.titre}>{titre}</h1>
      <div className={styles.carte}>
        <span className={styles.etape}>{etape}</span>
        <p className={styles.texte}>{contenu}</p>
      </div>
    </div>
  );
}

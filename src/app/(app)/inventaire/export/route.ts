import { exigerUtilisateur } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { fabriquerCsv, reponseCsv, dateFichier } from "@/lib/csv";
import { lireInventaire } from "../donnees";

export const dynamic = "force-dynamic";

/**
 * Export de l'inventaire.
 *
 * Les mêmes filtres que la grille, appliqués côté serveur pour que le fichier
 * corresponde exactement à ce qui est affiché. Aucun champ secret n'y figure :
 * la colonne « référence » vient de referenceDe, qui les écarte.
 */
export async function GET(requete: Request) {
  const moi = await exigerUtilisateur();
  const url = new URL(requete.url);
  const categorie = url.searchParams.get("categorie") ?? "";
  const echeance = url.searchParams.get("echeance") ?? "";
  const q = (url.searchParams.get("q") ?? "").toLowerCase().trim();

  let lignes = await lireInventaire();

  if (categorie) lignes = lignes.filter((l) => l.categorie === categorie);
  if (echeance === "expire") lignes = lignes.filter((l) => l.jours !== null && l.jours < 0);
  if (echeance === "30") lignes = lignes.filter((l) => l.jours !== null && l.jours >= 0 && l.jours <= 30);
  if (echeance === "90") lignes = lignes.filter((l) => l.jours !== null && l.jours >= 0 && l.jours <= 90);
  if (echeance === "sans") lignes = lignes.filter((l) => l.jours === null);
  if (q) {
    lignes = lignes.filter(
      (l) =>
        l.libelle.toLowerCase().includes(q) ||
        l.client.toLowerCase().includes(q) ||
        l.type.toLowerCase().includes(q) ||
        l.reference.toLowerCase().includes(q),
    );
  }

  const csv = fabriquerCsv(
    ["Client", "Élément", "Catégorie", "Type", "Référence", "Émission", "Expiration", "Échéance"],
    lignes.map((l) => [
      l.client,
      l.libelle,
      l.categorie === "acces" ? "Accès" : l.categorie === "document" ? "Document" : "Autre",
      l.type,
      l.reference,
      l.emission,
      l.expiration,
      l.jours === null
        ? "sans échéance"
        : l.jours < 0
          ? `expiré depuis ${Math.abs(l.jours)} jours`
          : `dans ${l.jours} jours`,
    ]),
  );

  await noter({
    utilisateurId: moi.id,
    action: "export",
    cible: "element",
    details: { lignes: lignes.length, filtre: { categorie, echeance, q } },
  });

  return reponseCsv(`trousseau-inventaire-${dateFichier()}.csv`, csv);
}

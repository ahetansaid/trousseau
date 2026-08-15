import { exigerUtilisateur } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { fabriquerCsv, reponseCsv, dateFichier, dateIso } from "@/lib/csv";
import { lireClients } from "../donnees";

export const dynamic = "force-dynamic";

/**
 * Export du portefeuille au format CSV.
 *
 * Mêmes données que l'écran, par la même fonction : le fichier ne peut pas
 * diverger de ce qui est affiché. Aucune valeur de champ secret n'y figure —
 * les mots de passe ne quittent l'application que par la révélation unitaire,
 * qui est tracée.
 *
 * L'export lui-même est enregistré : sortir tout le portefeuille d'un coup
 * n'est pas une consultation ordinaire.
 */
export async function GET(requete: Request) {
  const moi = await exigerUtilisateur();
  const p = new URL(requete.url).searchParams;
  const filtre = {
    q: p.get("q") ?? undefined,
    ville: p.get("ville") ?? undefined,
    archives: p.get("archives") ?? undefined,
  };

  const lignes = await lireClients(filtre);

  const csv = fabriquerCsv(
    [
      "Client",
      "Type",
      "Ville",
      "Téléphone",
      "Email",
      "Adresse",
      "Statut",
      "Documents",
      "Accès",
      "Prochaine échéance",
      "Au répertoire depuis",
    ],
    lignes.map((l) => [
      l.nom,
      l.type === "particulier" ? "Particulier" : "Société",
      l.ville,
      l.telephone,
      l.email,
      l.adresse,
      l.statut,
      l.documents,
      l.acces,
      l.prochaine,
      dateIso(l.creeLe),
    ]),
  );

  await noter({
    utilisateurId: moi.id,
    action: "export",
    cible: "client",
    details: { lignes: lignes.length, filtre },
  });

  return reponseCsv(`trousseau-clients-${dateFichier()}.csv`, csv);
}

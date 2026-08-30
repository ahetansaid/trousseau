import { exigerUtilisateur } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { fabriquerCsv, reponseCsv, dateFichier } from "@/lib/csv";
import { lireBord } from "../../bord/donnees";

export const dynamic = "force-dynamic";

/**
 * Export du répertoire au format CSV.
 *
 * Mêmes colonnes que le tableau, à une exception près : MasterPin, Verificon et
 * le mot de passe ne sortent pas. Ils indiquent seulement s'ils sont
 * renseignés. Ces codes ne quittent l'application que par la révélation
 * unitaire, qui est tracée — un fichier posé dans un dossier de
 * téléchargements ne serait plus protégé par rien.
 *
 * L'export lui-même est enregistré : sortir tout le répertoire d'un coup
 * n'est pas une consultation ordinaire.
 */
export async function GET(requete: Request) {
  const moi = await exigerUtilisateur();
  const avecArchives = new URL(requete.url).searchParams.get("archives") === "1";

  const lignes = await lireBord(avecArchives);
  const oui = (v: boolean) => (v ? "renseigné" : "");

  const csv = fabriquerCsv(
    [
      "Nom et Prénom",
      "Email",
      "PERNUM",
      "MasterPin",
      "Verificon",
      "Mot de passe",
      "Numéro de tél",
      "Observation",
    ],
    lignes.map((l) => [
      l.nom,
      l.email,
      l.pernum,
      oui(l.secrets.masterpin),
      oui(l.secrets.verificon),
      oui(l.secrets.mot_de_passe),
      l.telephone,
      l.observation,
    ]),
  );

  await noter({
    utilisateurId: moi.id,
    action: "export",
    cible: "client",
    details: { lignes: lignes.length, avecArchives },
  });

  return reponseCsv(`trousseau-repertoire-${dateFichier()}.csv`, csv);
}

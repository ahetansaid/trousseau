import { and, asc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { fabriquerCsv, reponseCsv, dateFichier } from "@/lib/csv";

export const dynamic = "force-dynamic";

/**
 * Export du portefeuille au format CSV.
 *
 * Ne sort que ce qui est déjà visible à l'écran : identité, compteurs et
 * prochaine échéance. Aucune valeur de champ secret ne passe par ici — les
 * mots de passe ne quittent l'application que par la révélation unitaire,
 * qui est tracée.
 *
 * L'export lui-même est enregistré au journal : sortir tout le portefeuille
 * d'un coup est une action qui mérite de laisser une trace.
 */
export async function GET(requete: Request) {
  const moi = await exigerUtilisateur();
  const url = new URL(requete.url);
  const q = url.searchParams.get("q");
  const ville = url.searchParams.get("ville");
  const archives = url.searchParams.get("archives");

  const conditions = [];
  if (!archives) conditions.push(ne(client.statut, "archive"));
  if (ville) conditions.push(eq(client.ville, ville));
  if (q) {
    const motif = `%${q}%`;
    conditions.push(
      or(
        ilike(client.nom, motif),
        ilike(client.ville, motif),
        ilike(client.telephone, motif),
        ilike(client.email, motif),
      ),
    );
  }

  const lignes = await db
    .select({
      nom: client.nom,
      type: client.type,
      ville: client.ville,
      telephone: client.telephone,
      email: client.email,
      adresse: client.adresse,
      statut: client.statut,
      creeLe: client.creeLe,
      documents: sql<number>`(
        select count(*)::int from ${element}
        join ${typeElement} on ${typeElement.id} = ${element.typeElementId}
        where ${element.clientId} = ${client.id}
          and ${element.statut} <> 'archive' and ${typeElement.categorie} = 'document'
      )`,
      acces: sql<number>`(
        select count(*)::int from ${element}
        join ${typeElement} on ${typeElement.id} = ${element.typeElementId}
        where ${element.clientId} = ${client.id}
          and ${element.statut} <> 'archive' and ${typeElement.categorie} = 'acces'
      )`,
      prochaine: sql<string | null>`(
        select min(${element.dateExpiration})::text from ${element}
        where ${element.clientId} = ${client.id}
          and ${element.statut} <> 'archive' and ${element.dateExpiration} is not null
      )`,
    })
    .from(client)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(client.nom));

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
      l.creeLe.toISOString().slice(0, 10),
    ]),
  );

  await noter({
    utilisateurId: moi.id,
    action: "export",
    cible: "client",
    details: { lignes: lignes.length, filtre: { q, ville, archives } },
  });

  return reponseCsv(`trousseau-clients-${dateFichier()}.csv`, csv);
}

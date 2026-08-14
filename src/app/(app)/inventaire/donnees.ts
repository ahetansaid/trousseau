import "server-only";
import { asc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { joursAvant, lireChamps, referenceDe, type Donnees } from "@/lib/elements";
import type { LigneElement } from "./tableau-inventaire";

/**
 * L'inventaire complet, mis à plat pour l'affichage en grille.
 *
 * La référence affichée est le premier champ non secret renseigné : le numéro
 * du RCCM, le nom de la banque, le domaine. Jamais un mot de passe — la
 * fonction referenceDe ignore les champs secrets par construction.
 */
export async function lireInventaire(): Promise<LigneElement[]> {
  const lignes = await db
    .select({
      id: element.id,
      clientId: client.id,
      client: client.nom,
      libelle: element.libelle,
      emission: element.dateEmission,
      expiration: element.dateExpiration,
      statut: element.statut,
      donnees: element.donnees,
      categorie: typeElement.categorie,
      type: typeElement.libelle,
      champs: typeElement.champs,
    })
    .from(element)
    .innerJoin(client, eq(element.clientId, client.id))
    .innerJoin(typeElement, eq(element.typeElementId, typeElement.id))
    .where(ne(element.statut, "archive"))
    .orderBy(asc(client.nom), asc(typeElement.ordre));

  return lignes.map((l) => {
    const champs = lireChamps(l.champs);
    return {
      id: l.id,
      clientId: l.clientId,
      client: l.client,
      categorie: l.categorie,
      type: l.type,
      libelle: l.libelle,
      reference: referenceDe(champs, (l.donnees ?? {}) as Donnees),
      aSecret: champs.some((c) => c.type === "secret"),
      emission: l.emission,
      expiration: l.expiration,
      jours: joursAvant(l.expiration),
      statut: l.statut,
    };
  });
}

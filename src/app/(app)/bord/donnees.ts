import "server-only";
import { asc, eq, ne, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { estChiffre } from "@/lib/crypto/secrets";
import { lireChamps, type Donnees } from "@/lib/elements";

export type LigneBord = {
  id: number;
  nom: string;
  email: string | null;
  telephone: string | null;
  notes: string | null;
  statut: string;
  /** Le compte d'accès principal, s'il existe. */
  elementId: number | null;
  compte: string | null;
  identifiant: string | null;
  cleSecret: string | null;
  aSecret: boolean;
  autres: number;
};

/**
 * Le répertoire tel qu'il s'affiche au tableau de bord : une ligne par client,
 * avec son accès principal.
 *
 * L'accès principal est le premier élément de catégorie « accès ». Les autres
 * éléments sont comptés, et se consultent depuis la fiche. Aucune valeur
 * secrète n'est renvoyée ici : seulement l'indication qu'il en existe une, et
 * la clé du champ pour pouvoir la demander plus tard.
 */
export async function lireBord(inclureArchives = false): Promise<LigneBord[]> {
  const clients = await db
    .select({
      id: client.id,
      nom: client.nom,
      email: client.email,
      telephone: client.telephone,
      notes: client.notes,
      statut: client.statut,
    })
    .from(client)
    .where(inclureArchives ? undefined : ne(client.statut, "archive"))
    .orderBy(asc(client.nom));

  if (!clients.length) return [];

  const elements = await db
    .select({
      id: element.id,
      clientId: element.clientId,
      donnees: element.donnees,
      categorie: typeElement.categorie,
      typeLibelle: typeElement.libelle,
      ordre: typeElement.ordre,
      champs: typeElement.champs,
    })
    .from(element)
    .innerJoin(typeElement, eq(element.typeElementId, typeElement.id))
    .where(ne(element.statut, "archive"))
    .orderBy(asc(typeElement.ordre));

  const parClient = new Map<number, typeof elements>();
  for (const e of elements) {
    const liste = parClient.get(e.clientId) ?? [];
    liste.push(e);
    parClient.set(e.clientId, liste);
  }

  return clients.map((c) => {
    const siens = parClient.get(c.id) ?? [];
    const acces = siens.find((e) => e.categorie === "acces");

    if (!acces) {
      return {
        ...c,
        elementId: null,
        compte: null,
        identifiant: null,
        cleSecret: null,
        aSecret: false,
        autres: siens.length,
      };
    }

    const champs = lireChamps(acces.champs);
    const donnees = (acces.donnees ?? {}) as Donnees;
    const champIdentifiant = champs.find((ch) => ch.type !== "secret" && donnees[ch.cle]);
    const champSecret = champs.find((ch) => ch.type === "secret");

    return {
      ...c,
      elementId: acces.id,
      compte: acces.typeLibelle,
      identifiant: champIdentifiant ? String(donnees[champIdentifiant.cle]) : null,
      cleSecret: champSecret?.cle ?? null,
      aSecret: Boolean(champSecret && estChiffre(donnees[champSecret.cle])),
      autres: siens.length - 1,
    };
  });
}

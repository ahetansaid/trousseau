import "server-only";
import { and, asc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { joursAvant } from "@/lib/elements";

export type FiltreClients = { q?: string; ville?: string; archives?: string };

export type LigneClient = {
  id: number;
  nom: string;
  type: string;
  ville: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  statut: string;
  creeLe: Date | string;
  documents: number;
  acces: number;
  elements: number;
  prochaine: string | null;
  jours: number | null;
};

/**
 * Le portefeuille, avec ses compteurs et sa prochaine échéance.
 *
 * Deux requêtes puis une fusion en mémoire, plutôt que des sous-requêtes
 * corrélées écrites à la main. La première version le faisait ainsi et
 * produisait un « id » non qualifié dans la jointure : PostgreSQL refusait la
 * requête pour ambiguïté. Passer par l'API de Drizzle qualifie les colonnes
 * toute seule, et le regroupement coûte une requête de plus pour un volume
 * qui tient largement en mémoire.
 */
export async function lireClients(filtre: FiltreClients): Promise<LigneClient[]> {
  const conditions = [];
  if (!filtre.archives) conditions.push(ne(client.statut, "archive"));
  if (filtre.ville) conditions.push(eq(client.ville, filtre.ville));
  if (filtre.q) {
    const motif = `%${filtre.q}%`;
    conditions.push(
      or(
        ilike(client.nom, motif),
        ilike(client.ville, motif),
        ilike(client.telephone, motif),
        ilike(client.email, motif),
      ),
    );
  }

  const clients = await db
    .select({
      id: client.id,
      nom: client.nom,
      type: client.type,
      ville: client.ville,
      telephone: client.telephone,
      email: client.email,
      adresse: client.adresse,
      statut: client.statut,
      creeLe: client.creeLe,
    })
    .from(client)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(client.nom));

  if (!clients.length) return [];

  const agregats = await db
    .select({
      clientId: element.clientId,
      categorie: typeElement.categorie,
      nombre: sql<number>`count(*)::int`,
      prochaine: sql<string | null>`min(${element.dateExpiration})::text`,
    })
    .from(element)
    .innerJoin(typeElement, eq(element.typeElementId, typeElement.id))
    .where(
      and(
        inArray(
          element.clientId,
          clients.map((c) => c.id),
        ),
        ne(element.statut, "archive"),
      ),
    )
    .groupBy(element.clientId, typeElement.categorie);

  const parClient = new Map<number, { documents: number; acces: number; total: number; prochaine: string | null }>();
  for (const a of agregats) {
    const courant = parClient.get(a.clientId) ?? { documents: 0, acces: 0, total: 0, prochaine: null };
    if (a.categorie === "document") courant.documents += a.nombre;
    else if (a.categorie === "acces") courant.acces += a.nombre;
    courant.total += a.nombre;
    if (a.prochaine && (!courant.prochaine || a.prochaine < courant.prochaine)) {
      courant.prochaine = a.prochaine;
    }
    parClient.set(a.clientId, courant);
  }

  return clients.map((c) => {
    const compte = parClient.get(c.id);
    return {
      ...c,
      documents: compte?.documents ?? 0,
      acces: compte?.acces ?? 0,
      elements: compte?.total ?? 0,
      prochaine: compte?.prochaine ?? null,
      jours: joursAvant(compte?.prochaine ?? null),
    };
  });
}

/** Les villes proposées au filtre. */
export async function lireVilles(): Promise<string[]> {
  const lignes = await db
    .selectDistinct({ ville: client.ville })
    .from(client)
    .where(ne(client.statut, "archive"))
    .orderBy(asc(client.ville));
  return lignes.map((v) => v.ville).filter((v): v is string => Boolean(v));
}

import "server-only";
import { asc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { estChiffre } from "@/lib/crypto/secrets";
import { lireChamps, type Donnees } from "@/lib/elements";

/** Les colonnes secrètes du compte PERNUM, dans l'ordre du tableau. */
export const CLES_SECRETES = ["masterpin", "verificon", "mot_de_passe"] as const;
export type CleSecrete = (typeof CLES_SECRETES)[number];

export type LigneBord = {
  id: number;
  nom: string;
  email: string | null;
  telephone: string | null;
  observation: string | null;
  statut: string;
  /** Élément PERNUM rattaché, s'il existe : c'est lui qui porte les secrets. */
  elementId: number | null;
  pernum: string | null;
  /** Pour chaque colonne secrète : une valeur est-elle enregistrée ? */
  secrets: Record<CleSecrete, boolean>;
  autres: number;
};

const VIDE: Record<CleSecrete, boolean> = {
  masterpin: false,
  verificon: false,
  mot_de_passe: false,
};

/**
 * Le répertoire, une ligne par client.
 *
 * Les colonnes viennent de deux endroits : l'identité et l'observation sont sur
 * le client, le PERNUM et ses trois codes sur l'élément d'accès. Aucune valeur
 * secrète ne remonte ici — seulement l'indication qu'il en existe une, pour
 * savoir s'il faut proposer de la révéler.
 */
export async function lireBord(inclureArchives = false): Promise<LigneBord[]> {
  const clients = await db
    .select({
      id: client.id,
      nom: client.nom,
      email: client.email,
      telephone: client.telephone,
      observation: client.notes,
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
      code: typeElement.code,
      categorie: typeElement.categorie,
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
    /* le compte PERNUM d'abord, sinon le premier accès venu */
    const acces =
      siens.find((e) => e.code === "PERNUM") ?? siens.find((e) => e.categorie === "acces");

    if (!acces) {
      return { ...c, elementId: null, pernum: null, secrets: { ...VIDE }, autres: siens.length };
    }

    const champs = lireChamps(acces.champs);
    const donnees = (acces.donnees ?? {}) as Donnees;
    const champTexte = champs.find((ch) => ch.type !== "secret" && donnees[ch.cle]);

    const secrets = { ...VIDE };
    for (const cle of CLES_SECRETES) {
      secrets[cle] = estChiffre(donnees[cle]);
    }

    return {
      ...c,
      elementId: acces.id,
      pernum: champTexte ? String(donnees[champTexte.cle]) : null,
      secrets,
      autres: siens.length - 1,
    };
  });
}

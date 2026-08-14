"use server";

import { eq, ne, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { typeElement, element } from "@/lib/db/schema";
import { exigerAdmin, estInterdit } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { ACTIONS, type ChampDefinition, type TypeChamp } from "@/lib/types";

export type EtatType = { erreur?: string; champs?: Record<string, string> };

const TYPES_CHAMP: TypeChamp[] = [
  "texte",
  "texte_long",
  "nombre",
  "date",
  "liste",
  "url",
  "secret",
];

async function admin(): Promise<{ id: number } | { refus: EtatType }> {
  try {
    return await exigerAdmin();
  } catch (e) {
    if (estInterdit(e)) return { refus: { erreur: "Action réservée à l'administrateur." } };
    throw e;
  }
}

/** Une clé technique stable, déduite du libellé si l'utilisateur n'en donne pas. */
function normaliserCle(brut: string): string {
  return brut
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
}

function lireDefinitions(brut: string): ChampDefinition[] | null {
  let donnees: unknown;
  try {
    donnees = JSON.parse(brut);
  } catch {
    return null;
  }
  if (!Array.isArray(donnees)) return null;

  const sortie: ChampDefinition[] = [];
  const vues = new Set<string>();

  for (const item of donnees as Record<string, unknown>[]) {
    const libelle = String(item.libelle ?? "").trim();
    if (!libelle) continue;

    const type = TYPES_CHAMP.includes(item.type as TypeChamp) ? (item.type as TypeChamp) : "texte";
    let cle = normaliserCle(String(item.cle ?? "") || libelle);
    if (!cle) continue;
    while (vues.has(cle)) cle = `${cle}_2`;
    vues.add(cle);

    const champ: ChampDefinition = { cle, libelle, type };
    if (item.requis) champ.requis = true;
    if (type === "liste") {
      const options = String(item.options ?? "")
        .split(/[\n,;]+/)
        .map((o) => o.trim())
        .filter(Boolean);
      if (options.length) champ.options = options;
    }
    sortie.push(champ);
  }

  return sortie;
}

function lireEntete(donnees: FormData) {
  const t = (c: string) => String(donnees.get(c) ?? "").trim();
  const categorie = t("categorie");
  return {
    libelle: t("libelle"),
    code: normaliserCle(t("code") || t("libelle")).toUpperCase(),
    categorie: (["document", "acces", "autre"].includes(categorie)
      ? categorie
      : "document") as "document" | "acces" | "autre",
    aEcheance: donnees.get("aEcheance") === "1",
    champsBrut: String(donnees.get("champs") ?? "[]"),
  };
}

export async function creerType(_precedent: EtatType, donnees: FormData): Promise<EtatType> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const e = lireEntete(donnees);
  if (!e.libelle) return { champs: { libelle: "Le nom du type est obligatoire." } };
  if (!e.code) return { champs: { code: "Le code est obligatoire." } };

  const definitions = lireDefinitions(e.champsBrut);
  if (!definitions) return { erreur: "La définition des champs est illisible." };
  if (!definitions.length) return { erreur: "Ajoutez au moins un champ à ce type." };

  const [existe] = await db
    .select({ id: typeElement.id })
    .from(typeElement)
    .where(eq(typeElement.code, e.code))
    .limit(1);
  if (existe) return { champs: { code: `Le code « ${e.code} » est déjà utilisé.` } };

  const [cree] = await db
    .insert(typeElement)
    .values({
      code: e.code,
      libelle: e.libelle,
      categorie: e.categorie,
      aEcheance: e.aEcheance,
      champs: definitions,
      ordre: 500,
    })
    .returning({ id: typeElement.id });

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.CREATION,
    cible: "type_element",
    cibleId: cree.id,
    details: { code: e.code, champs: definitions.length },
  });

  revalidatePath("/administration");
  redirect("/administration");
}

export async function modifierType(
  id: number,
  _precedent: EtatType,
  donnees: FormData,
): Promise<EtatType> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [avant] = await db.select().from(typeElement).where(eq(typeElement.id, id)).limit(1);
  if (!avant) return { erreur: "Ce type n'existe plus." };

  const e = lireEntete(donnees);
  if (!e.libelle) return { champs: { libelle: "Le nom du type est obligatoire." } };

  const definitions = lireDefinitions(e.champsBrut);
  if (!definitions) return { erreur: "La définition des champs est illisible." };
  if (!definitions.length) return { erreur: "Un type doit comporter au moins un champ." };

  if (e.code !== avant.code) {
    const [collision] = await db
      .select({ id: typeElement.id })
      .from(typeElement)
      .where(and(eq(typeElement.code, e.code), ne(typeElement.id, id)))
      .limit(1);
    if (collision) return { champs: { code: `Le code « ${e.code} » est déjà utilisé.` } };
  }

  /**
   * Retirer un champ ne supprime pas les valeurs déjà saisies : elles restent
   * dans le jsonb des éléments existants, simplement plus affichées. Remettre le
   * champ les fait réapparaître. C'est voulu — une modification de type ne doit
   * jamais détruire des données.
   */
  await db
    .update(typeElement)
    .set({
      code: e.code,
      libelle: e.libelle,
      categorie: e.categorie,
      aEcheance: e.aEcheance,
      champs: definitions,
    })
    .where(eq(typeElement.id, id));

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.MODIFICATION,
    cible: "type_element",
    cibleId: id,
    details: { code: e.code, champs: definitions.length },
  });

  revalidatePath("/administration");
  redirect("/administration");
}

/** Un type utilisé ne se désactive pas : il resterait des éléments orphelins à l'écran. */
export async function basculerType(id: number): Promise<EtatType> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [t] = await db.select().from(typeElement).where(eq(typeElement.id, id)).limit(1);
  if (!t) return { erreur: "Ce type n'existe plus." };

  await db.update(typeElement).set({ actif: !t.actif }).where(eq(typeElement.id, id));

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.MODIFICATION,
    cible: "type_element",
    cibleId: id,
    details: { actif: !t.actif },
  });

  revalidatePath("/administration");
  return {};
}

export async function compterUsages(typeId: number): Promise<number> {
  const lignes = await db
    .select({ id: element.id })
    .from(element)
    .where(eq(element.typeElementId, typeId));
  return lignes.length;
}

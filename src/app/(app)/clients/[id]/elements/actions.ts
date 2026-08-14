"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { element, typeElement } from "@/lib/db/schema";
import { exigerAdmin, exigerUtilisateur, estInterdit } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { ACTIONS } from "@/lib/types";
import {
  composerDonnees,
  critiquerDonnees,
  lireChamps,
  revelerChamp,
  type Donnees,
} from "@/lib/elements";

export type EtatElement = { erreur?: string; champs?: Record<string, string> };

async function admin(): Promise<{ id: number } | { refus: EtatElement }> {
  try {
    return await exigerAdmin();
  } catch (e) {
    if (estInterdit(e)) return { refus: { erreur: "Action réservée à l'administrateur." } };
    throw e;
  }
}

function lireEntete(donnees: FormData) {
  const t = (c: string) => String(donnees.get(c) ?? "").trim();
  return {
    libelle: t("libelle"),
    dateEmission: t("dateEmission") || null,
    dateExpiration: t("dateExpiration") || null,
    notes: t("notes") || null,
  };
}

export async function creerElement(
  clientId: number,
  typeId: number,
  _precedent: EtatElement,
  donnees: FormData,
): Promise<EtatElement> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [type] = await db.select().from(typeElement).where(eq(typeElement.id, typeId)).limit(1);
  if (!type) return { erreur: "Ce type d'élément n'existe plus." };

  const champs = lireChamps(type.champs);
  const entete = lireEntete(donnees);
  if (!entete.libelle) return { champs: { libelle: "Le libellé est obligatoire." } };

  const fautes = critiquerDonnees(champs, donnees, true);
  if (fautes) return { champs: fautes };

  const [cree] = await db
    .insert(element)
    .values({
      clientId,
      typeElementId: typeId,
      libelle: entete.libelle,
      dateEmission: entete.dateEmission,
      dateExpiration: type.aEcheance ? entete.dateExpiration : null,
      notes: entete.notes,
      donnees: composerDonnees(champs, donnees),
      creePar: moi.id,
      modifiePar: moi.id,
    })
    .returning({ id: element.id });

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.CREATION,
    cible: "element",
    cibleId: cree.id,
    details: { libelle: entete.libelle, type: type.code },
  });

  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/bord");
  redirect(`/clients/${clientId}/elements/${cree.id}`);
}

export async function modifierElement(
  id: number,
  _precedent: EtatElement,
  donnees: FormData,
): Promise<EtatElement> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [avant] = await db.select().from(element).where(eq(element.id, id)).limit(1);
  if (!avant) return { erreur: "Cet élément n'existe plus." };

  const [type] = await db
    .select()
    .from(typeElement)
    .where(eq(typeElement.id, avant.typeElementId))
    .limit(1);
  if (!type) return { erreur: "Le type de cet élément est introuvable." };

  const champs = lireChamps(type.champs);
  const entete = lireEntete(donnees);
  if (!entete.libelle) return { champs: { libelle: "Le libellé est obligatoire." } };

  const ancien = (avant.donnees ?? {}) as Donnees;
  const fautes = critiquerDonnees(champs, donnees, false, ancien);
  if (fautes) return { champs: fautes };

  await db
    .update(element)
    .set({
      libelle: entete.libelle,
      dateEmission: entete.dateEmission,
      dateExpiration: type.aEcheance ? entete.dateExpiration : null,
      notes: entete.notes,
      donnees: composerDonnees(champs, donnees, ancien),
      modifieLe: new Date(),
      modifiePar: moi.id,
    })
    .where(eq(element.id, id));

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.MODIFICATION,
    cible: "element",
    cibleId: id,
    details: { libelle: entete.libelle, type: type.code },
  });

  revalidatePath(`/clients/${avant.clientId}`);
  revalidatePath(`/clients/${avant.clientId}/elements/${id}`);
  redirect(`/clients/${avant.clientId}/elements/${id}`);
}

export async function archiverElement(id: number): Promise<EtatElement> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [avant] = await db.select().from(element).where(eq(element.id, id)).limit(1);
  if (!avant) return { erreur: "Cet élément n'existe plus." };

  await db
    .update(element)
    .set({ statut: "archive", modifieLe: new Date(), modifiePar: moi.id })
    .where(eq(element.id, id));

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.ARCHIVAGE,
    cible: "element",
    cibleId: id,
    details: { libelle: avant.libelle },
  });

  revalidatePath(`/clients/${avant.clientId}`);
  redirect(`/clients/${avant.clientId}`);
}

/**
 * Révélation d'un champ secret.
 *
 * Seul endroit de l'application où une valeur sensible remonte jusqu'à l'écran.
 * Réservé à l'administrateur, et systématiquement journalisé — le journal note
 * quel champ de quel élément, jamais sa valeur.
 */
export async function revelerSecret(
  elementId: number,
  cle: string,
): Promise<{ valeur?: string; erreur?: string }> {
  let moi;
  try {
    moi = await exigerAdmin();
  } catch (e) {
    if (estInterdit(e)) return { erreur: "Réservé à l'administrateur." };
    throw e;
  }

  const [el] = await db.select().from(element).where(eq(element.id, elementId)).limit(1);
  if (!el) return { erreur: "Élément introuvable." };

  const [type] = await db
    .select()
    .from(typeElement)
    .where(eq(typeElement.id, el.typeElementId))
    .limit(1);
  if (!type) return { erreur: "Type introuvable." };

  let valeur: string;
  try {
    valeur = revelerChamp(lireChamps(type.champs), (el.donnees ?? {}) as Donnees, cle);
  } catch {
    return { erreur: "Ce champ n'est pas déchiffrable. La clé a-t-elle changé ?" };
  }

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.REVELATION_SECRET,
    cible: "element",
    cibleId: elementId,
    details: { libelle: el.libelle, champ: cle },
  });

  return { valeur };
}

/** Utilisé par la fiche pour savoir si l'on doit proposer la révélation. */
export async function peutReveler(): Promise<boolean> {
  const moi = await exigerUtilisateur();
  return moi.role === "admin";
}

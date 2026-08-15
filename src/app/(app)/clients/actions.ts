"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerAdmin, estInterdit } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { ACTIONS } from "@/lib/types";
import { chiffrer } from "@/lib/crypto/secrets";
import { lireChamps } from "@/lib/elements";

export type EtatFiche = { erreur?: string; champs?: Record<string, string> };

type Saisie = {
  nom: string;
  type: string;
  telephone: string;
  email: string;
  ville: string;
  adresse: string;
  notes: string;
  statut: "actif" | "inactif";
};

function lire(donnees: FormData): Saisie {
  const t = (cle: string) => String(donnees.get(cle) ?? "").trim();
  const statut = t("statut") === "inactif" ? "inactif" : "actif";
  return {
    nom: t("nom"),
    type: t("type") === "particulier" ? "particulier" : "societe",
    telephone: t("telephone"),
    email: t("email"),
    ville: t("ville"),
    adresse: t("adresse"),
    notes: t("notes"),
    statut,
  };
}

function critiquer(s: Saisie): Record<string, string> | null {
  const fautes: Record<string, string> = {};
  if (!s.nom) fautes.nom = "Le nom est obligatoire.";
  else if (s.nom.length > 160) fautes.nom = "Le nom est trop long.";
  if (s.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) {
    fautes.email = "Cette adresse ne semble pas valide.";
  }
  return Object.keys(fautes).length ? fautes : null;
}

/** Toutes les écritures passent par ici : la garde est en tête, sans exception. */
async function admin(): Promise<{ id: number } | { refus: EtatFiche }> {
  try {
    return await exigerAdmin();
  } catch (e) {
    if (estInterdit(e)) {
      return { refus: { erreur: "Action réservée à l'administrateur." } };
    }
    throw e;
  }
}

/**
 * Création d'un client, avec son compte d'accès dans la foulée.
 *
 * Le parcours en trois écrans — créer la fiche, l'ouvrir, y ajouter un
 * élément — était trop long pour le geste courant : noter un client et
 * l'accès qui va avec. Un seul formulaire suffit, et les types plus rares
 * restent accessibles depuis la fiche.
 */
export async function creerClient(_precedent: EtatFiche, donnees: FormData): Promise<EtatFiche> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const saisie = lire(donnees);
  const fautes = critiquer(saisie);
  if (fautes) return { champs: fautes };

  const identifiant = String(donnees.get("acces_identifiant") ?? "").trim();
  const motDePasse = String(donnees.get("acces_motdepasse") ?? "").trim();
  const codeType = String(donnees.get("acces_type") ?? "PERNUM").trim() || "PERNUM";

  const [cree] = await db
    .insert(client)
    .values({
      nom: saisie.nom,
      type: saisie.type,
      telephone: saisie.telephone || null,
      email: saisie.email || null,
      ville: saisie.ville || null,
      adresse: saisie.adresse || null,
      notes: saisie.notes || null,
      statut: saisie.statut,
      creePar: moi.id,
    })
    .returning({ id: client.id });

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.CREATION,
    cible: "client",
    cibleId: cree.id,
    details: { nom: saisie.nom },
  });

  if (identifiant || motDePasse) {
    const [type] = await db
      .select()
      .from(typeElement)
      .where(eq(typeElement.code, codeType))
      .limit(1);

    if (type) {
      const champs = lireChamps(type.champs);
      const contenu: Record<string, unknown> = {};

      const champIdentifiant = champs.find(
        (c) => c.type !== "secret" && /identifiant|numero|adresse|domaine|banque/.test(c.cle),
      );
      const champSecret = champs.find((c) => c.type === "secret");

      if (identifiant && champIdentifiant) contenu[champIdentifiant.cle] = identifiant;
      if (motDePasse && champSecret) contenu[champSecret.cle] = chiffrer(motDePasse);

      const [element_] = await db
        .insert(element)
        .values({
          clientId: cree.id,
          typeElementId: type.id,
          libelle: `${type.libelle} — ${saisie.nom}`,
          donnees: contenu,
          creePar: moi.id,
          modifiePar: moi.id,
        })
        .returning({ id: element.id });

      await noter({
        utilisateurId: moi.id,
        action: ACTIONS.CREATION,
        cible: "element",
        cibleId: element_.id,
        details: { type: type.code, avecSecret: Boolean(motDePasse) },
      });
    }
  }

  revalidatePath("/clients");
  revalidatePath("/bord");
  redirect("/bord");
}

export async function modifierClient(
  id: number,
  _precedent: EtatFiche,
  donnees: FormData,
): Promise<EtatFiche> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const saisie = lire(donnees);
  const fautes = critiquer(saisie);
  if (fautes) return { champs: fautes };

  const avant = (await db.select().from(client).where(eq(client.id, id)).limit(1))[0];
  if (!avant) return { erreur: "Ce client n'existe plus." };

  await db
    .update(client)
    .set({
      nom: saisie.nom,
      type: saisie.type,
      telephone: saisie.telephone || null,
      email: saisie.email || null,
      ville: saisie.ville || null,
      adresse: saisie.adresse || null,
      notes: saisie.notes || null,
      statut: saisie.statut,
      modifieLe: new Date(),
    })
    .where(eq(client.id, id));

  const change = Object.keys(saisie).filter(
    (c) => String((saisie as never)[c] ?? "") !== String((avant as never)[c] ?? ""),
  );

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.MODIFICATION,
    cible: "client",
    cibleId: id,
    details: { nom: saisie.nom, champs: change },
  });

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  redirect(`/clients/${id}`);
}

/**
 * Archivage, jamais suppression.
 *
 * Une suppression accidentelle sur un répertoire qui remplace du papier ne se
 * remarque qu'après plusieurs mois. Le client sort des listes et reste en base.
 */
export async function archiverClient(id: number): Promise<EtatFiche> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [avant] = await db.select({ nom: client.nom }).from(client).where(eq(client.id, id)).limit(1);
  if (!avant) return { erreur: "Ce client n'existe plus." };

  await db
    .update(client)
    .set({ statut: "archive", modifieLe: new Date() })
    .where(eq(client.id, id));

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.ARCHIVAGE,
    cible: "client",
    cibleId: id,
    details: { nom: avant.nom },
  });

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  redirect("/clients");
}

export async function retablirClient(id: number): Promise<EtatFiche> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  await db.update(client).set({ statut: "actif", modifieLe: new Date() }).where(eq(client.id, id));

  await noter({
    utilisateurId: moi.id,
    action: ACTIONS.MODIFICATION,
    cible: "client",
    cibleId: id,
    details: { retabli: true },
  });

  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  return {};
}

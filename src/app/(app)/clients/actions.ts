"use server";

import { and, asc, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerAdmin, estInterdit } from "@/lib/auth/garde";
import { noter } from "@/lib/journal";
import { ACTIONS } from "@/lib/types";
import { chiffrer } from "@/lib/crypto/secrets";
import { enregistrerFichier } from "@/lib/fichiers";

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

  await enregistrerAcces(cree.id, saisie.nom, donnees, moi.id);

  const piece = await joindrePiece(donnees, cree.id, moi.id);
  if (piece) return { erreur: piece, champs: { fichier: piece } };

  revalidatePath("/clients");
  revalidatePath("/bord");
  redirect("/bord");
}

/**
 * Pièce jointe éventuelle du formulaire.
 *
 * Renvoie un message si le fichier est refusé, rien s'il n'y en avait pas ou
 * s'il a été enregistré. Le client est déjà créé à ce stade : un fichier trop
 * lourd ne doit pas faire perdre la saisie.
 */
async function joindrePiece(
  donnees: FormData,
  clientId: number,
  auteurId: number,
): Promise<string | null> {
  const f = donnees.get("piece");
  if (!(f instanceof File) || f.size === 0) return null;

  const resultat = await enregistrerFichier(f, clientId, null, auteurId);
  return "erreur" in resultat ? resultat.erreur : null;
}

/**
 * Crée ou met à jour le compte PERNUM du client.
 *
 * Quatre champs : le numéro PERNUM en clair, puis MasterPin, Verificon et le
 * mot de passe, chiffrés. Un code laissé vide conserve celui déjà en base —
 * sans cette règle, corriger un numéro de téléphone effacerait les trois codes
 * au passage.
 */
async function enregistrerAcces(
  clientId: number,
  nomClient: string,
  donnees: FormData,
  auteurId: number,
): Promise<void> {
  const t = (cle: string) => String(donnees.get(cle) ?? "").trim();
  const pernum = t("pernum_pernum");
  const codes = {
    masterpin: t("pernum_masterpin"),
    verificon: t("pernum_verificon"),
    mot_de_passe: t("pernum_motdepasse"),
  };

  const aQuelqueChose = pernum || codes.masterpin || codes.verificon || codes.mot_de_passe;

  const [type] = await db
    .select()
    .from(typeElement)
    .where(eq(typeElement.code, "PERNUM"))
    .limit(1);
  if (!type) return;

  const [existant] = await db
    .select({ id: element.id, donnees: element.donnees })
    .from(element)
    .where(
      and(
        eq(element.clientId, clientId),
        eq(element.typeElementId, type.id),
        ne(element.statut, "archive"),
      ),
    )
    .limit(1);

  if (!aQuelqueChose && !existant) return;

  const contenu: Record<string, unknown> = existant
    ? { ...((existant.donnees ?? {}) as Record<string, unknown>) }
    : {};

  if (pernum) contenu.pernum = pernum;
  else delete contenu.pernum;

  for (const [cle, valeur] of Object.entries(codes)) {
    if (valeur) contenu[cle] = chiffrer(valeur);
  }

  const remplaces = Object.entries(codes)
    .filter(([, v]) => Boolean(v))
    .map(([cle]) => cle);

  if (existant) {
    await db
      .update(element)
      .set({
        libelle: `Compte PERNUM — ${nomClient}`,
        donnees: contenu,
        modifieLe: new Date(),
        modifiePar: auteurId,
      })
      .where(eq(element.id, existant.id));

    await noter({
      utilisateurId: auteurId,
      action: ACTIONS.MODIFICATION,
      cible: "element",
      cibleId: existant.id,
      details: { type: "PERNUM", codesRemplaces: remplaces },
    });
    return;
  }

  const [cree] = await db
    .insert(element)
    .values({
      clientId,
      typeElementId: type.id,
      libelle: `Compte PERNUM — ${nomClient}`,
      donnees: contenu,
      creePar: auteurId,
      modifiePar: auteurId,
    })
    .returning({ id: element.id });

  await noter({
    utilisateurId: auteurId,
    action: ACTIONS.CREATION,
    cible: "element",
    cibleId: cree.id,
    details: { type: "PERNUM", codesRenseignes: remplaces },
  });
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

  /*
    Le compte d'accès se corrige depuis le même écran que le reste.
    Sans quoi le tableau montrerait un identifiant et un mot de passe
    qu'on ne pourrait pas modifier là où on les a saisis.
  */
  await enregistrerAcces(id, saisie.nom, donnees, moi.id);

  const piece = await joindrePiece(donnees, id, moi.id);
  if (piece) return { erreur: piece, champs: { fichier: piece } };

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

/**
 * Suppression définitive.
 *
 * L'archivage reste le geste normal : il sort la fiche des listes sans rien
 * perdre. Celle-ci efface pour de bon — le client, ses éléments, ses mots de
 * passe et ses pièces jointes, par cascade. Elle existe pour les saisies
 * erronées, pas pour les dossiers clos.
 *
 * Le journal, lui, conserve la trace de l'opération : il est en ajout seul.
 */
export async function supprimerClient(id: number): Promise<EtatFiche> {
  const moi = await admin();
  if ("refus" in moi) return moi.refus;

  const [avant] = await db
    .select({ nom: client.nom })
    .from(client)
    .where(eq(client.id, id))
    .limit(1);
  if (!avant) return { erreur: "Ce client n'existe plus." };

  const elements = await db
    .select({ id: element.id })
    .from(element)
    .where(eq(element.clientId, id));

  await db.delete(client).where(eq(client.id, id));

  await noter({
    utilisateurId: moi.id,
    action: "suppression_definitive",
    cible: "client",
    cibleId: id,
    details: { nom: avant.nom, elementsSupprimes: elements.length },
  });

  revalidatePath("/bord");
  revalidatePath("/clients");
  revalidatePath("/inventaire");
  return {};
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

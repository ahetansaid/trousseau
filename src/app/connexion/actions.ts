"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { utilisateur } from "@/lib/db/schema";
import { verifier } from "@/lib/auth/mot-de-passe";
import { ouvrirSession, fermerSession } from "@/lib/auth/session";
import { noter } from "@/lib/journal";
import { ACTIONS } from "@/lib/types";

export type EtatConnexion = { erreur?: string };

/** Empreinte de référence : comparer même quand le compte n'existe pas, pour que
 *  la durée de réponse ne révèle pas l'existence d'une adresse. */
const LEURRE = "$2a$12$C6UzMDM.H6dfI/f/IKcEe.9Ku0Q0EjKKyGqbBYgVmZTmXPvHRPHqK";

async function adresseIp(): Promise<string | undefined> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() ?? undefined;
}

export async function seConnecter(
  _precedent: EtatConnexion,
  donnees: FormData,
): Promise<EtatConnexion> {
  const email = String(donnees.get("email") ?? "").trim().toLowerCase();
  const motDePasse = String(donnees.get("motDePasse") ?? "");

  if (!email || !motDePasse) {
    return { erreur: "Renseignez votre adresse et votre mot de passe." };
  }

  const ip = await adresseIp();

  const lignes = await db
    .select()
    .from(utilisateur)
    .where(eq(utilisateur.email, email))
    .limit(1);

  const compte = lignes[0];
  const bon = await verifier(motDePasse, compte?.motDePasseHash ?? LEURRE);

  if (!compte || !bon || !compte.actif) {
    await noter({
      utilisateurId: compte?.id ?? null,
      action: ACTIONS.CONNEXION_REFUSEE,
      details: { email },
      adresseIp: ip,
    });
    return { erreur: "Adresse ou mot de passe incorrect." };
  }

  await ouvrirSession(compte.id, ip);
  await db
    .update(utilisateur)
    .set({ derniereConnexion: new Date() })
    .where(eq(utilisateur.id, compte.id));
  await noter({ utilisateurId: compte.id, action: ACTIONS.CONNEXION, adresseIp: ip });

  redirect("/bord");
}

export async function seDeconnecter(): Promise<void> {
  await fermerSession();
  redirect("/connexion");
}

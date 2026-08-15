"use server";

import { eq, ne, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { utilisateur, session } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { hacher, verifier, critiquer } from "@/lib/auth/mot-de-passe";
import { lireSessionCourante } from "@/lib/auth/session";
import { noter } from "@/lib/journal";

export type EtatMotDePasse = { message?: string; erreur?: string; champ?: string };

/**
 * Changement de son propre mot de passe.
 *
 * Trois précautions : l'ancien mot de passe est exigé, ce qui empêche un poste
 * laissé ouvert de servir à s'approprier le compte ; le nouveau doit tenir des
 * règles minimales ; et toutes les autres sessions sont fermées, pour qu'un
 * appareil oublié ailleurs perde l'accès.
 */
export async function changerMotDePasse(
  _precedent: EtatMotDePasse,
  donnees: FormData,
): Promise<EtatMotDePasse> {
  const moi = await exigerUtilisateur();

  const actuel = String(donnees.get("actuel") ?? "");
  const nouveau = String(donnees.get("nouveau") ?? "");
  const confirmation = String(donnees.get("confirmation") ?? "");

  if (!actuel || !nouveau) {
    return { erreur: "Renseignez votre mot de passe actuel et le nouveau." };
  }

  const [compte] = await db.select().from(utilisateur).where(eq(utilisateur.id, moi.id)).limit(1);
  if (!compte) return { erreur: "Compte introuvable." };

  if (!(await verifier(actuel, compte.motDePasseHash))) {
    await noter({
      utilisateurId: moi.id,
      action: "changement_mot_de_passe_refuse",
      details: { motif: "mot de passe actuel incorrect" },
    });
    return { erreur: "Le mot de passe actuel est incorrect.", champ: "actuel" };
  }

  if (nouveau !== confirmation) {
    return { erreur: "Les deux saisies ne correspondent pas.", champ: "confirmation" };
  }

  const faute = critiquer(nouveau);
  if (faute) return { erreur: faute, champ: "nouveau" };

  if (await verifier(nouveau, compte.motDePasseHash)) {
    return { erreur: "Le nouveau mot de passe est identique à l'ancien.", champ: "nouveau" };
  }

  await db
    .update(utilisateur)
    .set({ motDePasseHash: await hacher(nouveau) })
    .where(eq(utilisateur.id, moi.id));

  /* les autres appareils sont déconnectés ; la session courante est conservée */
  const courante = await lireSessionCourante();
  await db
    .delete(session)
    .where(
      courante
        ? and(eq(session.utilisateurId, moi.id), ne(session.empreinte, courante))
        : eq(session.utilisateurId, moi.id),
    );

  await noter({ utilisateurId: moi.id, action: "changement_mot_de_passe" });

  return { message: "Mot de passe modifié. Les autres appareils ont été déconnectés." };
}

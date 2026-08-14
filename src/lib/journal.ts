import "server-only";
import { db } from "@/lib/db";
import { journal } from "@/lib/db/schema";

/**
 * Écriture au journal. En ajout seul : rien dans l'application ne modifie ni ne
 * supprime une ligne déjà écrite.
 *
 * Ne jamais passer la valeur d'un champ secret dans `details`. On enregistre
 * qu'un mot de passe a été consulté, jamais lequel.
 */
export async function noter(entree: {
  utilisateurId: number | null;
  action: string;
  cible?: string;
  cibleId?: number;
  details?: Record<string, unknown>;
  adresseIp?: string;
}): Promise<void> {
  await db.insert(journal).values({
    utilisateurId: entree.utilisateurId,
    action: entree.action,
    cible: entree.cible ?? null,
    cibleId: entree.cibleId ?? null,
    details: entree.details ?? null,
    adresseIp: entree.adresseIp ?? null,
  });
}

import "server-only";
import { redirect } from "next/navigation";
import { lireSession } from "./session";
import type { UtilisateurSession } from "@/lib/types";

/**
 * Gardes de rôle.
 *
 * Elles s'exécutent côté serveur et sont la seule autorité en matière de droits.
 * Masquer un bouton dans l'interface ne protège rien : toute page et toute action
 * serveur qui touche aux données doit passer par l'une de ces fonctions.
 */

/** Exige une session valide. Redirige vers la connexion sinon. */
export async function exigerUtilisateur(): Promise<UtilisateurSession> {
  const u = await lireSession();
  if (!u) redirect("/connexion");
  return u;
}

/**
 * Exige le rôle administrateur, pour une ACTION serveur.
 *
 * À appeler en tête de toute action qui écrit, sans exception. Lève une erreur
 * que l'appelant attrape pour rendre un refus propre à l'écran.
 */
export async function exigerAdmin(): Promise<UtilisateurSession> {
  const u = await exigerUtilisateur();
  if (u.role !== "admin") {
    throw new InterditErreur("Cette action est réservée à l'administrateur.");
  }
  return u;
}

/**
 * Exige le rôle administrateur, pour une PAGE.
 *
 * Même contrôle, mais un lecteur qui saisit l'adresse à la main est renvoyé vers
 * une page qu'il a le droit de voir, plutôt que sur un écran d'erreur.
 */
export async function exigerAdminPage(): Promise<UtilisateurSession> {
  const u = await exigerUtilisateur();
  if (u.role !== "admin") redirect("/bord");
  return u;
}

/** Variante sans redirection, pour les cas où l'on veut adapter l'affichage. */
export async function utilisateurEventuel(): Promise<UtilisateurSession | null> {
  return lireSession();
}

export class InterditErreur extends Error {
  readonly code = "INTERDIT";
  constructor(message = "Action non autorisée.") {
    super(message);
    this.name = "InterditErreur";
  }
}

export function estInterdit(e: unknown): e is InterditErreur {
  return e instanceof InterditErreur;
}

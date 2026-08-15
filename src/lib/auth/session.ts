import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { eq, and, gt, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { session, utilisateur } from "@/lib/db/schema";
import type { UtilisateurSession } from "@/lib/types";

const COOKIE = "trousseau_session";
const DUREE_JOURS = 7;

/**
 * Sessions opaques stockées en base.
 *
 * Le jeton envoyé au navigateur est aléatoire ; la base ne conserve que son
 * empreinte SHA-256. Aucun jeton signé, donc aucune signature à protéger, et un
 * vol de la base ne permet pas de forger une session.
 */

function empreinte(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

export async function ouvrirSession(utilisateurId: number, adresseIp?: string): Promise<void> {
  const jeton = randomBytes(32).toString("base64url");
  const expireLe = new Date(Date.now() + DUREE_JOURS * 86_400_000);

  await db.insert(session).values({
    empreinte: empreinte(jeton),
    utilisateurId,
    expireLe,
    adresseIp: adresseIp ?? null,
  });

  const boite = await cookies();
  boite.set(COOKIE, jeton, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expireLe,
  });
}

/** Retourne l'utilisateur de la session courante, ou null. */
export async function lireSession(): Promise<UtilisateurSession | null> {
  const boite = await cookies();
  const jeton = boite.get(COOKIE)?.value;
  if (!jeton) return null;

  const lignes = await db
    .select({
      id: utilisateur.id,
      nom: utilisateur.nom,
      email: utilisateur.email,
      role: utilisateur.role,
      actif: utilisateur.actif,
    })
    .from(session)
    .innerJoin(utilisateur, eq(session.utilisateurId, utilisateur.id))
    .where(and(eq(session.empreinte, empreinte(jeton)), gt(session.expireLe, new Date())))
    .limit(1);

  const u = lignes[0];
  if (!u || !u.actif) return null;

  return { id: u.id, nom: u.nom, email: u.email, role: u.role };
}

/**
 * Empreinte de la session en cours, pour pouvoir la préserver quand on ferme
 * toutes les autres — après un changement de mot de passe, par exemple.
 */
export async function lireSessionCourante(): Promise<string | null> {
  const boite = await cookies();
  const jeton = boite.get(COOKIE)?.value;
  return jeton ? empreinte(jeton) : null;
}

export async function fermerSession(): Promise<void> {
  const boite = await cookies();
  const jeton = boite.get(COOKIE)?.value;
  if (jeton) {
    await db.delete(session).where(eq(session.empreinte, empreinte(jeton)));
  }
  boite.delete(COOKIE);
}

/** Purge les sessions expirées. À appeler de temps à autre, pas à chaque requête. */
export async function purgerSessions(): Promise<void> {
  await db.delete(session).where(lt(session.expireLe, new Date()));
}

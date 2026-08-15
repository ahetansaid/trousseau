import "server-only";
import { db } from "@/lib/db";
import { fichier } from "@/lib/db/schema";
import { chiffrerOctets } from "@/lib/crypto/secrets";
import { noter } from "@/lib/journal";
import { ACTIONS } from "@/lib/types";

/** Au-delà, la base n'est plus le bon endroit — et le formulaire non plus. */
export const TAILLE_MAX = 5 * 1024 * 1024;

const TYPES_ACCEPTES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];

export const ACCEPT_HTML = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif";

export function critiquerFichier(f: File): string | null {
  if (f.size === 0) return "Le fichier est vide.";
  if (f.size > TAILLE_MAX) {
    return `Le fichier dépasse ${Math.round(TAILLE_MAX / 1024 / 1024)} Mo (${(f.size / 1024 / 1024).toFixed(1)} Mo).`;
  }
  if (f.type && !TYPES_ACCEPTES.includes(f.type)) {
    return "Formats acceptés : PDF, JPEG, PNG, WebP, HEIC.";
  }
  return null;
}

/**
 * Enregistre une pièce jointe, chiffrée.
 *
 * Le contenu ne touche jamais le disque en clair : il est chiffré en mémoire
 * avec la même enveloppe que les mots de passe, puis stocké en base.
 */
export async function enregistrerFichier(
  f: File,
  clientId: number,
  elementId: number | null,
  auteurId: number,
): Promise<{ id: number } | { erreur: string }> {
  const faute = critiquerFichier(f);
  if (faute) return { erreur: faute };

  const octets = Buffer.from(await f.arrayBuffer());

  const [cree] = await db
    .insert(fichier)
    .values({
      clientId,
      elementId,
      nom: f.name.slice(0, 200),
      typeMime: f.type || "application/octet-stream",
      taille: octets.length,
      contenu: chiffrerOctets(octets),
      televersePar: auteurId,
    })
    .returning({ id: fichier.id });

  await noter({
    utilisateurId: auteurId,
    action: ACTIONS.CREATION,
    cible: "fichier",
    cibleId: cree.id,
    details: { nom: f.name, taille: octets.length, client: clientId },
  });

  return { id: cree.id };
}

/** Taille lisible : 1,4 Mo plutôt que 1468006. */
export function taillePourHumain(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}

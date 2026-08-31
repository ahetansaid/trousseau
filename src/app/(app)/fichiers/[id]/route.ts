import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { fichier } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { dechiffrerOctets } from "@/lib/crypto/secrets";
import { noter } from "@/lib/journal";

export const dynamic = "force-dynamic";

/**
 * Téléchargement d'une pièce jointe.
 *
 * Aucune adresse publique n'existe : chaque consultation passe par ici, donc
 * par la session. Une adresse copiée dans un historique de navigateur ne sert
 * à rien pour qui n'est pas connecté.
 */
export async function GET(_requete: Request, contexte: { params: Promise<{ id: string }> }) {
  const moi = await exigerUtilisateur();
  const { id } = await contexte.params;
  const numero = Number(id);
  if (!Number.isInteger(numero)) return new Response("Introuvable", { status: 404 });

  const [f] = await db.select().from(fichier).where(eq(fichier.id, numero)).limit(1);
  if (!f) return new Response("Introuvable", { status: 404 });

  let octets: Buffer;
  try {
    octets = dechiffrerOctets(f.contenu);
  } catch {
    return new Response("Ce fichier n'est pas déchiffrable. La clé a-t-elle changé ?", {
      status: 500,
    });
  }

  await noter({
    utilisateurId: moi.id,
    action: "consultation_fichier",
    cible: "fichier",
    cibleId: f.id,
    details: { nom: f.nom },
  });

  return new Response(new Uint8Array(octets), {
    headers: {
      "content-type": f.typeMime,
      "content-length": String(octets.length),
      "content-disposition": `inline; filename="${encodeURIComponent(f.nom)}"`,
      "cache-control": "private, no-store",
      /*
        Seul endroit de l'application qui restitue des octets fournis par un
        tiers. Le type est déjà contraint par une liste blanche au dépôt, mais
        nosniff interdit au navigateur de deviner autre chose que ce qui est
        annoncé, et la politique ci-dessous empêche tout script de s'exécuter
        si un fichier passait malgré tout au travers.
      */
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; img-src 'self'; object-src 'none'; sandbox",
    },
  });
}

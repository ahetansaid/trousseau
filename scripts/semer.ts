/**
 * Semis initial de la base.
 *
 * Idempotent : on peut le relancer sans risque. Il crée les types d'éléments
 * livrés et, s'il n'existe encore aucun compte, un administrateur dont le mot de
 * passe est tiré au hasard et affiché une seule fois.
 *
 *   npm run semer
 */
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

config({ path: ".env.local" });

import * as schema from "../src/lib/db/schema";
import { TYPES_LIVRES } from "../src/lib/db/types-livres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL absente. Renseignez .env.local avant de semer.");
  process.exit(1);
}

const db = drizzle(neon(url), { schema });

function motDePasseSolide(): string {
  // 24 caractères base64url : environ 144 bits d'entropie.
  return randomBytes(18).toString("base64url");
}

async function main() {
  /* ── types d'éléments ── */
  let ajoutes = 0;
  for (const t of TYPES_LIVRES) {
    const r = await db
      .insert(schema.typeElement)
      .values({
        code: t.code,
        libelle: t.libelle,
        categorie: t.categorie,
        aEcheance: t.aEcheance,
        ordre: t.ordre,
        champs: t.champs,
      })
      .onConflictDoNothing({ target: schema.typeElement.code })
      .returning({ id: schema.typeElement.id });
    if (r.length) ajoutes++;
  }
  console.log(`Types d'éléments : ${ajoutes} ajouté(s), ${TYPES_LIVRES.length - ajoutes} déjà présent(s).`);

  /* ── compte administrateur ── */
  const existants = await db.select({ n: sql<number>`count(*)::int` }).from(schema.utilisateur);
  if (existants[0].n > 0) {
    console.log(`Utilisateurs : ${existants[0].n} compte(s) déjà en base, aucun créé.`);
    return;
  }

  const email = (process.env.ADMIN_EMAIL ?? "admin@drwintech.com").toLowerCase();
  const nom = process.env.ADMIN_NOM ?? "Administrateur";
  const clair = process.env.ADMIN_MOTDEPASSE ?? motDePasseSolide();

  await db.insert(schema.utilisateur).values({
    nom,
    email,
    motDePasseHash: await bcrypt.hash(clair, 12),
    role: "admin",
  });

  console.log("\n─────────────────────────────────────────────");
  console.log("  Compte administrateur créé");
  console.log(`  Adresse      : ${email}`);
  console.log(`  Mot de passe : ${clair}`);
  console.log("─────────────────────────────────────────────");
  console.log("  Notez-le maintenant : il ne sera plus affiché.\n");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Échec du semis :", e);
    process.exit(1);
  });

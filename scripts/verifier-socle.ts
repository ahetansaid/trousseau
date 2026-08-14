/**
 * Vérification du socle E1, hors navigateur.
 *
 * Contrôle la connexion à la base, le hachage des mots de passe, le chiffrement
 * des champs secrets et la présence des types livrés.
 *
 *   npm run verifier
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

config({ path: ".env.local" });

import * as schema from "../src/lib/db/schema";
import { chiffrer, dechiffrer, estChiffre } from "../src/lib/crypto/secrets";

const db = drizzle(neon(process.env.DATABASE_URL!), { schema });

let echecs = 0;

function verifier(intitule: string, condition: boolean, detail = "") {
  console.log(`  ${condition ? "✓" : "✗"} ${intitule}${detail ? ` — ${detail}` : ""}`);
  if (!condition) echecs++;
}

async function main() {
  console.log("\nSocle E1\n");

  /* base */
  const t = await db.select({ n: sql<number>`count(*)::int` }).from(schema.typeElement);
  verifier("Connexion à la base", true);
  verifier("Types d'éléments semés", t[0].n >= 16, `${t[0].n} types`);

  const secrets = await db
    .select({ code: schema.typeElement.code, champs: schema.typeElement.champs })
    .from(schema.typeElement);
  const avecSecret = secrets.filter((s) =>
    (s.champs as { type: string }[]).some((c) => c.type === "secret"),
  );
  verifier("Types portant un champ secret", avecSecret.length >= 8, `${avecSecret.length} types`);

  /* comptes */
  const comptes = await db
    .select({ email: schema.utilisateur.email, role: schema.utilisateur.role })
    .from(schema.utilisateur);
  verifier("Au moins un administrateur", comptes.some((c) => c.role === "admin"));
  verifier("Au moins un lecteur", comptes.some((c) => c.role === "lecteur"));

  /* mots de passe */
  const admin = (
    await db.select().from(schema.utilisateur).where(eq(schema.utilisateur.role, "admin")).limit(1)
  )[0];
  verifier("Mot de passe stocké haché", admin.motDePasseHash.startsWith("$2"));
  verifier(
    "Un mauvais mot de passe est refusé",
    !(await bcrypt.compare("mauvais-mot-de-passe", admin.motDePasseHash)),
  );

  /* chiffrement */
  const clair = "Kp7#tR2vNq!8xLm — accentué : é à ù";
  const boite = chiffrer(clair);
  verifier("Chiffrement produit une enveloppe", estChiffre(boite));
  verifier("Le chiffré ne contient pas le clair", !boite.__c.includes("Kp7#tR2vNq"));
  verifier("Déchiffrement rend le clair d'origine", dechiffrer(boite) === clair);
  verifier("Deux chiffrements diffèrent", chiffrer(clair).__c !== chiffrer(clair).__c);

  let altereRejete = false;
  try {
    const p = boite.__c.split(":");
    const ct = Buffer.from(p[2], "base64");
    ct[0] ^= 0xff;
    dechiffrer({ __c: [p[0], p[1], ct.toString("base64"), p[3]].join(":") });
  } catch {
    altereRejete = true;
  }
  verifier("Un chiffré altéré est rejeté", altereRejete);

  console.log(echecs === 0 ? "\nTout est vert.\n" : `\n${echecs} contrôle(s) en échec.\n`);
  process.exit(echecs === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("Échec de la vérification :", e);
  process.exit(1);
});

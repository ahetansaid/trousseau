/**
 * Création d'un compte.
 *
 * Tant que l'écran d'administration n'existe pas (étape E5), c'est par ici qu'on
 * ajoute un utilisateur. Le mot de passe est tiré au hasard et affiché une seule fois.
 *
 *   npm run utilisateur -- --email lecteur@exemple.bj --nom "Assistant" --role lecteur
 */
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

config({ path: ".env.local" });

import * as schema from "../src/lib/db/schema";

function argument(nom: string): string | undefined {
  const i = process.argv.indexOf(`--${nom}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const email = (argument("email") ?? "").trim().toLowerCase();
const nom = argument("nom") ?? "";
const role = (argument("role") ?? "lecteur") as "admin" | "lecteur";

if (!email || !nom) {
  console.error(
    'Usage : npm run utilisateur -- --email adresse@exemple.bj --nom "Nom complet" [--role admin|lecteur]',
  );
  process.exit(1);
}
if (role !== "admin" && role !== "lecteur") {
  console.error("Le rôle doit être « admin » ou « lecteur ».");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL absente.");
  process.exit(1);
}

const db = drizzle(neon(url), { schema });

async function main() {
  const existant = await db
    .select({ id: schema.utilisateur.id })
    .from(schema.utilisateur)
    .where(eq(schema.utilisateur.email, email))
    .limit(1);

  if (existant.length) {
    console.error(`Un compte existe déjà pour ${email}.`);
    process.exit(1);
  }

  const clair = randomBytes(18).toString("base64url");
  await db.insert(schema.utilisateur).values({
    nom,
    email,
    motDePasseHash: await bcrypt.hash(clair, 12),
    role,
  });

  console.log("\n─────────────────────────────────────────────");
  console.log(`  Compte ${role} créé`);
  console.log(`  Adresse      : ${email}`);
  console.log(`  Mot de passe : ${clair}`);
  console.log("─────────────────────────────────────────────");
  console.log("  Notez-le maintenant : il ne sera plus affiché.\n");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("Échec :", e);
    process.exit(1);
  });

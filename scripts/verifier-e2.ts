/**
 * Vérification de l'étape E2, contre le serveur qui tourne.
 *
 * Ouvre une session pour chaque rôle directement en base, puis interroge les
 * routes avec le cookie correspondant. C'est ce qui prouve que les droits sont
 * tenus par le serveur et non par l'affichage.
 *
 *   npm run verifier:e2
 */
import { config } from "dotenv";
import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";

config({ path: ".env.local" });

import * as schema from "../src/lib/db/schema";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const db = drizzle(neon(process.env.DATABASE_URL!), { schema });

let echecs = 0;
function verifier(intitule: string, ok: boolean, detail = "") {
  console.log(`  ${ok ? "✓" : "✗"} ${intitule}${detail ? ` — ${detail}` : ""}`);
  if (!ok) echecs++;
}

async function sessionPour(role: "admin" | "lecteur"): Promise<string> {
  const [u] = await db
    .select({ id: schema.utilisateur.id })
    .from(schema.utilisateur)
    .where(eq(schema.utilisateur.role, role))
    .limit(1);
  if (!u) throw new Error(`Aucun compte ${role} en base.`);

  const jeton = randomBytes(32).toString("base64url");
  await db.insert(schema.session).values({
    empreinte: createHash("sha256").update(jeton).digest("hex"),
    utilisateurId: u.id,
    expireLe: new Date(Date.now() + 3_600_000),
  });
  return jeton;
}

async function aller(chemin: string, jeton?: string) {
  const r = await fetch(BASE + chemin, {
    redirect: "manual",
    headers: jeton ? { cookie: `trousseau_session=${jeton}` } : {},
  });
  return { code: r.status, vers: r.headers.get("location") ?? "", corps: await r.text() };
}

async function main() {
  console.log("\nÉtape E2 — clients\n");

  const admin = await sessionPour("admin");
  const lecteur = await sessionPour("lecteur");

  console.log(" Sans session");
  for (const c of ["/clients", "/clients/nouveau", "/bord"]) {
    const r = await aller(c);
    verifier(`${c} renvoie vers la connexion`, r.code === 307 && r.vers.includes("/connexion"));
  }

  console.log("\n Administrateur");
  const a1 = await aller("/clients", admin);
  verifier("/clients est servi", a1.code === 200);
  verifier("le bouton « Nouveau client » est présent", a1.corps.includes("Nouveau client"));
  const a2 = await aller("/clients/nouveau", admin);
  verifier("/clients/nouveau est servi", a2.code === 200);
  verifier("le formulaire est présent", a2.corps.includes('name="nom"'));
  const a3 = await aller("/administration", admin);
  verifier("/administration est servi", a3.code === 200);

  console.log("\n Lecteur");
  const l1 = await aller("/clients", lecteur);
  verifier("/clients est servi", l1.code === 200);
  verifier(
    "le bouton « Nouveau client » est absent",
    !l1.corps.includes(">Nouveau client<"),
  );
  const l2 = await aller("/clients/nouveau", lecteur);
  verifier(
    "/clients/nouveau est refusé et renvoyé vers /bord",
    l2.code === 307 && l2.vers.includes("/bord"),
    `reçu ${l2.code} ${l2.vers}`,
  );
  const l3 = await aller("/administration", lecteur);
  verifier(
    "/administration est refusé et renvoyé vers /bord",
    l3.code === 307 && l3.vers.includes("/bord"),
    `reçu ${l3.code} ${l3.vers}`,
  );

  /* nettoyage des sessions de test */
  for (const j of [admin, lecteur]) {
    await db
      .delete(schema.session)
      .where(eq(schema.session.empreinte, createHash("sha256").update(j).digest("hex")));
  }

  console.log(echecs === 0 ? "\nTout est vert.\n" : `\n${echecs} contrôle(s) en échec.\n`);
  process.exit(echecs === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("Échec de la vérification :", e);
  process.exit(1);
});

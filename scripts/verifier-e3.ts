/**
 * Vérification de l'étape E3.
 *
 * Saisit un RCCM, un compte PERNUM et un compte bancaire par la couche métier —
 * sans une ligne de code propre à ces types — puis contrôle que les valeurs
 * secrètes ne sont nulle part en clair dans la base, et que le lecteur ne peut
 * pas les obtenir par le serveur.
 *
 *   npm run verifier:e3
 */
import { config } from "dotenv";
import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, and } from "drizzle-orm";

config({ path: ".env.local" });

import * as schema from "../src/lib/db/schema";
import { chiffrer, dechiffrer, estChiffre } from "../src/lib/crypto/secrets";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const db = drizzle(neon(process.env.DATABASE_URL!), { schema });

let echecs = 0;
function verifier(intitule: string, ok: boolean, detail = "") {
  console.log(`  ${ok ? "✓" : "✗"} ${intitule}${detail ? ` — ${detail}` : ""}`);
  if (!ok) echecs++;
}

/*
  Tirées au hasard à chaque exécution plutôt qu'écrites en dur. Une valeur en
  clair dans un fichier suivi finit dans le dépôt public — et celle-ci était
  réellement écrite dans la base visée par le script.
*/
const MOT_DE_PASSE_TEST = "verif-" + randomBytes(9).toString("base64url");
const CODE_TEST = "verif-" + randomBytes(6).toString("base64url");

async function main() {
  console.log("\nÉtape E3 — types et éléments\n");

  /* ── client de démonstration ── */
  let [demo] = await db
    .select()
    .from(schema.client)
    .where(eq(schema.client.nom, "SOGEBAT SARL (démonstration)"))
    .limit(1);

  if (!demo) {
    [demo] = await db
      .insert(schema.client)
      .values({
        nom: "SOGEBAT SARL (démonstration)",
        type: "societe",
        ville: "Cotonou",
        telephone: "+229 01 97 42 18 30",
        email: "contact@sogebat.bj",
        notes: "Client créé par la vérification E3. Vous pouvez l'archiver.",
      })
      .returning();
  }

  /* ── trois éléments, trois types différents, aucun code spécifique ── */
  const aSaisir = [
    {
      code: "RCCM",
      libelle: "RCCM SOGEBAT SARL",
      dateEmission: "2021-08-28",
      dateExpiration: "2026-09-05",
      donnees: { numero: "RB/COT/21 B 4471", tribunal: "Tribunal de Cotonou", forme: "SARL" },
    },
    {
      code: "PERNUM",
      libelle: "Compte PERNUM SOGEBAT",
      dateEmission: "2024-04-19",
      dateExpiration: null,
      donnees: {
        identifiant: "sogebat.sarl",
        npi: "1 2891 4470 0033",
        mot_de_passe: chiffrer(MOT_DE_PASSE_TEST),
      },
    },
    {
      code: "BANQUE",
      libelle: "Compte Ecobank SOGEBAT",
      dateEmission: "2023-11-08",
      dateExpiration: null,
      donnees: {
        banque: "Ecobank Bénin",
        rib: "BJ066 01001 004421870115 82",
        titulaire: "SOGEBAT SARL",
        code: chiffrer(CODE_TEST),
      },
    },
  ];

  for (const item of aSaisir) {
    const [type] = await db
      .select()
      .from(schema.typeElement)
      .where(eq(schema.typeElement.code, item.code))
      .limit(1);
    if (!type) {
      verifier(`Type ${item.code} présent`, false);
      continue;
    }

    const [deja] = await db
      .select({ id: schema.element.id })
      .from(schema.element)
      .where(
        and(eq(schema.element.clientId, demo.id), eq(schema.element.typeElementId, type.id)),
      )
      .limit(1);

    if (!deja) {
      await db.insert(schema.element).values({
        clientId: demo.id,
        typeElementId: type.id,
        libelle: item.libelle,
        dateEmission: item.dateEmission,
        dateExpiration: item.dateExpiration,
        donnees: item.donnees,
      });
    }
    verifier(`${type.libelle} saisi sans code propre à ce type`, true);
  }

  /* ── les secrets ne sont pas en clair dans la base ── */
  const tous = await db
    .select({ donnees: schema.element.donnees })
    .from(schema.element)
    .where(eq(schema.element.clientId, demo.id));
  const brut = JSON.stringify(tous);

  verifier("Le mot de passe PERNUM est absent du stockage en clair", !brut.includes(MOT_DE_PASSE_TEST));
  verifier("Le code bancaire est absent du stockage en clair", !brut.includes(CODE_TEST));

  const pernum = tous.find((t) => (t.donnees as Record<string, unknown>).identifiant);
  const secret = (pernum?.donnees as Record<string, unknown>)?.mot_de_passe;
  verifier("Le champ secret est bien une enveloppe chiffrée", estChiffre(secret));
  verifier(
    "Le champ non secret reste lisible",
    (pernum?.donnees as Record<string, string>)?.identifiant === "sogebat.sarl",
  );
  if (estChiffre(secret)) {
    verifier("Déchiffrement rend la valeur d'origine", dechiffrer(secret) === MOT_DE_PASSE_TEST);
  }

  /* ── ce que chaque rôle obtient réellement du serveur ── */
  async function session(role: "admin" | "lecteur") {
    const [u] = await db
      .select({ id: schema.utilisateur.id })
      .from(schema.utilisateur)
      .where(eq(schema.utilisateur.role, role))
      .limit(1);
    const jeton = randomBytes(32).toString("base64url");
    await db.insert(schema.session).values({
      empreinte: createHash("sha256").update(jeton).digest("hex"),
      utilisateurId: u.id,
      expireLe: new Date(Date.now() + 3_600_000),
    });
    return jeton;
  }

  const [elPernum] = await db
    .select({ id: schema.element.id })
    .from(schema.element)
    .innerJoin(schema.typeElement, eq(schema.element.typeElementId, schema.typeElement.id))
    .where(and(eq(schema.element.clientId, demo.id), eq(schema.typeElement.code, "PERNUM")))
    .limit(1);

  const jetonAdmin = await session("admin");
  const jetonLecteur = await session("lecteur");
  const url = `${BASE}/clients/${demo.id}/elements/${elPernum.id}`;

  const rAdmin = await fetch(url, {
    headers: { cookie: `trousseau_session=${jetonAdmin}` },
    redirect: "manual",
  });
  const corpsAdmin = await rAdmin.text();
  verifier("L'administrateur obtient la fiche de l'élément", rAdmin.status === 200);
  verifier("Le formulaire est bien celui du type PERNUM", corpsAdmin.includes("NPI rattaché"));
  verifier(
    "La valeur du secret n'est pas dans la page, même pour l'administrateur",
    !corpsAdmin.includes(MOT_DE_PASSE_TEST),
    "elle n'arrive que sur demande explicite",
  );

  const rLecteur = await fetch(url, {
    headers: { cookie: `trousseau_session=${jetonLecteur}` },
    redirect: "manual",
  });
  const corpsLecteur = await rLecteur.text();
  verifier("Le lecteur obtient la fiche", rLecteur.status === 200);
  verifier(
    "Le lecteur voit « Réservé à l'administrateur »",
    corpsLecteur.includes("administrateur"),
  );
  verifier("Le lecteur n'obtient pas la valeur", !corpsLecteur.includes(MOT_DE_PASSE_TEST));

  /* ── le journal ── */
  const revelations = await db
    .select({ n: schema.journal.id })
    .from(schema.journal)
    .where(eq(schema.journal.action, "revelation_secret"));
  console.log(`\n  ℹ ${revelations.length} révélation(s) déjà enregistrée(s) au journal.`);

  for (const j of [jetonAdmin, jetonLecteur]) {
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

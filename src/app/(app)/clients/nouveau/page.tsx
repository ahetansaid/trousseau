import Link from "next/link";
import { asc, eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { typeElement } from "@/lib/db/schema";
import { exigerAdminPage } from "@/lib/auth/garde";
import { creerClient } from "../actions";
import FormulaireClient from "../formulaire-client";
import styles from "../fiche.module.css";

export const metadata = { title: "Nouveau client — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageNouveauClient() {
  await exigerAdminPage();

  const types = await db
    .select({ code: typeElement.code, libelle: typeElement.libelle })
    .from(typeElement)
    .where(and(eq(typeElement.categorie, "acces"), eq(typeElement.actif, true)))
    .orderBy(asc(typeElement.ordre));

  // PERNUM en tête : c'est le compte le plus souvent saisi.
  const typesAcces = [
    ...types.filter((t) => t.code === "PERNUM"),
    ...types.filter((t) => t.code !== "PERNUM"),
  ];

  return (
    <div className={styles.zone}>
      <Link href="/bord" className={styles.retour}>
        <span className={styles.f}>←</span> Retour
      </Link>
      <h1 className={styles.titre}>Nouveau client</h1>
      <FormulaireClient
        action={creerClient}
        intitule="Enregistrer"
        retour="/bord"
        typesAcces={typesAcces}
      />
    </div>
  );
}

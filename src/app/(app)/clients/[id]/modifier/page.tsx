import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerAdminPage } from "@/lib/auth/garde";
import { estChiffre } from "@/lib/crypto/secrets";
import { lireChamps, type Donnees } from "@/lib/elements";
import { modifierClient, type EtatFiche } from "../../actions";
import FormulaireClient, { type AccesExistant } from "../../formulaire-client";
import styles from "../../fiche.module.css";

export const metadata = { title: "Modifier un client — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageModifierClient({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigerAdminPage();
  const { id } = await params;
  const numero = Number(id);
  if (!Number.isInteger(numero)) notFound();

  const [c] = await db.select().from(client).where(eq(client.id, numero)).limit(1);
  if (!c) notFound();

  const types = await db
    .select({ code: typeElement.code, libelle: typeElement.libelle })
    .from(typeElement)
    .where(and(eq(typeElement.categorie, "acces"), eq(typeElement.actif, true)))
    .orderBy(asc(typeElement.ordre));

  const typesAcces = [
    ...types.filter((t) => t.code === "PERNUM"),
    ...types.filter((t) => t.code !== "PERNUM"),
  ];

  /* le compte d'accès principal, pour le pré-remplir */
  const [existant] = await db
    .select({
      code: typeElement.code,
      champs: typeElement.champs,
      donnees: element.donnees,
    })
    .from(element)
    .innerJoin(typeElement, eq(element.typeElementId, typeElement.id))
    .where(
      and(
        eq(element.clientId, numero),
        eq(typeElement.categorie, "acces"),
        ne(element.statut, "archive"),
      ),
    )
    .orderBy(asc(typeElement.ordre))
    .limit(1);

  let acces: AccesExistant | null = null;
  if (existant) {
    const champs = lireChamps(existant.champs);
    const donnees = (existant.donnees ?? {}) as Donnees;
    const champIdentifiant = champs.find((ch) => ch.type !== "secret" && donnees[ch.cle]);
    const champSecret = champs.find((ch) => ch.type === "secret");
    acces = {
      code: existant.code,
      identifiant: champIdentifiant ? String(donnees[champIdentifiant.cle]) : "",
      aMotDePasse: Boolean(champSecret && estChiffre(donnees[champSecret.cle])),
    };
  }

  async function enregistrer(precedent: EtatFiche, donnees: FormData) {
    "use server";
    return modifierClient(numero, precedent, donnees);
  }

  return (
    <div className={styles.zone}>
      <Link href="/bord" className={styles.retour}>
        <span className={styles.f}>←</span> Répertoire
      </Link>
      <h1 className={styles.titre}>Modifier la fiche</h1>
      <FormulaireClient
        action={enregistrer}
        client={c}
        intitule="Enregistrer"
        retour={`/clients/${c.id}`}
        typesAcces={typesAcces}
        acces={acces}
      />
    </div>
  );
}

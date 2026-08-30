import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerAdminPage } from "@/lib/auth/garde";
import { estChiffre } from "@/lib/crypto/secrets";
import type { Donnees } from "@/lib/elements";
import { modifierClient, type EtatFiche } from "../../actions";
import FormulaireClient, { type AccesExistant } from "../../formulaire-client";
import styles from "../../fiche.module.css";

export const metadata = { title: "Modifier — Trousseau" };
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

  /* le compte PERNUM, pour pré-remplir le numéro et signaler les codes déjà posés */
  const [existant] = await db
    .select({ donnees: element.donnees })
    .from(element)
    .innerJoin(typeElement, eq(element.typeElementId, typeElement.id))
    .where(
      and(
        eq(element.clientId, numero),
        eq(typeElement.code, "PERNUM"),
        ne(element.statut, "archive"),
      ),
    )
    .limit(1);

  let acces: AccesExistant | null = null;
  if (existant) {
    const d = (existant.donnees ?? {}) as Donnees;
    acces = {
      pernum: d.pernum ? String(d.pernum) : "",
      masterpin: estChiffre(d.masterpin),
      verificon: estChiffre(d.verificon),
      motDePasse: estChiffre(d.mot_de_passe),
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
      <h1 className={styles.titre}>Modifier</h1>
      <FormulaireClient
        action={enregistrer}
        client={c}
        intitule="Enregistrer"
        retour="/bord"
        acces={acces}
      />
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { client } from "@/lib/db/schema";
import { exigerAdminPage } from "@/lib/auth/garde";
import { modifierClient, type EtatFiche } from "../../actions";
import FormulaireClient from "../../formulaire-client";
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

  async function enregistrer(precedent: EtatFiche, donnees: FormData) {
    "use server";
    return modifierClient(numero, precedent, donnees);
  }

  return (
    <div className={styles.zone}>
      <Link href={`/clients/${c.id}`} className={styles.retour}>
        <span className={styles.f}>←</span> {c.nom}
      </Link>
      <h1 className={styles.titre}>Modifier la fiche</h1>
      <FormulaireClient
        action={enregistrer}
        client={c}
        intitule="Enregistrer"
        retour={`/clients/${c.id}`}
      />
    </div>
  );
}

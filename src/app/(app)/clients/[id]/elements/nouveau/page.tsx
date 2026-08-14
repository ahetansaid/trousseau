import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, typeElement } from "@/lib/db/schema";
import { exigerAdminPage } from "@/lib/auth/garde";
import { composerAffichage, lireChamps } from "@/lib/elements";
import { creerElement, type EtatElement } from "../actions";
import FormulaireElement from "../formulaire-element";
import styles from "../element.module.css";

export const metadata = { title: "Nouvel élément — Trousseau" };
export const dynamic = "force-dynamic";

const ETIQUETTES: Record<string, string> = {
  document: "Documents",
  acces: "Accès",
  autre: "Autres",
};

export default async function PageNouvelElement({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  await exigerAdminPage();
  const { id } = await params;
  const { type: codeType } = await searchParams;
  const clientId = Number(id);
  if (!Number.isInteger(clientId)) notFound();

  const [c] = await db
    .select({ id: client.id, nom: client.nom })
    .from(client)
    .where(eq(client.id, clientId))
    .limit(1);
  if (!c) notFound();

  /* ── deuxième temps : le type est choisi, on affiche son formulaire ── */
  if (codeType) {
    const [t] = await db
      .select()
      .from(typeElement)
      .where(and(eq(typeElement.code, codeType), eq(typeElement.actif, true)))
      .limit(1);
    if (!t) notFound();

    const champs = lireChamps(t.champs);

    async function enregistrer(precedent: EtatElement, donnees: FormData) {
      "use server";
      return creerElement(clientId, t.id, precedent, donnees);
    }

    return (
      <div className={styles.zone}>
        <Link href={`/clients/${c.id}/elements/nouveau`} className={styles.retour}>
          <span className={styles.f}>←</span> Changer de type
        </Link>
        <div className={styles.tete}>
          <h1>
            {t.libelle} — {c.nom}
          </h1>
        </div>
        <FormulaireElement
          action={enregistrer}
          type={{
            code: t.code,
            libelle: t.libelle,
            categorie: t.categorie,
            aEcheance: t.aEcheance,
          }}
          champs={champs}
          valeurs={composerAffichage(champs, {})}
          elementId={null}
          admin
          intitule="Créer l'élément"
          retour={`/clients/${c.id}`}
        />
      </div>
    );
  }

  /* ── premier temps : choisir le type ── */
  const types = await db
    .select()
    .from(typeElement)
    .where(eq(typeElement.actif, true))
    .orderBy(asc(typeElement.ordre));

  const parCategorie = ["document", "acces", "autre"]
    .map((cat) => ({ cat, liste: types.filter((t) => t.categorie === cat) }))
    .filter((g) => g.liste.length);

  let rang = 0;

  return (
    <div className={styles.zone}>
      <Link href={`/clients/${c.id}`} className={styles.retour}>
        <span className={styles.f}>←</span> {c.nom}
      </Link>
      <h1 className={styles.titre}>Ajouter un élément</h1>
      <p className={styles.sousTitre}>
        Choisissez ce que vous détenez pour ce client. Le formulaire de saisie sera construit à
        partir du type retenu.
      </p>

      {parCategorie.map((g) => (
        <div key={g.cat}>
          <p className={styles.rubrique}>{ETIQUETTES[g.cat] ?? g.cat}</p>
          <div className={styles.grilleTypes}>
            {g.liste.map((t) => {
              const champs = lireChamps(t.champs);
              const secrets = champs.filter((ch) => ch.type === "secret").length;
              return (
                <Link
                  key={t.id}
                  href={`/clients/${c.id}/elements/nouveau?type=${t.code}`}
                  className={styles.typeCarte}
                  style={{ "--i": rang++ } as React.CSSProperties}
                >
                  <span className={styles.typeNom}>{t.libelle}</span>
                  <span className={styles.typeInfo}>
                    {champs.length} champ{champs.length > 1 ? "s" : ""}
                    {secrets ? ` · ${secrets} secret${secrets > 1 ? "s" : ""}` : ""}
                    {t.aEcheance ? " · avec échéance" : ""}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

import Link from "next/link";
import { and, asc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { joursAvant } from "@/lib/elements";
import { pluriel } from "@/lib/format";
import BarreRecherche from "./barre-recherche";
import VuesClients, { type LigneClient } from "./vues-clients";
import styles from "./clients.module.css";

export const metadata = { title: "Clients — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageClients({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ville?: string; archives?: string }>;
}) {
  const moi = await exigerUtilisateur();
  const { q, ville, archives } = await searchParams;

  const conditions = [];
  if (!archives) conditions.push(ne(client.statut, "archive"));
  if (ville) conditions.push(eq(client.ville, ville));
  if (q) {
    const motif = `%${q}%`;
    conditions.push(
      or(
        ilike(client.nom, motif),
        ilike(client.ville, motif),
        ilike(client.telephone, motif),
        ilike(client.email, motif),
      ),
    );
  }

  const lignesBrutes = await db
    .select({
      id: client.id,
      nom: client.nom,
      type: client.type,
      ville: client.ville,
      telephone: client.telephone,
      email: client.email,
      statut: client.statut,
      documents: sql<number>`(
        select count(*)::int from ${element}
        join ${typeElement} on ${typeElement.id} = ${element.typeElementId}
        where ${element.clientId} = ${client.id}
          and ${element.statut} <> 'archive'
          and ${typeElement.categorie} = 'document'
      )`,
      acces: sql<number>`(
        select count(*)::int from ${element}
        join ${typeElement} on ${typeElement.id} = ${element.typeElementId}
        where ${element.clientId} = ${client.id}
          and ${element.statut} <> 'archive'
          and ${typeElement.categorie} = 'acces'
      )`,
      elements: sql<number>`(
        select count(*)::int from ${element}
        where ${element.clientId} = ${client.id} and ${element.statut} <> 'archive'
      )`,
      prochaine: sql<string | null>`(
        select min(${element.dateExpiration})::text from ${element}
        where ${element.clientId} = ${client.id}
          and ${element.statut} <> 'archive'
          and ${element.dateExpiration} is not null
      )`,
    })
    .from(client)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(client.nom));

  const lignes: LigneClient[] = lignesBrutes.map((l) => ({
    ...l,
    jours: joursAvant(l.prochaine),
  }));

  const villes = (
    await db
      .selectDistinct({ ville: client.ville })
      .from(client)
      .where(ne(client.statut, "archive"))
      .orderBy(asc(client.ville))
  )
    .map((v) => v.ville)
    .filter((v): v is string => Boolean(v));

  const admin = moi.role === "admin";
  const filtre = Boolean(q || ville);

  const requete = new URLSearchParams();
  if (q) requete.set("q", q);
  if (ville) requete.set("ville", ville);
  if (archives) requete.set("archives", "1");

  return (
    <div className={styles.zone}>
      <div className={styles.tete}>
        <h1>Clients</h1>
        {admin ? (
          <Link
            href="/clients/nouveau"
            className={`${styles.btn} ${styles.btnPrimaire}`}
            data-guide="nouveau-client"
          >
            Nouveau client
          </Link>
        ) : null}
      </div>

      <BarreRecherche villes={villes} />

      {lignes.length ? (
        <>
          <p className={styles.compte}>
            {lignes.length} {pluriel(lignes.length, "client")}
            {filtre ? " trouvé" + (lignes.length > 1 ? "s" : "") : ""}
          </p>
          <VuesClients lignes={lignes} admin={admin} requete={requete.toString()} />
        </>
      ) : (
        <div className={styles.vide}>
          {filtre ? (
            <p style={{ margin: 0 }}>Aucun client ne correspond à cette recherche.</p>
          ) : (
            <>
              <p style={{ margin: 0 }}>
                Le répertoire est vide. C&apos;est ici que vos dossiers papier prennent place.
              </p>
              {admin ? (
                <Link href="/clients/nouveau" className={`${styles.btn} ${styles.btnPrimaire}`}>
                  Ajouter le premier client
                </Link>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}

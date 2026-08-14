import Link from "next/link";
import { and, asc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { initiales, pluriel } from "@/lib/format";
import BarreRecherche from "./barre-recherche";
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

  const lignes = await db
    .select({
      id: client.id,
      nom: client.nom,
      type: client.type,
      ville: client.ville,
      statut: client.statut,
      elements: sql<number>`(select count(*)::int from ${element} where ${element.clientId} = ${client.id})`,
    })
    .from(client)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(client.nom));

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
          <div className={styles.liste} data-guide="liste">
            {lignes.map((c, i) => (
              <Link
                key={c.id}
                href={`/clients/${c.id}`}
                className={`${styles.item} ${c.statut === "archive" ? styles.archive : ""}`}
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className={styles.jeton}>{initiales(c.nom)}</span>
                <span className={styles.corps}>
                  <span className={styles.nom}>{c.nom}</span>
                  <span className={styles.sous}>
                    {[c.ville, c.type === "particulier" ? "particulier" : "société"]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className={styles.stats}>
                  <span className={styles.stat}>
                    <span className={styles.statN}>{c.elements}</span>
                    <span className={styles.statL}>éléments</span>
                  </span>
                </span>
                <span
                  className={`${styles.puce} ${
                    c.statut === "actif" ? styles.puceOk : styles.puceNeutre
                  }`}
                >
                  {c.statut}
                </span>
              </Link>
            ))}
          </div>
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

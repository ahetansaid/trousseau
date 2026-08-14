import Link from "next/link";
import { desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { dateFr, initiales, pluriel } from "@/lib/format";
import styles from "./bord.module.css";

export const metadata = { title: "Tableau de bord — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageBord() {
  const moi = await exigerUtilisateur();

  const [actifs, elements, types, derniers] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(client).where(eq(client.statut, "actif")),
    db.select({ n: sql<number>`count(*)::int` }).from(element),
    db.select({ n: sql<number>`count(*)::int` }).from(typeElement),
    db
      .select({
        id: client.id,
        nom: client.nom,
        ville: client.ville,
        creeLe: client.creeLe,
      })
      .from(client)
      .where(ne(client.statut, "archive"))
      .orderBy(desc(client.creeLe))
      .limit(5),
  ]);

  const aujourdhui = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const vide = actifs[0].n === 0;

  return (
    <div className={styles.zone}>
      <div className={styles.tete}>
        <h1>Tableau de bord</h1>
        <span className={styles.date}>{aujourdhui}</span>
      </div>

      <div className={styles.etat} data-guide="compteurs">
        <div className={styles.tuile}>
          <span className={styles.cap}>
            <span className={styles.pt} />
            Clients actifs
          </span>
          <span className={styles.val}>{actifs[0].n}</span>
          <span className={styles.pied}>au portefeuille</span>
        </div>
        <div className={styles.tuile}>
          <span className={styles.cap}>
            <span className={styles.pt} />
            Éléments
          </span>
          <span className={styles.val}>{elements[0].n}</span>
          <span className={styles.pied}>documents et accès</span>
        </div>
        <div className={styles.tuile}>
          <span className={styles.cap}>
            <span className={styles.pt} />
            Types disponibles
          </span>
          <span className={styles.val}>{types[0].n}</span>
          <span className={styles.pied}>modifiables sans migration</span>
        </div>
      </div>

      {vide ? (
        <div className={styles.demarrer}>
          <p className={styles.demarrerTitre}>Le répertoire est vide</p>
          <p className={styles.demarrerTexte}>
            Commencez par saisir vos clients. Leurs documents et leurs accès viendront s&apos;y
            rattacher à l&apos;étape suivante.
          </p>
          {moi.role === "admin" ? (
            <Link href="/clients/nouveau" className={styles.bouton}>
              Ajouter le premier client
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <p className={styles.rubrique}>Derniers ajouts</p>
          <div className={styles.liste}>
            {derniers.map((c, i) => (
              <Link
                key={c.id}
                href={`/clients/${c.id}`}
                className={styles.ligne}
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className={styles.jeton}>{initiales(c.nom)}</span>
                <span className={styles.ligneCorps}>
                  <span className={styles.ligneNom}>{c.nom}</span>
                  <span className={styles.ligneSous}>
                    {[c.ville, `ajouté le ${dateFr(c.creeLe, true)}`].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className={styles.fleche} aria-hidden="true">
                  →
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      <p className={styles.note}>
        Étape E2 en place : les clients se créent, se modifient, s&apos;archivent et se retrouvent.
        Les documents, les accès et l&apos;alerte sur les échéances arrivent aux étapes E3 et E4 —
        c&apos;est alors que cet écran affichera ce qui expire, {pluriel(elements[0].n, "élément")}{" "}
        par {pluriel(elements[0].n, "élément")}.
      </p>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, fichier, typeElement } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { dateFr, initiales } from "@/lib/format";
import { taillePourHumain } from "@/lib/fichiers";
import {
  joursAvant,
  lireChamps,
  niveauEcheance,
  referenceDe,
  texteEcheance,
  type Donnees,
} from "@/lib/elements";
import Archiver from "./archiver";
import ListeElements, { type ElementResume } from "./liste-elements";
import styles from "../fiche.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c] = await db
    .select({ nom: client.nom })
    .from(client)
    .where(eq(client.id, Number(id)))
    .limit(1);
  return { title: c ? `${c.nom} — Trousseau` : "Client — Trousseau" };
}

export default async function PageFicheClient({ params }: { params: Promise<{ id: string }> }) {
  const moi = await exigerUtilisateur();
  const { id } = await params;
  const numero = Number(id);
  if (!Number.isInteger(numero)) notFound();

  const [c] = await db.select().from(client).where(eq(client.id, numero)).limit(1);
  if (!c) notFound();

  const lignes = await db
    .select({
      id: element.id,
      libelle: element.libelle,
      dateExpiration: element.dateExpiration,
      donnees: element.donnees,
      categorie: typeElement.categorie,
      typeLibelle: typeElement.libelle,
      champs: typeElement.champs,
    })
    .from(element)
    .innerJoin(typeElement, eq(element.typeElementId, typeElement.id))
    .where(and(eq(element.clientId, numero), ne(element.statut, "archive")))
    .orderBy(asc(typeElement.ordre), asc(element.libelle));

  const elements: ElementResume[] = lignes.map((l) => {
    const champs = lireChamps(l.champs);
    const jours = joursAvant(l.dateExpiration);
    return {
      id: l.id,
      libelle: l.libelle,
      categorie: l.categorie,
      typeLibelle: l.typeLibelle,
      reference: referenceDe(champs, (l.donnees ?? {}) as Donnees),
      aSecret: champs.some((c) => c.type === "secret"),
      jours,
      niveau: niveauEcheance(jours),
      echeance: texteEcheance(jours),
    };
  });

  const pieces = await db
    .select({
      id: fichier.id,
      nom: fichier.nom,
      typeMime: fichier.typeMime,
      taille: fichier.taille,
      televerseLe: fichier.televerseLe,
    })
    .from(fichier)
    .where(eq(fichier.clientId, numero))
    .orderBy(asc(fichier.televerseLe));

  const admin = moi.role === "admin";
  const archive = c.statut === "archive";

  return (
    <div className={styles.zone}>
      <Link href="/clients" className={styles.retour}>
        <span className={styles.f}>←</span> Tous les clients
      </Link>

      <div className={styles.enTete}>
        <div className={styles.identite}>
          <span className={styles.jeton}>{initiales(c.nom)}</span>
          <div>
            <h1 className={styles.nom}>{c.nom}</h1>

            <span
              className={`${styles.puce} ${
                archive ? styles.puceArchive : c.statut === "actif" ? styles.puceOk : styles.puceNeutre
              }`}
            >
              {c.statut}
            </span>{" "}
            <span className={`${styles.puce} ${styles.puceNeutre}`}>
              {c.type === "particulier" ? "particulier" : "société"}
            </span>

            <div className={styles.attrs}>
              {c.ville ? (
                <span>
                  <b>Ville</b> {c.ville}
                </span>
              ) : null}
              {c.telephone ? (
                <span>
                  <b>Téléphone</b> <a href={`tel:${c.telephone.replace(/\s/g, "")}`}>{c.telephone}</a>
                </span>
              ) : null}
              {c.email ? (
                <span>
                  <b>Email</b> <a href={`mailto:${c.email}`}>{c.email}</a>
                </span>
              ) : null}
              {c.adresse ? (
                <span>
                  <b>Adresse</b> {c.adresse}
                </span>
              ) : null}
              <span>
                <b>Au répertoire depuis</b> {dateFr(c.creeLe)}
              </span>
            </div>

            {c.notes ? <div className={styles.notes}>{c.notes}</div> : null}
          </div>
        </div>

        {admin ? (
          <div className={styles.actions}>
            <Link href={`/clients/${c.id}/modifier`} className={styles.btn}>
              Modifier
            </Link>
            <Archiver id={c.id} archive={archive} />
          </div>
        ) : null}
      </div>

      {pieces.length ? (
        <>
          <p className={styles.rubrique}>Pièces jointes · {pieces.length}</p>
          <div className={styles.pieces}>
            {pieces.map((p) => (
              <a
                key={p.id}
                href={`/fichiers/${p.id}`}
                target="_blank"
                rel="noreferrer"
                className={styles.piece}
              >
                <span className={styles.pieceIcone} aria-hidden="true">
                  {p.typeMime === "application/pdf" ? "PDF" : "IMG"}
                </span>
                <span className={styles.pieceCorps}>
                  <span className={styles.pieceNom}>{p.nom}</span>
                  <span className={styles.pieceInfo}>
                    {taillePourHumain(p.taille)} · {dateFr(p.televerseLe, true)}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </>
      ) : null}

      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <p className={styles.rubrique}>
          Documents et accès {elements.length ? `· ${elements.length}` : ""}
        </p>
        {admin && elements.length ? (
          <Link href={`/clients/${c.id}/elements/nouveau`} className={styles.btn}>
            Ajouter un élément
          </Link>
        ) : null}
      </div>

      <ListeElements clientId={c.id} elements={elements} admin={admin} />
    </div>
  );
}

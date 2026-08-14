import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { client, element, typeElement } from "@/lib/db/schema";
import { exigerUtilisateur } from "@/lib/auth/garde";
import {
  composerAffichage,
  joursAvant,
  lireChamps,
  niveauEcheance,
  texteEcheance,
  type Donnees,
} from "@/lib/elements";
import { modifierElement, type EtatElement } from "../actions";
import FormulaireElement from "../formulaire-element";
import ArchiverElement from "./archiver-element";
import styles from "../element.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ eid: string }> }) {
  const { eid } = await params;
  const [el] = await db
    .select({ libelle: element.libelle })
    .from(element)
    .where(eq(element.id, Number(eid)))
    .limit(1);
  return { title: el ? `${el.libelle} — Trousseau` : "Élément — Trousseau" };
}

const PUCE: Record<string, string> = {
  critique: styles.puceCritique,
  attention: styles.puceAttention,
  ok: styles.puceOk,
  aucun: styles.puceNeutre,
};

export default async function PageElement({
  params,
}: {
  params: Promise<{ id: string; eid: string }>;
}) {
  const moi = await exigerUtilisateur();
  const { id, eid } = await params;
  const clientId = Number(id);
  const elementId = Number(eid);
  if (!Number.isInteger(clientId) || !Number.isInteger(elementId)) notFound();

  const [el] = await db.select().from(element).where(eq(element.id, elementId)).limit(1);
  if (!el || el.clientId !== clientId) notFound();

  const [[c], [t]] = await Promise.all([
    db.select({ id: client.id, nom: client.nom }).from(client).where(eq(client.id, clientId)).limit(1),
    db.select().from(typeElement).where(eq(typeElement.id, el.typeElementId)).limit(1),
  ]);
  if (!c || !t) notFound();

  const champs = lireChamps(t.champs);
  const valeurs = composerAffichage(champs, (el.donnees ?? {}) as Donnees);
  const jours = joursAvant(el.dateExpiration);
  const niveau = niveauEcheance(jours);
  const admin = moi.role === "admin";

  async function enregistrer(precedent: EtatElement, donnees: FormData) {
    "use server";
    return modifierElement(elementId, precedent, donnees);
  }

  return (
    <div className={styles.zone}>
      <Link href={`/clients/${c.id}`} className={styles.retour}>
        <span className={styles.f}>←</span> {c.nom}
      </Link>

      <div className={styles.tete}>
        <h1>{el.libelle}</h1>
        <div style={{ display: "flex", gap: ".5rem", alignItems: "center", flexWrap: "wrap" }}>
          {el.statut === "archive" ? (
            <span className={`${styles.puce} ${styles.puceNeutre}`}>archivé</span>
          ) : null}
          <span className={`${styles.puce} ${PUCE[niveau]}`}>{texteEcheance(jours)}</span>
          {admin && el.statut !== "archive" ? <ArchiverElement id={el.id} /> : null}
        </div>
      </div>

      <FormulaireElement
        action={enregistrer}
        type={{ code: t.code, libelle: t.libelle, categorie: t.categorie, aEcheance: t.aEcheance }}
        champs={champs}
        valeurs={valeurs}
        entete={{
          libelle: el.libelle,
          dateEmission: el.dateEmission,
          dateExpiration: el.dateExpiration,
          notes: el.notes,
        }}
        elementId={el.id}
        admin={admin}
        intitule="Enregistrer"
        retour={`/clients/${c.id}`}
      />
    </div>
  );
}

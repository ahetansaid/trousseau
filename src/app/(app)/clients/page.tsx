import Link from "next/link";
import { exigerUtilisateur } from "@/lib/auth/garde";
import { pluriel } from "@/lib/format";
import { lireClients, lireVilles } from "./donnees";
import BarreRecherche from "./barre-recherche";
import VuesClients from "./vues-clients";
import styles from "./clients.module.css";

export const metadata = { title: "Clients — Trousseau" };
export const dynamic = "force-dynamic";

export default async function PageClients({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ville?: string; archives?: string }>;
}) {
  const moi = await exigerUtilisateur();
  const filtre = await searchParams;

  const [lignes, villes] = await Promise.all([lireClients(filtre), lireVilles()]);

  const admin = moi.role === "admin";
  const filtreActif = Boolean(filtre.q || filtre.ville);

  const requete = new URLSearchParams();
  if (filtre.q) requete.set("q", filtre.q);
  if (filtre.ville) requete.set("ville", filtre.ville);
  if (filtre.archives) requete.set("archives", "1");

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
            {filtreActif ? " trouvé" + (lignes.length > 1 ? "s" : "") : ""}
          </p>
          <VuesClients lignes={lignes} admin={admin} requete={requete.toString()} />
        </>
      ) : (
        <div className={styles.vide}>
          {filtreActif ? (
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

import { exigerAdminPage } from "@/lib/auth/garde";
import AVenir from "../a-venir";

export const metadata = { title: "Administration — Trousseau" };

/**
 * La page n'a pas encore de contenu, mais la garde est déjà en place :
 * un lecteur qui atteint cette adresse est refusé côté serveur.
 */
export default async function PageAdministration() {
  await exigerAdminPage();

  return (
    <AVenir
      titre="Administration"
      etape="Étape E5"
      contenu="Gestion des comptes, des types d'éléments et consultation du journal. En attendant, les comptes se créent en ligne de commande avec « npm run utilisateur », et les seize types livrés sont déjà en base."
    />
  );
}

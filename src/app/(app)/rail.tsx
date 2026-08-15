"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { seDeconnecter } from "@/app/connexion/actions";
import type { UtilisateurSession } from "@/lib/types";
import BasculeTheme from "./bascule-theme";
import { BoutonGuide } from "./guide/guide";
import styles from "./shell.module.css";

const ENTREES = [
  { href: "/bord", titre: "Répertoire" },
  { href: "/clients", titre: "Fiches clients" },
  { href: "/inventaire", titre: "Inventaire" },
  { href: "/administration", titre: "Administration", adminSeul: true },
];

export default function Rail({ utilisateur }: { utilisateur: UtilisateurSession }) {
  const chemin = usePathname();
  const admin = utilisateur.role === "admin";

  return (
    <aside className={styles.rail}>
      <div className={styles.marque}>
        <span className={styles.nom}>Trousseau</span>
        <span className={styles.sous}>Répertoire clients</span>
      </div>

      <nav className={styles.nav} data-guide="navigation">
        {ENTREES.filter((e) => admin || !e.adminSeul).map((e) => {
          const actif = chemin === e.href || chemin.startsWith(e.href + "/");
          return (
            <Link
              key={e.href}
              href={e.href}
              className={`${styles.lien} ${actif ? styles.actif : ""}`}
              aria-current={actif ? "page" : undefined}
            >
              {e.titre}
            </Link>
          );
        })}
      </nav>

      <div className={styles.pied}>
        <BoutonGuide />

        <span className={styles.etiquette}>Thème</span>
        <div data-guide="theme">
          <BasculeTheme />
        </div>

        <Link href="/compte" className={styles.qui}>
          <span className={styles.quiNom}>{utilisateur.nom}</span>
          <span className={`${styles.role} ${admin ? styles.roleAdmin : ""}`}>
            {admin ? "Administrateur" : "Lecteur"} · mon compte
          </span>
        </Link>
        <form action={seDeconnecter}>
          <button type="submit" className={styles.sortir} style={{ width: "100%" }}>
            Se déconnecter
          </button>
        </form>
      </div>
    </aside>
  );
}

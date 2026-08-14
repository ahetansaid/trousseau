"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "./clients.module.css";

/**
 * Recherche et filtre. L'état vit dans l'URL : une recherche est donc
 * partageable et survit à un rechargement.
 */
export default function BarreRecherche({ villes }: { villes: string[] }) {
  const router = useRouter();
  const parametres = useSearchParams();
  const [q, setQ] = useState(parametres.get("q") ?? "");
  const premier = useRef(true);

  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    const minuteur = setTimeout(() => {
      const p = new URLSearchParams(parametres.toString());
      if (q.trim()) p.set("q", q.trim());
      else p.delete("q");
      router.replace(`/clients${p.toString() ? `?${p}` : ""}`, { scroll: false });
    }, 220);
    return () => clearTimeout(minuteur);
  }, [q, parametres, router]);

  function changerVille(ville: string) {
    const p = new URLSearchParams(parametres.toString());
    if (ville) p.set("ville", ville);
    else p.delete("ville");
    router.replace(`/clients${p.toString() ? `?${p}` : ""}`, { scroll: false });
  }

  function changerStatut(inclureArchives: boolean) {
    const p = new URLSearchParams(parametres.toString());
    if (inclureArchives) p.set("archives", "1");
    else p.delete("archives");
    router.replace(`/clients${p.toString() ? `?${p}` : ""}`, { scroll: false });
  }

  return (
    <div className={styles.outils}>
      <div className={styles.champRech} data-guide="recherche">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Nom, ville, téléphone…"
          aria-label="Rechercher un client"
        />
      </div>

      <select
        className={styles.filtre}
        value={parametres.get("ville") ?? ""}
        onChange={(e) => changerVille(e.target.value)}
        aria-label="Filtrer par ville"
      >
        <option value="">Toutes les villes</option>
        {villes.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>

      <select
        className={styles.filtre}
        value={parametres.get("archives") ? "1" : ""}
        onChange={(e) => changerStatut(Boolean(e.target.value))}
        aria-label="Inclure les archives"
      >
        <option value="">Dossiers en cours</option>
        <option value="1">Archives comprises</option>
      </select>
    </div>
  );
}

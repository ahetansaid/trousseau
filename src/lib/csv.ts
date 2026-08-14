/**
 * Fabrication d'un CSV lisible par Excel.
 *
 * Deux détails font toute la différence à l'ouverture :
 * le point-virgule comme séparateur, qu'Excel attend en configuration
 * française, et la marque d'ordre des octets en tête, sans laquelle les
 * accents ressortent en caractères illisibles.
 */

function echapper(valeur: unknown): string {
  if (valeur === null || valeur === undefined) return "";
  const texte = String(valeur);
  if (/[";\n\r]/.test(texte)) return `"${texte.replace(/"/g, '""')}"`;
  return texte;
}

export function fabriquerCsv(entetes: string[], lignes: unknown[][]): string {
  const corps = [entetes, ...lignes].map((l) => l.map(echapper).join(";")).join("\r\n");
  return "﻿" + corps;
}

export function reponseCsv(nom: string, contenu: string): Response {
  return new Response(contenu, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${nom}"`,
      "cache-control": "no-store",
    },
  });
}

/** Horodatage court pour les noms de fichiers : 2026-08-15. */
export function dateFichier(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Date en AAAA-MM-JJ, quelle que soit la forme reçue.
 *
 * Le pilote HTTP de Neon rend les horodatages tantôt en objet Date, tantôt en
 * chaîne selon la colonne. Appeler toIsoString() à l'aveugle casse dans le
 * second cas — ce qui est précisément arrivé sur l'export des clients.
 */
export function dateIso(valeur: Date | string | null | undefined): string {
  if (!valeur) return "";
  if (valeur instanceof Date) return valeur.toISOString().slice(0, 10);
  return String(valeur).slice(0, 10);
}

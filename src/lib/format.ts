/** Mise en forme partagée entre les écrans. Aucune dépendance au serveur. */

const MOIS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

const MOIS_COURT = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
];

export function dateFr(valeur: string | Date | null | undefined, court = false): string {
  if (!valeur) return "—";
  const d = typeof valeur === "string" ? new Date(valeur + (valeur.length === 10 ? "T12:00:00" : "")) : valeur;
  if (Number.isNaN(d.getTime())) return "—";
  const mois = court ? MOIS_COURT : MOIS;
  return `${d.getDate()} ${mois[d.getMonth()]} ${d.getFullYear()}`;
}

/** Initiales d'un nom, pour le jeton des fiches. « SOGEBAT SARL » → « SS ». */
export function initiales(nom: string): string {
  const mots = nom
    .replace(/[^A-Za-zÀ-ÿ ]/g, " ")
    .trim()
    .split(/\s+/)
    .filter((m) => m.length > 1);
  const a = mots[0]?.charAt(0) ?? "?";
  const b = mots[1]?.charAt(0) ?? "";
  return (a + b).toUpperCase();
}

export function pluriel(n: number, singulier: string, pluriel?: string): string {
  return n > 1 ? (pluriel ?? singulier + "s") : singulier;
}

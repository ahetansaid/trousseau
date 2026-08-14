import "server-only";
import { chiffrer, dechiffrer, estChiffre } from "@/lib/crypto/secrets";
import type { ChampDefinition } from "@/lib/types";

/**
 * Passage entre le formulaire et la base pour le champ `donnees` d'un élément.
 *
 * Toute la sensibilité tient dans le type de champ : un champ `secret` est
 * chiffré à l'écriture et n'est jamais renvoyé en clair à l'affichage. Le reste
 * du code n'a pas à s'en souvenir — il suffit de passer par ces deux fonctions.
 */

export type Donnees = Record<string, unknown>;

/** Ce qu'un écran reçoit : les valeurs ordinaires, et pour les secrets un simple témoin. */
export type DonneesAffichables = Record<string, { valeur: string; secret: boolean; rempli: boolean }>;

export function lireChamps(brut: unknown): ChampDefinition[] {
  return Array.isArray(brut) ? (brut as ChampDefinition[]) : [];
}

/**
 * Construit le `donnees` à enregistrer.
 *
 * `ancien` sert à la modification : un champ secret laissé vide conserve la
 * valeur déjà en base, au lieu de l'effacer. Sans quoi rouvrir un formulaire et
 * l'enregistrer suffirait à perdre un mot de passe.
 */
export function composerDonnees(
  champs: ChampDefinition[],
  formulaire: FormData,
  ancien: Donnees = {},
): Donnees {
  const sortie: Donnees = {};

  for (const champ of champs) {
    const saisi = String(formulaire.get(`champ_${champ.cle}`) ?? "").trim();

    if (champ.type === "secret") {
      const efface = formulaire.get(`effacer_${champ.cle}`) === "1";
      if (efface) continue;
      if (saisi) sortie[champ.cle] = chiffrer(saisi);
      else if (estChiffre(ancien[champ.cle])) sortie[champ.cle] = ancien[champ.cle];
      continue;
    }

    if (saisi) sortie[champ.cle] = saisi;
  }

  return sortie;
}

/** Prépare l'affichage : les secrets ne sortent jamais d'ici en clair. */
export function composerAffichage(champs: ChampDefinition[], donnees: Donnees): DonneesAffichables {
  const sortie: DonneesAffichables = {};

  for (const champ of champs) {
    const valeur = donnees[champ.cle];
    if (champ.type === "secret") {
      sortie[champ.cle] = { valeur: "", secret: true, rempli: estChiffre(valeur) };
    } else {
      sortie[champ.cle] = { valeur: valeur == null ? "" : String(valeur), secret: false, rempli: valeur != null };
    }
  }

  return sortie;
}

/**
 * Déchiffre un seul champ secret. Le seul endroit du code où une valeur
 * sensible redevient lisible ; l'appelant doit avoir vérifié le rôle et
 * journaliser l'accès.
 */
export function revelerChamp(champs: ChampDefinition[], donnees: Donnees, cle: string): string {
  const champ = champs.find((c) => c.cle === cle);
  if (!champ || champ.type !== "secret") {
    throw new Error(`« ${cle} » n'est pas un champ secret de ce type.`);
  }
  const valeur = donnees[cle];
  if (!estChiffre(valeur)) return "";
  return dechiffrer(valeur);
}

/** Contrôle des champs requis et des listes fermées. */
export function critiquerDonnees(
  champs: ChampDefinition[],
  formulaire: FormData,
  creation: boolean,
  ancien: Donnees = {},
): Record<string, string> | null {
  const fautes: Record<string, string> = {};

  for (const champ of champs) {
    const saisi = String(formulaire.get(`champ_${champ.cle}`) ?? "").trim();

    if (champ.requis) {
      const dejaLa = champ.type === "secret" && !creation && estChiffre(ancien[champ.cle]);
      if (!saisi && !dejaLa) fautes[champ.cle] = "Ce champ est obligatoire.";
    }

    if (saisi && champ.type === "liste" && champ.options?.length && !champ.options.includes(saisi)) {
      fautes[champ.cle] = "Valeur hors de la liste.";
    }

    if (saisi && champ.type === "nombre" && Number.isNaN(Number(saisi.replace(/\s/g, "")))) {
      fautes[champ.cle] = "Ce champ attend un nombre.";
    }
  }

  return Object.keys(fautes).length ? fautes : null;
}

/** Le premier champ non secret : sert de référence dans les listes. */
export function referenceDe(champs: ChampDefinition[], donnees: Donnees): string {
  const champ = champs.find((c) => c.type !== "secret" && donnees[c.cle]);
  return champ ? String(donnees[champ.cle]) : "";
}

/** Jours restants avant expiration. Négatif si dépassé, null s'il n'y a pas d'échéance. */
export function joursAvant(date: string | null): number | null {
  if (!date) return null;
  const cible = new Date(date + "T12:00:00");
  const aujourdhui = new Date();
  aujourdhui.setHours(12, 0, 0, 0);
  return Math.round((cible.getTime() - aujourdhui.getTime()) / 86_400_000);
}

export function niveauEcheance(jours: number | null): "aucun" | "ok" | "attention" | "critique" {
  if (jours === null) return "aucun";
  if (jours < 0) return "critique";
  if (jours <= 30) return "attention";
  return "ok";
}

export function texteEcheance(jours: number | null): string {
  if (jours === null) return "Sans échéance";
  if (jours < 0) return `Expiré depuis ${Math.abs(jours)} j`;
  if (jours === 0) return "Expire aujourd'hui";
  if (jours === 1) return "Expire demain";
  return `Dans ${jours} j`;
}

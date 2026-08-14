/** Les sept types de champ qu'un type d'élément peut déclarer. */
export type TypeChamp =
  | "texte"
  | "texte_long"
  | "nombre"
  | "date"
  | "liste"
  | "url"
  | "secret";

/**
 * Définition d'un champ dans un type d'élément.
 *
 * Un champ `secret` porte à lui seul tout le comportement sensible : chiffré en
 * base, masqué à l'écran, invisible pour le rôle lecteur, absent du journal, et
 * sa révélation est enregistrée. Le déclarer suffit.
 */
export type ChampDefinition = {
  cle: string;
  libelle: string;
  type: TypeChamp;
  requis?: boolean;
  options?: string[];
  aide?: string;
};

export type Role = "admin" | "lecteur";

export type UtilisateurSession = {
  id: number;
  nom: string;
  email: string;
  role: Role;
};

/** Actions enregistrées au journal. */
export const ACTIONS = {
  CONNEXION: "connexion",
  DECONNEXION: "deconnexion",
  CONNEXION_REFUSEE: "connexion_refusee",
  CREATION: "creation",
  MODIFICATION: "modification",
  ARCHIVAGE: "archivage",
  REVELATION_SECRET: "revelation_secret",
} as const;

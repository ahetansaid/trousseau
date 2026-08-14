export type EtapeGuide = {
  /** Élément visé, repéré par son attribut data-guide. Absent : bulle centrée. */
  cible?: string;
  /** Page sur laquelle l'étape se joue. Le guide y navigue si besoin. */
  page?: string;
  titre: string;
  texte: string;
  /** Étape réservée à l'administrateur : sautée pour un lecteur. */
  adminSeul?: boolean;
};

/**
 * Le parcours suit l'ordre d'usage réel : on regarde, on cherche, on saisit.
 * Chaque étape dit à quoi sert l'écran, pas où cliquer — l'endroit est montré
 * par le projecteur.
 */
export const ETAPES: EtapeGuide[] = [
  {
    page: "/bord",
    titre: "Bienvenue dans Trousseau",
    texte:
      "Un répertoire de ce que vous détenez pour vos clients : documents administratifs, accès, et les dates qui comptent. Six étapes, une minute.",
  },
  {
    page: "/bord",
    cible: "navigation",
    titre: "Trois espaces, pas plus",
    texte:
      "Le tableau de bord pour voir ce qui presse, les clients pour tout le reste, l'administration pour les réglages. Vous n'aurez jamais à chercher où aller.",
  },
  {
    page: "/bord",
    cible: "compteurs",
    titre: "L'état du portefeuille",
    texte:
      "Combien de clients, combien de documents et d'accès suivis. Ces compteurs se rempliront à mesure que vous saisirez vos dossiers papier.",
  },
  {
    page: "/clients",
    cible: "recherche",
    titre: "Retrouver en trois lettres",
    texte:
      "La recherche fouille les noms, les villes, les téléphones et les numéros de documents. Ce que vous tapez reste dans l'adresse : une recherche se partage et survit à un rechargement.",
  },
  {
    page: "/clients",
    cible: "nouveau-client",
    titre: "Un dossier papier devient une fiche",
    texte:
      "Créez le client, puis rattachez-lui ses documents et ses accès. Rien ne se supprime jamais : une fiche s'archive et se rétablit.",
    adminSeul: true,
  },
  {
    page: "/clients",
    cible: "liste",
    titre: "Les mots de passe restent masqués",
    texte:
      "Dans une fiche, un champ marqué « secret » est chiffré en base. Il ne s'affiche que si vous le demandez, et chaque consultation part au journal. Le lecteur ne les voit jamais.",
  },
  {
    page: "/bord",
    cible: "theme",
    titre: "Clair, sombre, ou comme votre système",
    texte:
      "Votre choix est mémorisé. Vous pouvez relancer ce guide à tout moment depuis le bouton juste au-dessus.",
  },
];

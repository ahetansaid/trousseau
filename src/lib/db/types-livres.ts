import type { ChampDefinition } from "@/lib/types";

/**
 * Les types d'éléments livrés à la mise en service.
 *
 * Ce ne sont que des valeurs de départ : ils vivent en base une fois semés, et
 * l'administrateur peut les modifier ou en ajouter depuis l'application, sans
 * migration ni développement.
 */
export type TypeLivre = {
  code: string;
  libelle: string;
  categorie: "document" | "acces" | "autre";
  aEcheance: boolean;
  ordre: number;
  champs: ChampDefinition[];
};

export const TYPES_LIVRES: TypeLivre[] = [
  /* ── documents ── */
  {
    code: "RCCM",
    libelle: "Registre du Commerce",
    categorie: "document",
    aEcheance: true,
    ordre: 10,
    champs: [
      { cle: "numero", libelle: "Numéro RCCM", type: "texte", requis: true },
      { cle: "tribunal", libelle: "Tribunal", type: "texte" },
      {
        cle: "forme",
        libelle: "Forme juridique",
        type: "liste",
        options: ["SARL", "SA", "SAS", "Établissement", "Association"],
      },
    ],
  },
  {
    code: "IFU",
    libelle: "Identifiant Fiscal Unique",
    categorie: "document",
    aEcheance: false,
    ordre: 20,
    champs: [
      { cle: "numero", libelle: "Numéro IFU", type: "texte", requis: true },
      { cle: "regime", libelle: "Régime fiscal", type: "liste", options: ["Réel", "Forfait", "Exonéré"] },
    ],
  },
  {
    code: "CNI",
    libelle: "Carte d'identité",
    categorie: "document",
    aEcheance: true,
    ordre: 30,
    champs: [
      { cle: "numero", libelle: "Numéro de la pièce", type: "texte", requis: true },
      { cle: "npi", libelle: "NPI rattaché", type: "texte" },
    ],
  },
  {
    code: "PASSEPORT",
    libelle: "Passeport",
    categorie: "document",
    aEcheance: true,
    ordre: 40,
    champs: [
      { cle: "numero", libelle: "Numéro du passeport", type: "texte", requis: true },
      { cle: "delivre_a", libelle: "Délivré à", type: "texte" },
    ],
  },
  {
    code: "ACTE_NAISSANCE",
    libelle: "Acte de naissance",
    categorie: "document",
    aEcheance: false,
    ordre: 50,
    champs: [
      { cle: "numero", libelle: "Numéro de l'acte", type: "texte", requis: true },
      { cle: "commune", libelle: "Commune", type: "texte" },
    ],
  },
  {
    code: "CONTRAT",
    libelle: "Contrat de prestation",
    categorie: "document",
    aEcheance: true,
    ordre: 60,
    champs: [
      { cle: "objet", libelle: "Objet", type: "texte" },
      { cle: "montant", libelle: "Montant (FCFA)", type: "nombre" },
    ],
  },
  {
    code: "ATTESTATION_FISCALE",
    libelle: "Attestation fiscale",
    categorie: "document",
    aEcheance: true,
    ordre: 70,
    champs: [{ cle: "numero", libelle: "Référence", type: "texte", requis: true }],
  },

  /* ── accès ── */
  {
    code: "PERNUM",
    libelle: "Compte PERNUM",
    categorie: "acces",
    aEcheance: false,
    ordre: 100,
    champs: [
      { cle: "pernum", libelle: "PERNUM", type: "texte" },
      { cle: "masterpin", libelle: "MasterPin", type: "secret" },
      { cle: "verificon", libelle: "Verificon", type: "secret" },
      { cle: "mot_de_passe", libelle: "Mot de passe", type: "secret" },
    ],
  },
  {
    code: "BANQUE",
    libelle: "Compte bancaire",
    categorie: "acces",
    aEcheance: false,
    ordre: 110,
    champs: [
      { cle: "banque", libelle: "Banque", type: "texte", requis: true },
      { cle: "rib", libelle: "RIB", type: "texte" },
      { cle: "titulaire", libelle: "Titulaire", type: "texte" },
      { cle: "code", libelle: "Code d'accès", type: "secret" },
    ],
  },
  {
    code: "MOMO",
    libelle: "Mobile money",
    categorie: "acces",
    aEcheance: false,
    ordre: 120,
    champs: [
      {
        cle: "operateur",
        libelle: "Opérateur",
        type: "liste",
        options: ["MTN MoMo", "Moov Money", "Celtiis Cash"],
      },
      { cle: "numero", libelle: "Numéro", type: "texte", requis: true },
      { cle: "code", libelle: "Code secret", type: "secret" },
    ],
  },
  {
    code: "HEBERGEMENT",
    libelle: "Hébergement web",
    categorie: "acces",
    aEcheance: true,
    ordre: 130,
    champs: [
      { cle: "fournisseur", libelle: "Fournisseur", type: "texte", requis: true },
      { cle: "url_panneau", libelle: "URL du panneau", type: "url" },
      { cle: "identifiant", libelle: "Identifiant", type: "texte" },
      { cle: "mot_de_passe", libelle: "Mot de passe", type: "secret" },
    ],
  },
  {
    code: "DOMAINE",
    libelle: "Nom de domaine",
    categorie: "acces",
    aEcheance: true,
    ordre: 140,
    champs: [
      { cle: "domaine", libelle: "Domaine", type: "texte", requis: true },
      { cle: "bureau", libelle: "Bureau d'enregistrement", type: "texte" },
      { cle: "mot_de_passe", libelle: "Mot de passe", type: "secret" },
    ],
  },
  {
    code: "RESEAU",
    libelle: "Réseau social",
    categorie: "acces",
    aEcheance: false,
    ordre: 150,
    champs: [
      {
        cle: "plateforme",
        libelle: "Plateforme",
        type: "liste",
        options: ["Facebook", "Instagram", "LinkedIn", "TikTok", "X", "WhatsApp Business"],
      },
      { cle: "identifiant", libelle: "Identifiant", type: "texte" },
      { cle: "mot_de_passe", libelle: "Mot de passe", type: "secret" },
    ],
  },
  {
    code: "MESSAGERIE",
    libelle: "Messagerie",
    categorie: "acces",
    aEcheance: false,
    ordre: 160,
    champs: [
      { cle: "adresse", libelle: "Adresse", type: "texte", requis: true },
      { cle: "fournisseur", libelle: "Fournisseur", type: "texte" },
      { cle: "mot_de_passe", libelle: "Mot de passe", type: "secret" },
    ],
  },
  {
    code: "PAIEMENT",
    libelle: "Plateforme de paiement",
    categorie: "acces",
    aEcheance: false,
    ordre: 170,
    champs: [
      { cle: "plateforme", libelle: "Plateforme", type: "texte", requis: true },
      { cle: "identifiant", libelle: "Identifiant", type: "texte" },
      { cle: "mot_de_passe", libelle: "Mot de passe", type: "secret" },
    ],
  },

  /* ── autres ── */
  {
    code: "NOTE",
    libelle: "Note libre",
    categorie: "autre",
    aEcheance: false,
    ordre: 200,
    champs: [{ cle: "contenu", libelle: "Contenu", type: "texte_long" }],
  },
];

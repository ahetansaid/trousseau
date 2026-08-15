import {
  pgTable,
  pgEnum,
  serial,
  text,
  boolean,
  integer,
  timestamp,
  date,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

/* ─────────────── énumérations ─────────────── */

export const roleEnum = pgEnum("role", ["admin", "lecteur"]);
export const statutClientEnum = pgEnum("statut_client", ["actif", "inactif", "archive"]);
export const categorieEnum = pgEnum("categorie", ["document", "acces", "autre"]);
export const statutElementEnum = pgEnum("statut_element", ["actif", "expire", "cloture", "archive"]);

/* ─────────────── utilisateurs et sessions ─────────────── */

export const utilisateur = pgTable("utilisateur", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  email: text("email").notNull().unique(),
  motDePasseHash: text("mot_de_passe_hash").notNull(),
  role: roleEnum("role").notNull().default("lecteur"),
  actif: boolean("actif").notNull().default(true),
  creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
  derniereConnexion: timestamp("derniere_connexion", { withTimezone: true }),
});

/**
 * Sessions opaques : on ne stocke jamais le jeton lui-même, seulement son
 * empreinte SHA-256. Un vol de la base ne permet donc pas de rejouer une session.
 */
export const session = pgTable(
  "session",
  {
    empreinte: text("empreinte").primaryKey(),
    utilisateurId: integer("utilisateur_id")
      .notNull()
      .references(() => utilisateur.id, { onDelete: "cascade" }),
    expireLe: timestamp("expire_le", { withTimezone: true }).notNull(),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
    adresseIp: text("adresse_ip"),
  },
  (t) => [index("idx_session_utilisateur").on(t.utilisateurId)],
);

/* ─────────────── portefeuille ─────────────── */

export const client = pgTable(
  "client",
  {
    id: serial("id").primaryKey(),
    nom: text("nom").notNull(),
    type: text("type").notNull().default("societe"), // particulier | societe
    telephone: text("telephone"),
    email: text("email"),
    ville: text("ville"),
    adresse: text("adresse"),
    statut: statutClientEnum("statut").notNull().default("actif"),
    notes: text("notes"),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
    modifieLe: timestamp("modifie_le", { withTimezone: true }).notNull().defaultNow(),
    creePar: integer("cree_par").references(() => utilisateur.id),
  },
  (t) => [index("idx_client_nom").on(t.nom), index("idx_client_statut").on(t.statut)],
);

/**
 * Définition d'un type d'élément. C'est cette table qui rend le répertoire
 * extensible : ajouter un type ne demande aucune migration.
 *
 * `champs` contient un tableau de définitions, voir ChampDefinition dans types.ts.
 */
export const typeElement = pgTable("type_element", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  libelle: text("libelle").notNull(),
  categorie: categorieEnum("categorie").notNull().default("document"),
  aEcheance: boolean("a_echeance").notNull().default(false),
  champs: jsonb("champs").notNull().default([]),
  ordre: integer("ordre").notNull().default(0),
  actif: boolean("actif").notNull().default(true),
});

/**
 * Un élément détenu pour un client.
 *
 * Colonnes réelles pour ce que tous les éléments ont en commun — c'est ce qui
 * porte la recherche, le tri et les alertes. Champs libres dans `donnees` pour
 * ce qui est propre au type. Les champs déclarés `secret` y sont chiffrés,
 * jamais en clair.
 */
export const element = pgTable(
  "element",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    typeElementId: integer("type_element_id")
      .notNull()
      .references(() => typeElement.id),
    libelle: text("libelle").notNull(),
    dateEmission: date("date_emission"),
    dateExpiration: date("date_expiration"),
    statut: statutElementEnum("statut").notNull().default("actif"),
    donnees: jsonb("donnees").notNull().default({}),
    notes: text("notes"),
    creeLe: timestamp("cree_le", { withTimezone: true }).notNull().defaultNow(),
    modifieLe: timestamp("modifie_le", { withTimezone: true }).notNull().defaultNow(),
    creePar: integer("cree_par").references(() => utilisateur.id),
    modifiePar: integer("modifie_par").references(() => utilisateur.id),
  },
  (t) => [
    index("idx_element_client").on(t.clientId),
    index("idx_element_expiration").on(t.dateExpiration),
    index("idx_element_statut").on(t.statut),
  ],
);

/**
 * Pièces jointes : scans et photos des documents.
 *
 * Le contenu est stocké chiffré dans la base plutôt que confié à un service de
 * fichiers. Deux raisons : aucune adresse publique ne peut fuiter, et la pièce
 * suit la sauvegarde de la base. En contrepartie il faut rester sur des
 * volumes modestes — quelques mégaoctets par pièce, pas des vidéos.
 */
export const fichier = pgTable(
  "fichier",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => client.id, { onDelete: "cascade" }),
    elementId: integer("element_id").references(() => element.id, { onDelete: "set null" }),
    nom: text("nom").notNull(),
    typeMime: text("type_mime").notNull(),
    taille: integer("taille").notNull(),
    /** Enveloppe AES-256-GCM encodée en base64, même schéma que les champs secrets. */
    contenu: text("contenu").notNull(),
    televerseLe: timestamp("televerse_le", { withTimezone: true }).notNull().defaultNow(),
    televersePar: integer("televerse_par").references(() => utilisateur.id),
  },
  (t) => [index("idx_fichier_client").on(t.clientId), index("idx_fichier_element").on(t.elementId)],
);

/**
 * Journal en ajout seul. Ne contient jamais la valeur d'un champ secret :
 * on enregistre qu'un mot de passe a été consulté, jamais lequel.
 */
export const journal = pgTable(
  "journal",
  {
    id: serial("id").primaryKey(),
    utilisateurId: integer("utilisateur_id").references(() => utilisateur.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    cible: text("cible"),
    cibleId: integer("cible_id"),
    details: jsonb("details"),
    horodatage: timestamp("horodatage", { withTimezone: true }).notNull().defaultNow(),
    adresseIp: text("adresse_ip"),
  },
  (t) => [index("idx_journal_horodatage").on(t.horodatage)],
);

/* ─────────────── types déduits ─────────────── */

export type Utilisateur = typeof utilisateur.$inferSelect;
export type Client = typeof client.$inferSelect;
export type TypeElement = typeof typeElement.$inferSelect;
/** Volontairement pas nommé `Element` : ce nom est déjà celui du DOM. */
export type ElementDossier = typeof element.$inferSelect;
export type Journal = typeof journal.$inferSelect;

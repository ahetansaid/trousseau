# Trousseau

Répertoire des dossiers clients : identité, documents administratifs, accès, et alerte
sur les échéances.

Next.js sur Vercel, PostgreSQL sur Neon. Deux rôles : administrateur et lecteur.

- Conception : [docs/Trousseau_Conception_v2.html](docs/Trousseau_Conception_v2.html)
- Maquette des écrans : [docs/Trousseau_Maquette.html](docs/Trousseau_Maquette.html)

## Mise en route

```bash
npm install
cp .env.example .env.local     # puis renseigner les deux variables
npm run db:pousser             # crée les tables dans Neon
npm run semer                  # types d'éléments + compte administrateur
npm run dev
```

Le semis affiche **une seule fois** le mot de passe de l'administrateur. Notez-le.

### Les deux variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Chaîne de connexion Neon, version *pooled* |
| `CLE_SECRETS` | Clé de chiffrement des champs secrets, 32 octets en base64 |

Générer la clé :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

> **Conservez une copie hors ligne de `CLE_SECRETS`.**
> La perdre ou la régénérer rend tous les mots de passe enregistrés définitivement
> illisibles, base intacte ou non. C'est le seul point du projet dont la négligence
> est irréversible.

## Organisation

```
src/
  app/
    connexion/          connexion, formulaire et actions
    (app)/              tout ce qui exige une session
      bord/             tableau de bord
  lib/
    auth/               sessions en base, hachage, gardes de rôle
    crypto/secrets.ts   chiffrement AES-256-GCM des champs secrets
    db/                 schéma Drizzle, connexion, types livrés
    journal.ts          écriture au journal, en ajout seul
scripts/semer.ts        semis initial, idempotent
docs/                   document de conception et maquette
```

## Règles tenues par le code

**Les droits sont vérifiés côté serveur.** `exigerAdmin()` en tête de toute action qui
écrit. Masquer un bouton ne protège rien : l'interface s'adapte au rôle, mais c'est la
garde serveur qui refuse.

**Les sessions sont opaques.** Le jeton envoyé au navigateur est aléatoire ; la base ne
garde que son empreinte SHA-256. Aucun jeton signé, donc aucune signature à protéger.

**Un champ `secret` porte tout le comportement sensible.** Le déclarer dans un type
suffit : il est chiffré en base, masqué à l'écran, invisible pour le lecteur, absent du
journal, et sa révélation est enregistrée.

**Rien ne se supprime.** Clients et éléments passent en `archive`, jamais en `DELETE`.

**Le journal ne contient jamais de valeur secrète.** Il enregistre qu'un mot de passe a
été consulté, par qui et quand — jamais lequel.

## Crédits

La photographie de l'écran de connexion (`public/classeurs.jpg`) provient de
[Pexels](https://www.pexels.com/photo/34293528/), sous licence Pexels : usage libre,
attribution non obligatoire.

## Avancement

| Étape | Contenu | État |
|---|---|---|
| E1 | Socle : schéma, connexion, sessions, deux rôles | **terminée** |
| E2 | Clients : création, modification, archivage, recherche | **terminée** |
| E3 | Types et éléments, champs secrets chiffrés | à venir |
| E4 | Échéances : tableau de bord et alertes | à venir |
| E5 | Journal, administration, export de sauvegarde | à venir |

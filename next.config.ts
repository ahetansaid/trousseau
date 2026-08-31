import type { NextConfig } from "next";

/**
 * En-têtes appliqués à toutes les réponses.
 *
 * L'application détient des pièces d'identité et des codes d'accès : elle ne
 * doit jamais pouvoir être encadrée par un site tiers, ni envoyer l'adresse
 * consultée à un domaine extérieur, ni voir son type de contenu deviné par le
 * navigateur.
 */
const ENTETES = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  {
    /* HTTPS obligatoire pendant deux ans, sous-domaines compris */
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      /*
        Les pièces jointes transitent par une action serveur. La limite par
        défaut est de 1 Mo, insuffisante pour le scan d'un RCCM. On la porte
        au-delà du plafond appliqué aux fichiers eux-mêmes (5 Mo), pour laisser
        la place au reste du formulaire.
      */
      bodySizeLimit: "8mb",
    },
  },

  async headers() {
    return [{ source: "/:chemin*", headers: ENTETES }];
  },
};

export default nextConfig;

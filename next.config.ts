import type { NextConfig } from "next";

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
};

export default nextConfig;

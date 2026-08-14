import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "DATABASE_URL absente. Copiez .env.example vers .env.local et renseignez la chaîne de connexion Neon.",
  );
}

export const db = drizzle(neon(url), { schema });
export { schema };

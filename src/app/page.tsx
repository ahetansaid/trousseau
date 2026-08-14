import { redirect } from "next/navigation";
import { lireSession } from "@/lib/auth/session";

export default async function Racine() {
  redirect((await lireSession()) ? "/bord" : "/connexion");
}

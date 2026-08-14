import bcrypt from "bcryptjs";

const TOURS = 12;

export function hacher(clair: string): Promise<string> {
  return bcrypt.hash(clair, TOURS);
}

export function verifier(clair: string, empreinte: string): Promise<boolean> {
  return bcrypt.compare(clair, empreinte);
}

/** Règles minimales à la création d'un compte. Retourne null si la valeur convient. */
export function critiquer(clair: string): string | null {
  if (clair.length < 12) return "Le mot de passe doit contenir au moins 12 caractères.";
  if (!/[a-z]/.test(clair)) return "Le mot de passe doit contenir une minuscule.";
  if (!/[A-Z]/.test(clair)) return "Le mot de passe doit contenir une majuscule.";
  if (!/[0-9]/.test(clair)) return "Le mot de passe doit contenir un chiffre.";
  return null;
}

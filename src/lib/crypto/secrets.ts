import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Chiffrement des champs déclarés `secret`.
 *
 * AES-256-GCM, primitive standard de Node, aucune cryptographie écrite à la main.
 * La clé vit dans la variable d'environnement CLE_SECRETS et n'est jamais en base :
 * une fuite du dump ne livre donc pas les mots de passe.
 *
 * ATTENTION — Perdre ou régénérer CLE_SECRETS rend tous les champs secrets
 * définitivement illisibles, base intacte ou non. Une copie hors ligne de cette
 * clé doit exister dès la mise en service.
 */

const VERSION = "v1";

function cle(): Buffer {
  const brut = process.env.CLE_SECRETS;
  if (!brut) {
    throw new Error(
      "CLE_SECRETS absente. Générez-la avec : node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"",
    );
  }
  const k = Buffer.from(brut, "base64");
  if (k.length !== 32) {
    throw new Error(`CLE_SECRETS doit faire 32 octets une fois décodée (reçu : ${k.length}).`);
  }
  return k;
}

/** Forme stockée dans le jsonb pour un champ secret. */
export type ValeurChiffree = { __c: string };

export function estChiffre(v: unknown): v is ValeurChiffree {
  return typeof v === "object" && v !== null && typeof (v as ValeurChiffree).__c === "string";
}

export function chiffrer(clair: string): ValeurChiffree {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cle(), iv);
  const ct = Buffer.concat([c.update(clair, "utf8"), c.final()]);
  const tag = c.getAuthTag();
  return {
    __c: [VERSION, iv.toString("base64"), ct.toString("base64"), tag.toString("base64")].join(":"),
  };
}

/** Même enveloppe, pour un contenu binaire : scans et photos. */
export function chiffrerOctets(clair: Buffer): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cle(), iv);
  const ct = Buffer.concat([c.update(clair), c.final()]);
  return [VERSION, iv.toString("base64"), ct.toString("base64"), c.getAuthTag().toString("base64")].join(":");
}

export function dechiffrerOctets(enveloppe: string): Buffer {
  const [version, iv, ct, tag] = enveloppe.split(":");
  if (version !== VERSION) throw new Error(`Version d'enveloppe inconnue : ${version}`);
  const d = createDecipheriv("aes-256-gcm", cle(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64")), d.final()]);
}

export function dechiffrer(v: ValeurChiffree): string {
  const [version, iv, ct, tag] = v.__c.split(":");
  if (version !== VERSION) {
    throw new Error(`Version d'enveloppe inconnue : ${version}`);
  }
  const d = createDecipheriv("aes-256-gcm", cle(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64")), d.final()]).toString("utf8");
}

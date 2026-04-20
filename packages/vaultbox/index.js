import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";

function toKey(secret) {
  return createHash("sha256").update(secret).digest();
}

export function createVaultbox({ secret }) {
  const key = toKey(secret);
  return {
    encrypt(plainText) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const ciphertext = Buffer.concat([cipher.update(String(plainText), "utf8"), cipher.final()]);
      const tag = cipher.getAuthTag();
      return Buffer.concat([iv, tag, ciphertext]).toString("base64");
    },
    decrypt(payload) {
      const raw = Buffer.from(payload, "base64");
      const iv = raw.subarray(0, 12);
      const tag = raw.subarray(12, 28);
      const ciphertext = raw.subarray(28);
      const decipher = createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    },
  };
}

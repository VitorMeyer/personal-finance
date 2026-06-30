import argon2 from "argon2";

const ARGON2_OPTIONS: argon2.Options & { raw?: false } = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
};

const assertPasswordProvided = (password: string) => {
  if (password.length === 0) {
    throw new Error("Senha é obrigatória");
  }
};

export async function hashPassword(password: string): Promise<string> {
  assertPasswordProvided(password);
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (password.length === 0 || hash.length === 0) {
    return false;
  }

  try {
    return await argon2.verify(hash, password);
  } catch (error) {
    console.error("verifyPassword: argon2.verify threw unexpectedly", error instanceof Error ? error.message : error);
    return false;
  }
}

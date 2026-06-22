import assert from "node:assert/strict";
import test from "node:test";

test("hashPassword returns an argon2 hash that verifies with the original password", async () => {
  // Arrange
  const { hashPassword, verifyPassword } = await import("./password.ts");
  const password = "senha-segura-123";

  // Act
  const hash = await hashPassword(password);
  const isValid = await verifyPassword(password, hash);

  // Assert
  assert.match(hash, /^\$argon2id\$/);
  assert.equal(isValid, true);
});

test("verifyPassword returns false for the wrong password", async () => {
  // Arrange
  const { hashPassword, verifyPassword } = await import("./password.ts");
  const hash = await hashPassword("senha-correta-123");

  // Act
  const isValid = await verifyPassword("senha-errada-123", hash);

  // Assert
  assert.equal(isValid, false);
});

test("hashPassword rejects empty passwords", async () => {
  // Arrange
  const { hashPassword } = await import("./password.ts");

  // Act / Assert
  await assert.rejects(() => hashPassword(""), /Senha é obrigatória/);
});

test("verifyPassword returns false for invalid hash input", async () => {
  // Arrange
  const { verifyPassword } = await import("./password.ts");

  // Act
  const isValid = await verifyPassword("senha", "hash-invalido");

  // Assert
  assert.equal(isValid, false);
});

import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server.js";

import { proxy } from "../../proxy.ts";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from "./constants.ts";
import { requireAuth } from "./middleware.ts";
import { setupAuthTestEnv } from "./test-utils.ts";

const { cleanup } = setupAuthTestEnv("api-routes");
test.after(cleanup);

const jsonRequest = (url: string, body: unknown, cookie?: string) =>
  new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

const getCookieValue = (setCookieHeader: string, name: string) => {
  const match = setCookieHeader.match(new RegExp(`${name}=([^;]+)`));
  return match?.[1] ?? null;
};

type TestUserSession = {
  csrfToken: string;
  email: string;
  sessionCookie: string;
  userId: string;
};

type CrossUserHarness = {
  attacker: TestUserSession;
  owner: TestUserSession;
  assertSafeCrossUserResponse: (response: Response) => Promise<void>;
  getRequest: (url: string, session: TestUserSession) => NextRequest;
  jsonRequest: (url: string, method: "POST" | "PATCH" | "PUT" | "DELETE", body: unknown, session: TestUserSession) => NextRequest;
};

const buildCookieHeader = (session: TestUserSession) =>
  `${SESSION_COOKIE_NAME}=${session.sessionCookie}; ${CSRF_COOKIE_NAME}=${session.csrfToken}`;

const createTestUserSession = async (email: string): Promise<TestUserSession> => {
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(jsonRequest("http://localhost/api/auth/register", { email, password: "senha-segura-123" }));
  const body = await response.json();
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);
  const csrfToken = getCookieValue(setCookie, CSRF_COOKIE_NAME);

  assert.equal(response.status, 201);
  assert.ok(sessionCookie);
  assert.ok(csrfToken);

  return { csrfToken, email, sessionCookie, userId: body.data.user.id };
};

const createCrossUserHarness = async (name: string): Promise<CrossUserHarness> => {
  const owner = await createTestUserSession(`${name}-owner@example.com`);
  const attacker = await createTestUserSession(`${name}-attacker@example.com`);

  return {
    owner,
    attacker,
    getRequest: (url, session) => new NextRequest(url, { headers: { cookie: buildCookieHeader(session) } }),
    jsonRequest: (url, method, body, session) => new NextRequest(url, {
      method,
      headers: {
        "content-type": "application/json",
        cookie: buildCookieHeader(session),
        [CSRF_HEADER_NAME]: session.csrfToken,
      },
      body: JSON.stringify(body),
    }),
    assertSafeCrossUserResponse: async (response) => {
      assert.ok([403, 404].includes(response.status), `expected 403/404, received ${response.status}`);

      const body = await response.json();
      assert.equal(typeof body.error, "string");
      assert.doesNotMatch(body.error, /outro usuário|other user|owner|userId/i);
    },
  };
};

test("register creates a user and returns an httpOnly session cookie", async () => {
  // Arrange
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const request = jsonRequest("http://localhost/api/auth/register", {
    email: "register@example.com",
    password: "senha-segura-123",
    name: "Register User",
  });

  // Act
  const response = await POST(request);
  const body = await response.json();
  const setCookie = response.headers.get("set-cookie") ?? "";

  // Assert
  assert.equal(response.status, 201);
  assert.equal(body.success, true);
  assert.equal(body.data.user.email, "register@example.com");
  assert.equal("passwordHash" in body.data.user, false);
  assert.match(setCookie, /finance_session=/);
  assert.match(setCookie, /finance_csrf=/);
  assert.match(setCookie.toLowerCase(), /httponly/);
});

test("register returns conflict for duplicate email", async () => {
  // Arrange
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const payload = { email: "duplicate@example.com", password: "senha-segura-123" };
  await POST(jsonRequest("http://localhost/api/auth/register", payload));

  // Act
  const response = await POST(jsonRequest("http://localhost/api/auth/register", payload));
  const body = await response.json();

  // Assert
  assert.equal(response.status, 409);
  assert.equal(body.success, false);
});

test("login succeeds for valid credentials and fails for invalid credentials", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const login = await import("../../app/api/auth/login/route.ts");
  const email = "login@example.com";
  await register.POST(jsonRequest("http://localhost/api/auth/register", { email, password: "senha-segura-123" }));

  // Act
  const validResponse = await login.POST(jsonRequest("http://localhost/api/auth/login", { email, password: "senha-segura-123" }));
  const invalidResponse = await login.POST(jsonRequest("http://localhost/api/auth/login", { email, password: "senha-errada" }));

  // Assert
  assert.equal(validResponse.status, 200);
  assert.match(validResponse.headers.get("set-cookie") ?? "", /finance_session=/);
  assert.equal(invalidResponse.status, 401);
});

test("me returns current user with a valid session and 401 without a session", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const me = await import("../../app/api/auth/me/route.ts");
  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", { email: "me@example.com", password: "senha-segura-123" }),
  );
  const cookie = response.headers.get("set-cookie") ?? "";

  // Act
  const authenticatedResponse = await me.GET(new NextRequest("http://localhost/api/auth/me", { headers: { cookie } }));
  const unauthenticatedResponse = await me.GET(new NextRequest("http://localhost/api/auth/me"));

  // Assert
  assert.equal(authenticatedResponse.status, 200);
  assert.equal((await authenticatedResponse.json()).data.user.email, "me@example.com");
  assert.equal(unauthenticatedResponse.status, 401);
});

test("logout clears the session cookie", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const logout = await import("../../app/api/auth/logout/route.ts");
  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", { email: "logout@example.com", password: "senha-segura-123" }),
  );
  const cookie = response.headers.get("set-cookie") ?? "";

  // Act
  const logoutResponse = await logout.POST(new NextRequest("http://localhost/api/auth/logout", { method: "POST", headers: { cookie } }));

  // Assert
  assert.equal(logoutResponse.status, 200);
  assert.match(logoutResponse.headers.get("set-cookie") ?? "", /Max-Age=0/);
  assert.match(logoutResponse.headers.get("set-cookie") ?? "", /finance_csrf=/);
});

test("logout invalidates the session for subsequent authenticated requests", async () => {
  // Arrange
  const register = await import("../../app/api/auth/register/route.ts");
  const logout = await import("../../app/api/auth/logout/route.ts");
  const me = await import("../../app/api/auth/me/route.ts");
  const response = await register.POST(
    jsonRequest("http://localhost/api/auth/register", { email: "logout-session@example.com", password: "senha-segura-123" }),
  );
  const cookie = response.headers.get("set-cookie") ?? "";

  // Act
  await logout.POST(new NextRequest("http://localhost/api/auth/logout", { method: "POST", headers: { cookie } }));
  const meResponse = await me.GET(new NextRequest("http://localhost/api/auth/me", { headers: { cookie } }));

  // Assert
  assert.equal(meResponse.status, 401);
});

test("middleware protects logout with CSRF validation", async () => {
  // Arrange
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(
    jsonRequest("http://localhost/api/auth/register", { email: "logout-csrf@example.com", password: "senha-segura-123" }),
  );
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);
  const csrfCookie = getCookieValue(setCookie, CSRF_COOKIE_NAME);

  assert.ok(sessionCookie);
  assert.ok(csrfCookie);

  // Act
  const blockedResponse = await proxy(
    new NextRequest("http://localhost/api/auth/logout", {
      method: "POST",
      headers: { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    }),
  );

  const allowedResponse = await proxy(
    new NextRequest("http://localhost/api/auth/logout", {
      method: "POST",
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}; ${CSRF_COOKIE_NAME}=${csrfCookie}`,
        [CSRF_HEADER_NAME]: csrfCookie,
      },
    }),
  );

  // Assert
  assert.equal(blockedResponse.status, 403);
  assert.deepEqual(await blockedResponse.json(), { success: false, error: "Token CSRF inválido" });
  assert.equal(allowedResponse.status, 200);
});

test("middleware blocks mutation APIs without CSRF token and allows valid requests", async () => {
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(
    jsonRequest("http://localhost/api/auth/register", { email: "csrf@example.com", password: "senha-segura-123" }),
  );
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);
  const csrfCookie = getCookieValue(setCookie, CSRF_COOKIE_NAME);

  assert.ok(sessionCookie);
  assert.ok(csrfCookie);

  const blockedResponse = await proxy(
    new NextRequest("http://localhost/api/accounts", {
      method: "POST",
      headers: { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    }),
  );

  assert.equal(blockedResponse.status, 403);
  assert.deepEqual(await blockedResponse.json(), { success: false, error: "Token CSRF inválido" });

  const allowedResponse = await proxy(
    new NextRequest("http://localhost/api/accounts", {
      method: "POST",
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}; ${CSRF_COOKIE_NAME}=${csrfCookie}`,
        [CSRF_HEADER_NAME]: csrfCookie,
      },
    }),
  );

  assert.equal(allowedResponse.status, 200);
});

test("middleware keeps GET APIs free of CSRF validation", async () => {
  const { POST } = await import("../../app/api/auth/register/route.ts");
  const response = await POST(
    jsonRequest("http://localhost/api/auth/register", { email: "csrf-get@example.com", password: "senha-segura-123" }),
  );
  const setCookie = response.headers.get("set-cookie") ?? "";
  const sessionCookie = getCookieValue(setCookie, SESSION_COOKIE_NAME);

  assert.ok(sessionCookie);

  const nextResponse = await proxy(
    new NextRequest("http://localhost/api/auth/me", {
      method: "GET",
      headers: { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
    }),
  );

  assert.equal(nextResponse.status, 200);
});

test("cross-user harness creates isolated users and validates safe resource denial", async () => {
  const { createAccount, getAccountById } = await import("../db/data-access.ts");
  const harness = await createCrossUserHarness("cross-user-harness");
  const ownerAccount = await createAccount(harness.owner.userId, {
    name: "Conta Owner",
    type: "checking",
    context: "personal",
  });

  const getAccountHandler = async (request: NextRequest, id: string) => {
    const user = await requireAuth(request);
    const account = await getAccountById(user.id, id);

    if (!account) {
      return NextResponse.json({ error: "Conta não encontrada" }, { status: 404 });
    }

    return NextResponse.json(account);
  };

  assert.notEqual(harness.owner.userId, harness.attacker.userId);

  const crossUserResponse = await getAccountHandler(
    harness.getRequest(`http://localhost/api/accounts/${ownerAccount.id}`, harness.attacker),
    ownerAccount.id,
  );

  await harness.assertSafeCrossUserResponse(crossUserResponse);
});

test("core account, category and tag accessors deny cross-user read, update and delete", async () => {
  const {
    createAccount,
    createCategory,
    createTag,
    deleteAccount,
    deleteCategory,
    deleteTag,
    getAccountById,
    getCategoryById,
    getTagById,
    updateAccount,
    updateCategory,
    updateTag,
  } = await import("../db/data-access.ts");
  const harness = await createCrossUserHarness("core-ownership");

  const ownerAccount = await createAccount(harness.owner.userId, {
    name: "Conta Owner",
    type: "checking",
    context: "personal",
  });
  const ownerCategory = await createCategory(harness.owner.userId, {
    name: "Categoria Owner",
    kind: "expense",
  });
  const ownerTag = await createTag(harness.owner.userId, { name: "Tag Owner" });

  assert.equal(await getAccountById(harness.attacker.userId, ownerAccount.id), null);
  assert.equal(await updateAccount(harness.attacker.userId, ownerAccount.id, { name: "Conta Invadida" }), null);
  assert.equal(await deleteAccount(harness.attacker.userId, ownerAccount.id), false);
  assert.equal((await getAccountById(harness.owner.userId, ownerAccount.id))?.name, "Conta Owner");

  assert.equal(await getCategoryById(harness.attacker.userId, ownerCategory.id), null);
  assert.equal(await updateCategory(harness.attacker.userId, ownerCategory.id, { name: "Categoria Invadida" }), null);
  assert.equal(await deleteCategory(harness.attacker.userId, ownerCategory.id), false);
  assert.equal((await getCategoryById(harness.owner.userId, ownerCategory.id))?.name, "Categoria Owner");

  assert.equal(await getTagById(harness.attacker.userId, ownerTag.id), null);
  assert.equal(await updateTag(harness.attacker.userId, ownerTag.id, { name: "Tag Invadida" }), null);
  assert.equal(await deleteTag(harness.attacker.userId, ownerTag.id), false);
  assert.equal((await getTagById(harness.owner.userId, ownerTag.id))?.name, "Tag Owner");
});

test("category parent ownership rejects cross-user parent links", async () => {
  const { CategoryValidationError, createCategory, updateCategory } = await import("../db/data-access.ts");
  const harness = await createCrossUserHarness("category-parent-ownership");
  const ownerParent = await createCategory(harness.owner.userId, {
    name: "Categoria Pai Owner",
    kind: "expense",
  });
  const attackerCategory = await createCategory(harness.attacker.userId, {
    name: "Categoria Attacker",
    kind: "expense",
  });

  await assert.rejects(
    createCategory(harness.attacker.userId, {
      name: "Categoria Filha Inválida",
      kind: "expense",
      parentId: ownerParent.id,
    }),
    CategoryValidationError,
  );

  await assert.rejects(
    updateCategory(harness.attacker.userId, attackerCategory.id, { parentId: ownerParent.id }),
    CategoryValidationError,
  );
});

test("financial accessors deny cross-user transaction links and mutations", async () => {
  const {
    createAccount,
    createCategory,
    createCreditCardBill,
    createTag,
    createTransaction,
    deleteTransaction,
    FinancialOwnershipError,
    getTransactionById,
    updateTransaction,
  } = await import("../db/data-access.ts");
  const harness = await createCrossUserHarness("financial-transaction-ownership");
  const ownerPaymentAccount = await createAccount(harness.owner.userId, { name: "Conta Pagamento Owner", type: "checking", context: "personal" });
  const ownerAccount = await createAccount(harness.owner.userId, {
    name: "Cartão Owner",
    type: "credit_card",
    context: "personal",
    paymentAccountId: ownerPaymentAccount.id,
  });
  const ownerCategory = await createCategory(harness.owner.userId, { name: "Categoria Owner", kind: "expense" });
  const ownerTag = await createTag(harness.owner.userId, { name: "Tag Owner" });
  const ownerBill = await createCreditCardBill(harness.owner.userId, {
    accountId: ownerAccount.id,
    referenceYear: 2026,
    referenceMonth: 7,
    openingDate: "2026-07-01",
    closingDate: "2026-07-20",
    dueDate: "2026-07-28",
    expectedPaymentDate: "2026-07-28",
    status: "open",
    totalAmount: 0,
  });
  const attackerAccount = await createAccount(harness.attacker.userId, { name: "Conta Attacker", type: "checking", context: "personal" });
  const attackerCategory = await createCategory(harness.attacker.userId, { name: "Categoria Attacker", kind: "expense" });
  const attackerTransaction = await createTransaction(harness.attacker.userId, {
    title: "Transação Attacker",
    category: attackerCategory.name,
    categoryId: attackerCategory.id,
    amount: 100,
    type: "expense",
    date: "2026-07-10",
    accountId: attackerAccount.id,
  });
  const ownerTransaction = await createTransaction(harness.owner.userId, {
    title: "Transação Owner",
    category: ownerCategory.name,
    categoryId: ownerCategory.id,
    amount: 100,
    type: "expense",
    date: "2026-07-10",
    accountId: ownerAccount.id,
  });

  await assert.rejects(
    createTransaction(harness.attacker.userId, {
      title: "Categoria Inválida",
      category: "Categoria Owner",
      categoryId: ownerCategory.id,
      amount: 100,
      type: "expense",
      date: "2026-07-10",
      accountId: attackerAccount.id,
    }),
    FinancialOwnershipError,
  );
  await assert.rejects(updateTransaction(harness.attacker.userId, attackerTransaction.id, { tagIds: [ownerTag.id] }), FinancialOwnershipError);
  await assert.rejects(updateTransaction(harness.attacker.userId, attackerTransaction.id, { creditCardBillId: ownerBill.id }), FinancialOwnershipError);
  assert.equal(await getTransactionById(harness.attacker.userId, ownerTransaction.id), null);
  assert.equal(await updateTransaction(harness.attacker.userId, ownerTransaction.id, { title: "Invadida" }), null);
  assert.equal(await deleteTransaction(harness.attacker.userId, ownerTransaction.id), false);
});

test("financial accessors deny cross-user budgets, savings goals and obligations", async () => {
  const {
    createAccount,
    createCategory,
    createCreditCardBill,
    createObligation,
    createSavingsGoal,
    createTransaction,
    deleteSavingsGoal,
    FinancialOwnershipError,
    getSavingsGoalById,
    ObligationOwnershipError,
    updateObligation,
    updateSavingsGoal,
    upsertCategoryBudget,
  } = await import("../db/data-access.ts");
  const harness = await createCrossUserHarness("financial-resource-ownership");
  const ownerAccount = await createAccount(harness.owner.userId, { name: "Conta Owner", type: "checking", context: "personal" });
  const ownerCategory = await createCategory(harness.owner.userId, { name: "Categoria Owner", kind: "expense" });
  const ownerTransaction = await createTransaction(harness.owner.userId, {
    title: "Transação Owner",
    category: ownerCategory.name,
    categoryId: ownerCategory.id,
    amount: 100,
    type: "expense",
    date: "2026-07-10",
    accountId: ownerAccount.id,
  });
  const ownerBill = await createCreditCardBill(harness.owner.userId, {
    accountId: ownerAccount.id,
    referenceYear: 2026,
    referenceMonth: 8,
    openingDate: "2026-08-01",
    closingDate: "2026-08-20",
    dueDate: "2026-08-28",
    expectedPaymentDate: "2026-08-28",
    status: "open",
    totalAmount: 0,
  });
  const attackerGoal = await createSavingsGoal(harness.attacker.userId, {
    context: "personal",
    name: "Meta Attacker",
    targetAmount: 10_000,
    currentSavedAmount: 0,
    status: "active",
  });
  const attackerObligation = await createObligation(harness.attacker.userId, {
    type: "payable",
    status: "pending",
    amount: 100,
    dueDate: "2026-07-20",
  });
  const ownerGoal = await createSavingsGoal(harness.owner.userId, {
    context: "personal",
    name: "Meta Owner",
    targetAmount: 10_000,
    currentSavedAmount: 0,
    status: "active",
  });

  await assert.rejects(
    upsertCategoryBudget(harness.attacker.userId, { context: "personal", year: 2026, month: 7, categoryId: ownerCategory.id, plannedAmount: 100 }),
    FinancialOwnershipError,
  );
  await assert.rejects(
    createSavingsGoal(harness.attacker.userId, { context: "personal", name: "Meta Inválida", targetAmount: 10_000, linkedAccountId: ownerAccount.id }),
    FinancialOwnershipError,
  );
  await assert.rejects(updateSavingsGoal(harness.attacker.userId, attackerGoal.id, { linkedAccountId: ownerAccount.id }), FinancialOwnershipError);
  assert.equal(await getSavingsGoalById(harness.attacker.userId, ownerGoal.id), null);
  assert.equal(await updateSavingsGoal(harness.attacker.userId, ownerGoal.id, { name: "Invadida" }), null);
  assert.equal(await deleteSavingsGoal(harness.attacker.userId, ownerGoal.id), false);
  await assert.rejects(
    createObligation(harness.attacker.userId, { type: "payable", status: "pending", amount: 100, dueDate: "2026-07-20", transactionId: ownerTransaction.id }),
    ObligationOwnershipError,
  );
  await assert.rejects(updateObligation(harness.attacker.userId, attackerObligation.id, { creditCardBillId: ownerBill.id }), ObligationOwnershipError);
});

test("credit card bills reject cross-user account and payment transaction links", async () => {
  const {
    createAccount,
    createCategory,
    createCreditCardBill,
    createTransaction,
    CreditCardBillOwnershipError,
    updateCreditCardBill,
  } = await import("../db/data-access.ts");
  const harness = await createCrossUserHarness("credit-card-bill-ownership");
  const ownerAccount = await createAccount(harness.owner.userId, { name: "Conta Owner", type: "checking", context: "personal" });
  const ownerCategory = await createCategory(harness.owner.userId, { name: "Categoria Owner", kind: "expense" });
  const ownerPaymentTransaction = await createTransaction(harness.owner.userId, {
    title: "Pagamento Owner",
    category: ownerCategory.name,
    categoryId: ownerCategory.id,
    amount: 100,
    type: "expense",
    date: "2026-07-10",
    accountId: ownerAccount.id,
  });
  const attackerAccount = await createAccount(harness.attacker.userId, { name: "Conta Attacker", type: "checking", context: "personal" });
  const attackerBill = await createCreditCardBill(harness.attacker.userId, {
    accountId: attackerAccount.id,
    referenceYear: 2026,
    referenceMonth: 9,
    openingDate: "2026-09-01",
    closingDate: "2026-09-20",
    dueDate: "2026-09-28",
    expectedPaymentDate: "2026-09-28",
    status: "open",
    totalAmount: 0,
  });

  await assert.rejects(
    createCreditCardBill(harness.attacker.userId, {
      accountId: ownerAccount.id,
      referenceYear: 2026,
      referenceMonth: 10,
      openingDate: "2026-10-01",
      closingDate: "2026-10-20",
      dueDate: "2026-10-28",
      expectedPaymentDate: "2026-10-28",
      status: "open",
      totalAmount: 0,
    }),
    CreditCardBillOwnershipError,
  );
  await assert.rejects(updateCreditCardBill(harness.attacker.userId, attackerBill.id, { paymentTransactionId: ownerPaymentTransaction.id }), CreditCardBillOwnershipError);
});

test("import confirmation rejects cross-user row links before persistence", async () => {
  const { createAccount, createCategory, createCreditCardBill, createTag } = await import("../db/data-access.ts");
  const { confirmImport, ImportOwnershipError } = await import("../import/confirm-service.ts");
  const harness = await createCrossUserHarness("import-confirm-ownership");
  const ownerAccount = await createAccount(harness.owner.userId, { name: "Conta Owner", type: "checking", context: "personal" });
  const ownerCategory = await createCategory(harness.owner.userId, { name: "Categoria Owner", kind: "expense" });
  const ownerTag = await createTag(harness.owner.userId, { name: "Tag Owner" });
  const ownerBill = await createCreditCardBill(harness.owner.userId, {
    accountId: ownerAccount.id,
    referenceYear: 2026,
    referenceMonth: 11,
    openingDate: "2026-11-01",
    closingDate: "2026-11-20",
    dueDate: "2026-11-28",
    expectedPaymentDate: "2026-11-28",
    status: "open",
    totalAmount: 0,
  });

  await assert.rejects(
    confirmImport({
      userId: harness.attacker.userId,
      documentType: "statement",
      source: "generic-csv",
      fileName: "extrato.csv",
      rows: [{
        date: "2026-07-10",
        description: "Linha inválida",
        amount: 100,
        type: "expense",
        source: "generic-csv",
        context: "personal",
        accountId: ownerAccount.id,
        categoryId: ownerCategory.id,
        tagIds: [ownerTag.id],
        creditCardBillId: ownerBill.id,
      }],
    }),
    ImportOwnershipError,
  );
});

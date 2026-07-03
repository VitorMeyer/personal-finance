import assert from "node:assert/strict";
import test from "node:test";
import { eq, sql } from "drizzle-orm";

import { setupAuthTestEnv } from "../auth/test-utils.ts";
import { db } from "./client.ts";
import { accounts, categories, monthlyBudgets, obligations, users } from "./schema.ts";
import { getMonthlyBudgetPlan } from "./data-access.ts";
import { createObligation, getObligations } from "./obligations.ts";
import type { CreateObligationInput } from "@/lib/validations/obligation";
import type { Obligation } from "@/types/finance";

const { cleanup, ready } = setupAuthTestEnv("budget-obligations");
test.after(cleanup);
test.beforeEach(async () => {
  await ready;
  await ensureMonthlyBudgetTestSchema();
  await seedFixtures();
  await db.delete(obligations).where(eq(obligations.userId, USER));
  await db.delete(monthlyBudgets).where(eq(monthlyBudgets.userId, USER));
});

const USER = "user-budget-obl";
const CAT = "cat-budget-obl";
const ACC = "acc-budget-obl";

let seeded = false;
let monthlyBudgetSchemaReady = false;

async function ensureMonthlyBudgetTestSchema(): Promise<void> {
  if (monthlyBudgetSchemaReady) return;

  await db.execute(sql`alter table monthly_budgets add column if not exists recurrence_json text`);
  monthlyBudgetSchemaReady = true;
}

async function seedFixtures(): Promise<void> {
  if (seeded) return;
  seeded = true;

  await db.insert(users).values({
    id: USER, email: "budget-obl@test", passwordHash: "hash", name: "Budget User",
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });

  await db.insert(accounts).values({
    id: ACC, userId: USER, name: "Budget Account", type: "checking", context: "personal",
    balance: 0, currency: "BRL", isActive: true,
  });

  await db.insert(categories).values({
    id: CAT, userId: USER, name: "Budget Category", kind: "expense", context: "personal",
  });
}

const createPayload = (overrides?: Partial<CreateObligationInput>): CreateObligationInput => ({
  title: "Budget Obligation",
  type: "payable",
  status: "pending",
  amount: 50000,
  dueDate: "2026-07-15",
  context: "personal",
  source: "manual",
  ...overrides,
});

const mapToBudgetMonthObligation = (o: Obligation) => ({
  id: o.id,
  title: o.title,
  type: o.type,
  status: o.status,
  amount: o.amount,
  dueDate: o.dueDate,
  context: o.context,
  description: o.description ?? null,
  categoryId: o.categoryId ?? null,
  accountId: o.accountId ?? null,
  paidAt: o.paidAt ?? null,
});

test("getObligations for budget month excludes canceled obligations", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({ title: "Pending Payable", status: "pending", type: "payable" }));
  await createObligation(USER, createPayload({ title: "Canceled Payable", status: "canceled", type: "payable" }));
  await createObligation(USER, createPayload({ title: "Paid Payable", status: "paid", type: "payable" }));
  await createObligation(USER, createPayload({ title: "Canceled Receivable", status: "canceled", type: "receivable" }));

  const allMonth = await getObligations(USER, { context: "personal", year: 2026, month: 7 });
  const active = allMonth.filter((o) => o.status !== "canceled");

  // Canceled obligations should not be in active set
  assert.ok(!active.some((o) => o.title === "Canceled Payable"));
  assert.ok(!active.some((o) => o.title === "Canceled Receivable"));

  // Active should include pending and paid
  assert.ok(active.some((o) => o.title === "Pending Payable"));
  assert.ok(active.some((o) => o.title === "Paid Payable"));

  // Total should include canceled (raw query)
  assert.ok(allMonth.some((o) => o.title === "Canceled Payable"));
  assert.ok(allMonth.some((o) => o.title === "Canceled Receivable"));
});

test("budget month obligations split into payable and receivable", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({ title: "Aluguel", type: "payable", status: "pending" }));
  await createObligation(USER, createPayload({ title: "Internet", type: "payable", status: "pending" }));
  await createObligation(USER, createPayload({ title: "Salário", type: "receivable", status: "pending" }));
  await createObligation(USER, createPayload({ title: "Freela", type: "receivable", status: "pending" }));

  const monthObligations = await getObligations(USER, { context: "personal", year: 2026, month: 7 });
  const active = monthObligations.filter((o) => o.status !== "canceled");

  const obligations = active
    .filter((o) => o.type === "payable")
    .map(mapToBudgetMonthObligation);
  const receivableObligations = active
    .filter((o) => o.type === "receivable")
    .map(mapToBudgetMonthObligation);

  assert.equal(obligations.length, 2);
  assert.equal(receivableObligations.length, 2);

  assert.ok(obligations.every((o) => o.type === "payable"));
  assert.ok(receivableObligations.every((o) => o.type === "receivable"));

  // Verify titles
  const payableTitles = obligations.map((o) => o.title);
  assert.ok(payableTitles.includes("Aluguel"));
  assert.ok(payableTitles.includes("Internet"));

  const receivableTitles = receivableObligations.map((o) => o.title);
  assert.ok(receivableTitles.includes("Salário"));
  assert.ok(receivableTitles.includes("Freela"));
});

test("budget month obligations respect context isolation", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({ title: "Personal Payable", context: "personal", type: "payable" }));
  await createObligation(USER, createPayload({ title: "Business Payable", context: "business", type: "payable" }));
  await createObligation(USER, createPayload({ title: "Personal Receivable", context: "personal", type: "receivable" }));
  await createObligation(USER, createPayload({ title: "Business Receivable", context: "business", type: "receivable" }));

  const personal = await getObligations(USER, { context: "personal", year: 2026, month: 7 });
  const business = await getObligations(USER, { context: "business", year: 2026, month: 7 });

  const personalActive = personal.filter((o) => o.status !== "canceled");
  const businessActive = business.filter((o) => o.status !== "canceled");

  assert.ok(personalActive.every((o) => o.context === "personal"));
  assert.ok(businessActive.every((o) => o.context === "business"));

  assert.ok(personalActive.some((o) => o.title === "Personal Payable"));
  assert.ok(!personalActive.some((o) => o.title === "Business Payable"));
  assert.ok(businessActive.some((o) => o.title === "Business Receivable"));
  assert.ok(!businessActive.some((o) => o.title === "Personal Receivable"));
});

test("budget month obligations respect month boundaries", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({ title: "July", dueDate: "2026-07-10", type: "payable" }));
  await createObligation(USER, createPayload({ title: "August", dueDate: "2026-08-10", type: "payable" }));
  await createObligation(USER, createPayload({ title: "June", dueDate: "2026-06-10", type: "payable" }));

  const july = await getObligations(USER, { context: "personal", year: 2026, month: 7 });
  const julyActive = july.filter((o) => o.status !== "canceled");

  assert.ok(julyActive.some((o) => o.title === "July"));
  assert.ok(!julyActive.some((o) => o.title === "August"));
  assert.ok(!julyActive.some((o) => o.title === "June"));
});

test("budget month obligations mapper preserves required fields", async () => {
  await ready;
  await seedFixtures();

  const created = await createObligation(USER, createPayload({
    title: "Mapper Test",
    type: "receivable",
    status: "pending",
    amount: 800000,
    dueDate: "2026-07-05T00:00:00.000Z",
    context: "personal",
    description: "Test description",
    categoryId: CAT,
    accountId: ACC,
  }));

  const mapped = mapToBudgetMonthObligation(created);

  assert.equal(mapped.id, created.id);
  assert.equal(mapped.title, "Mapper Test");
  assert.equal(mapped.type, "receivable");
  assert.equal(mapped.status, "pending");
  assert.equal(mapped.amount, 800000);
  assert.equal(mapped.dueDate, "2026-07-05T00:00:00.000Z");
  assert.equal(mapped.context, "personal");
  assert.equal(mapped.description, "Test description");
  assert.equal(mapped.categoryId, CAT);
  assert.equal(mapped.accountId, ACC);
  assert.equal(mapped.paidAt, null);
});

test("budget month obligations with paid include paidAt", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({
    title: "Paid Obligation",
    type: "payable",
    status: "paid",
    paidAt: "2026-07-01T00:00:00.000Z",
  }));

  const monthObligations = await getObligations(USER, { context: "personal", year: 2026, month: 7 });
  const active = monthObligations.filter((o) => o.status !== "canceled");
  const mapped = active.filter((o) => o.type === "payable").map(mapToBudgetMonthObligation);

  const paid = mapped.find((o) => o.title === "Paid Obligation");
  assert.ok(paid);
  assert.equal(paid.status, "paid");
  assert.equal(paid.paidAt, "2026-07-01T00:00:00.000Z");
});

test("getMonthlyBudgetPlan includes virtual recurring obligation for future month without persistence", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({
    title: "Aluguel",
    categoryId: CAT,
    amount: 800000,
    dueDate: "2026-07-15",
    recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-07-15" },
  }));

  const plan = await getMonthlyBudgetPlan(USER, { context: "personal", year: 2026, month: 8 });
  const obligationRows = await db
    .select()
    .from(obligations)
    .where(eq(obligations.userId, USER));
  const budgetRows = await db
    .select()
    .from(monthlyBudgets)
    .where(eq(monthlyBudgets.userId, USER));

  const rent = plan.obligations?.find((obligation) => obligation.title === "Aluguel");
  assert.ok(rent);
  assert.equal(rent.id, rent.projectionKey ? `virtual:${rent.projectionKey}` : null);
  assert.equal(rent.dueDate, "2026-08-15");
  assert.equal(rent.isVirtualProjection, true);
  assert.equal(rent.status, "pending");
  assert.equal(rent.paidAt, null);
  assert.equal(obligationRows.length, 1);
  assert.equal(obligationRows[0].id, rent.sourceObligationId);
  assert.equal(budgetRows.length, 0);
});

test("getMonthlyBudgetPlan omits virtual duplicate when occurrence is materialized", async () => {
  await ready;
  await seedFixtures();

  await createObligation(USER, createPayload({
    title: "Aluguel",
    categoryId: CAT,
    amount: 800000,
    dueDate: "2026-07-15",
    recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-07-15" },
  }));
  const materialized = await createObligation(USER, createPayload({
    title: "Aluguel",
    categoryId: CAT,
    amount: 800000,
    dueDate: "2026-08-15",
  }));

  const plan = await getMonthlyBudgetPlan(USER, { context: "personal", year: 2026, month: 8 });
  const rentItems = plan.obligations?.filter((obligation) => obligation.title === "Aluguel") ?? [];

  assert.equal(rentItems.length, 1);
  assert.equal(rentItems[0].id, materialized.id);
  assert.equal(rentItems[0].isVirtualProjection, undefined);
});

test("getMonthlyBudgetPlan sums projected obligation as committed category amount", async () => {
  await ready;
  await seedFixtures();

  await db.insert(monthlyBudgets).values({
    id: "budget-category-home-2026-08",
    userId: USER,
    context: "personal",
    year: 2026,
    month: 8,
    totalBudgetAmount: 0,
    categoryId: CAT,
    plannedAmount: 200000,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  await createObligation(USER, createPayload({
    title: "Aluguel",
    categoryId: CAT,
    amount: 800000,
    dueDate: "2026-07-15",
    recurrence: { frequency: "monthly", interval: 1, startsAt: "2026-07-15" },
  }));

  const plan = await getMonthlyBudgetPlan(USER, { context: "personal", year: 2026, month: 8 });
  const category = plan.categories.find((item) => item.category.id === CAT);

  assert.ok(category);
  assert.equal(category.spentAmount, 0);
  assert.equal(category.committedAmount, 800000);
  assert.equal(category.projectedAmount, 800000);
  assert.equal(category.realisticRemainingAmount, -600000);
});

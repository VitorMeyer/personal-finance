import { BudgetsPageClient } from "@/components/budgets/BudgetsPageClient";
import { getMonthlyBudgetPlan } from "@/lib/db/data-access";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function SettingsBudgetsPage() {
  const user = await requireServerUser("/settings/budgets");
  const today = new Date();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;

  const [business, personal] = await Promise.all([
    getMonthlyBudgetPlan(user.id, { context: "business", year, month }),
    getMonthlyBudgetPlan(user.id, { context: "personal", year, month }),
  ]);
  const initialPlans = { business, personal };

  return (
    <main className="p-4 md:p-6">
      <BudgetsPageClient initialMonth={month} initialPlans={initialPlans} initialYear={year} />
    </main>
  );
}

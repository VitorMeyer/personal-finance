import { DashboardView } from "@/components/dashboard/DashboardView";
import { getAllAccounts, getAllCategories, getAllTransactions, getCreditCardBills, getMonthlyBudgetPlan } from "@/lib/db/data-access";
import { requireServerUser } from "@/lib/auth/server-user";
import { getCurrentUtcMonth } from "@/lib/shared/date-utils";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireServerUser("/");
  const [accounts, categories, transactions, creditCardBills] = await Promise.all([
    getAllAccounts(user.id),
    getAllCategories(user.id),
    getAllTransactions(user.id),
    getCreditCardBills(user.id),
  ]);
  const currentMonth = getCurrentUtcMonth();
  const initialBudgetPlan = await getMonthlyBudgetPlan(user.id, {
    context: "personal",
    year: currentMonth.year,
    month: currentMonth.month,
  });

  return (
    <main className="p-4 md:p-6">
      <DashboardView
        accounts={accounts}
        creditCardBills={creditCardBills}
        initialBudgetPlan={initialBudgetPlan}
        transactions={transactions}
        userName={user.name ?? user.email}
      />
    </main>
  );
}

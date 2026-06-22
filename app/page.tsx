import { DashboardView } from "@/components/dashboard/DashboardView";
import { getAllAccounts, getAllCategories, getAllTransactions, getMonthlyBudgetPlan } from "@/lib/db/data-access";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireServerUser("/");
  const [accounts, categories, transactions] = await Promise.all([
    getAllAccounts(user.id),
    getAllCategories(user.id),
    getAllTransactions(user.id),
  ]);
  const latestDate = transactions
    .map((transaction) => new Date(`${transaction.date}T00:00:00.000Z`))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((left, right) => right.getTime() - left.getTime())[0] ?? new Date();
  const initialBudgetPlan = await getMonthlyBudgetPlan(user.id, {
    context: "personal",
    year: latestDate.getUTCFullYear(),
    month: latestDate.getUTCMonth() + 1,
  });

  return (
    <main className="p-4 md:p-6">
      <DashboardView
        accounts={accounts}
        categories={categories}
        initialBudgetPlan={initialBudgetPlan}
        transactions={transactions}
        userName={user.name ?? user.email}
      />
    </main>
  );
}

import { getAllTransactions, getAllCategories, getAllTags, getAllAccounts } from "@/lib/db/data-access";
import { TransactionListClient } from "@/components/transactions/TransactionListClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const user = await requireServerUser("/transactions");
  const [transactions, accounts, categories, tags] = await Promise.all([
    getAllTransactions(user.id),
    getAllAccounts(user.id),
    getAllCategories(user.id),
    getAllTags(user.id),
  ]);

  return (
    <main className="p-4 md:p-6">
      <TransactionListClient
        initialTransactions={transactions}
        accounts={accounts}
        categories={categories}
        tags={tags}
      />
    </main>
  );
}

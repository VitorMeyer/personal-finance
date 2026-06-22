import { getAllAccounts, getAllCategories, getAllTags } from "@/lib/db/data-access";
import { NewTransactionClient } from "@/components/transactions/NewTransactionClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function NewTransactionPage() {
  const user = await requireServerUser("/transactions/new");
  const [accounts, categories, tags] = await Promise.all([
    getAllAccounts(user.id),
    getAllCategories(user.id),
    getAllTags(user.id),
  ]);

  return (
    <main className="page">
      <div className="formPage">
        <h1>Nova transação</h1>
        <NewTransactionClient accounts={accounts} categories={categories} tags={tags} />
      </div>
    </main>
  );
}

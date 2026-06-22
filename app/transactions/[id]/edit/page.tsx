import { notFound } from "next/navigation";
import {
  getTransactionById,
  getAllAccounts,
  getAllCategories,
  getAllTags,
} from "@/lib/db/data-access";
import { EditTransactionClient } from "@/components/transactions/EditTransactionClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireServerUser(`/transactions/${id}/edit`);
  const transaction = await getTransactionById(user.id, id);

  if (!transaction) {
    notFound();
  }

  const [accounts, categories, tags] = await Promise.all([
    getAllAccounts(user.id),
    getAllCategories(user.id),
    getAllTags(user.id),
  ]);

  return (
    <main className="page">
      <div className="formPage">
        <h1>Editar transação</h1>
        <EditTransactionClient
          transaction={transaction}
          accounts={accounts}
          categories={categories}
          tags={tags}
        />
      </div>
    </main>
  );
}

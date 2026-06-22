import { getAllAccounts, getAllCategories, getAllImportBatches, getAllTags, getAllTransactions } from "@/lib/db/data-access";
import { ImportHistory } from "@/components/import/ImportHistory";
import { ImportWizard } from "@/components/import/ImportWizard";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const user = await requireServerUser("/import");
  const [accounts, categories, tags, batches, transactions] = await Promise.all([
    getAllAccounts(user.id),
    getAllCategories(user.id),
    getAllTags(user.id),
    getAllImportBatches(user.id),
    getAllTransactions(user.id),
  ]);
  const importedTransactions = transactions.filter((transaction) => transaction.importSource);

  return (
    <main className="p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Importações</h1>
        <p className="text-sm text-muted-foreground">Importe faturas e extratos por contexto, revise e confirme antes de salvar.</p>
      </div>
      <ImportWizard accounts={accounts} categories={categories} importedTransactions={importedTransactions} tags={tags} />
      <ImportHistory batches={batches} />
    </main>
  );
}

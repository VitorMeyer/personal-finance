import { getAllAccounts, getAllCategories, getObligations } from "@/lib/db/data-access";
import { ObligationsPageClient } from "@/components/obligations/ObligationsPageClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function ObligationsPage() {
  const user = await requireServerUser("/obligations");
  const [obligations, accounts, categories] = await Promise.all([
    getObligations(user.id),
    getAllAccounts(user.id),
    getAllCategories(user.id),
  ]);

  return (
    <main className="p-4 md:p-6">
      <ObligationsPageClient
        initialAccounts={accounts}
        initialCategories={categories}
        initialObligations={obligations}
      />
    </main>
  );
}

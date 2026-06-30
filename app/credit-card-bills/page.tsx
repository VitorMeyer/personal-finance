import { getAllAccounts, getCreditCardBills } from "@/lib/db/data-access";
import { CreditCardBillsPageClient } from "@/components/credit-card-bills/CreditCardBillsPageClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function CreditCardBillsPage() {
  const user = await requireServerUser("/credit-card-bills");
  const [bills, accounts] = await Promise.all([
    getCreditCardBills(user.id),
    getAllAccounts(user.id),
  ]);

  return (
    <main className="p-4 md:p-6">
      <CreditCardBillsPageClient initialBills={bills} accounts={accounts} />
    </main>
  );
}

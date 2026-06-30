import { getCreditCardBillWithTransactions, getAllAccounts } from "@/lib/db/data-access";
import { CreditCardBillDetail } from "@/components/credit-card-bills/CreditCardBillDetail";
import { requireServerUser } from "@/lib/auth/server-user";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CreditCardBillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireServerUser("/credit-card-bills");
  const { id } = await params;
  const [billWithTransactions, accounts] = await Promise.all([
    getCreditCardBillWithTransactions(user.id, id),
    getAllAccounts(user.id),
  ]);

  if (!billWithTransactions) notFound();

  return (
    <main className="p-4 md:p-6">
      <CreditCardBillDetail bill={billWithTransactions} accounts={accounts} />
    </main>
  );
}

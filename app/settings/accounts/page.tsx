import { getAllAccounts } from "@/lib/db/data-access";
import { AccountListClient } from "@/components/accounts/AccountListClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function SettingsAccountsPage() {
  const user = await requireServerUser("/settings/accounts");
  const accounts = await getAllAccounts(user.id);

  return (
    <main className="p-4 md:p-6">
      <AccountListClient initialAccounts={accounts} />
    </main>
  );
}

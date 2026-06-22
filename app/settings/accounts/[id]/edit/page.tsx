import { notFound } from "next/navigation";
import { getAccountById } from "@/lib/db/data-access";
import { EditAccountClient } from "@/components/accounts/EditAccountClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function EditSettingsAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireServerUser(`/settings/accounts/${id}/edit`);
  const account = await getAccountById(user.id, id);

  if (!account) {
    notFound();
  }

  return (
    <main className="page">
      <div className="formPage">
        <h1>Editar conta</h1>
        <EditAccountClient account={account} />
      </div>
    </main>
  );
}

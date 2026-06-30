import { getObligations } from "@/lib/db/data-access";
import { ObligationsPageClient } from "@/components/obligations/ObligationsPageClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function ObligationsPage() {
  const user = await requireServerUser("/obligations");
  const obligations = await getObligations(user.id);

  return (
    <main className="p-4 md:p-6">
      <ObligationsPageClient initialObligations={obligations} />
    </main>
  );
}

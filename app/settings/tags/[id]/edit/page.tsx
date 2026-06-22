import { notFound } from "next/navigation";
import { getTagById } from "@/lib/db/data-access";
import { EditTagClient } from "@/components/tags/EditTagClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function EditSettingsTagPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireServerUser(`/settings/tags/${id}/edit`);
  const tag = await getTagById(user.id, id);

  if (!tag) {
    notFound();
  }

  return (
    <main className="p-4 md:p-6">
      <div className="mx-auto max-w-xl space-y-6 rounded-lg border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Editar tag</h1>
          <p className="text-sm text-muted-foreground">Atualize nome e cor do marcador.</p>
        </div>
        <EditTagClient tag={tag} />
      </div>
    </main>
  );
}

import { notFound } from "next/navigation";
import { getCategoryById } from "@/lib/db/data-access";
import { EditCategoryClient } from "@/components/categories/EditCategoryClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function EditSettingsCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireServerUser(`/settings/categories/${id}/edit`);
  const category = await getCategoryById(user.id, id);

  if (!category) {
    notFound();
  }

  return (
    <main className="page">
      <div className="formPage">
        <h1>Editar categoria</h1>
        <EditCategoryClient category={category} />
      </div>
    </main>
  );
}

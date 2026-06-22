import { getAllCategories } from "@/lib/db/data-access";
import { CategoryListClient } from "@/components/categories/CategoryListClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function SettingsCategoriesPage() {
  const user = await requireServerUser("/settings/categories");
  const categories = await getAllCategories(user.id);

  return (
    <main className="p-4 md:p-6">
      <CategoryListClient initialCategories={categories} />
    </main>
  );
}

import { getAllTags } from "@/lib/db/data-access";
import { TagListClient } from "@/components/tags/TagListClient";
import { requireServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

export default async function SettingsTagsPage() {
  const user = await requireServerUser("/settings/tags");
  const tags = await getAllTags(user.id);

  return (
    <main className="p-4 md:p-6">
      <TagListClient initialTags={tags} />
    </main>
  );
}

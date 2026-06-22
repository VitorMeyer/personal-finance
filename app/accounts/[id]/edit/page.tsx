import { redirect } from "next/navigation";

export default async function EditAccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/settings/accounts/${id}/edit`);
}

import { redirect } from "next/navigation";

export default function NewCategoryPage() {
  redirect("/settings/categories/new");
}

import { NewCategoryClient } from "@/components/categories/NewCategoryClient";

export default function NewSettingsCategoryPage() {
  return (
    <main className="page">
      <div className="formPage">
        <h1>Nova categoria</h1>
        <NewCategoryClient />
      </div>
    </main>
  );
}

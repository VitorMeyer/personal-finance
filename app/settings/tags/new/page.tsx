import { NewTagClient } from "@/components/tags/NewTagClient";

export default function NewSettingsTagPage() {
  return (
    <main className="p-4 md:p-6">
      <div className="mx-auto max-w-xl space-y-6 rounded-lg border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Nova tag</h1>
          <p className="text-sm text-muted-foreground">Crie um marcador para organizar suas transações.</p>
        </div>
        <NewTagClient />
      </div>
    </main>
  );
}

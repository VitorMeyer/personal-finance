import Link from "next/link";
import { FolderTree, Landmark, PiggyBank, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const settingsItems = [
  {
    href: "/settings/accounts",
    title: "Contas",
    description: "Gerencie contas bancárias, cartões, dinheiro, investimentos e saldos iniciais.",
    action: "Abrir contas",
    icon: Landmark,
  },
  {
    href: "/settings/categories",
    title: "Categorias",
    description: "Organize finalidades financeiras para entradas, saídas e transferências.",
    action: "Abrir categorias",
    icon: FolderTree,
  },
  {
    href: "/settings/tags",
    title: "Tags / Marcadores",
    description: "Crie marcadores opcionais para filtrar, revisar e agrupar transações.",
    action: "Abrir tags",
    icon: Tags,
  },
  {
    href: "/settings/budgets",
    title: "Orçamento e metas",
    description: "Configure renda planejada, limites por categoria e caixinhas mensais.",
    action: "Abrir orçamento",
    icon: PiggyBank,
  },
];

export default function SettingsPage() {
  return (
    <main className="p-4 md:p-6">
      <div className="space-y-6">
        <section>
          <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
          <p className="text-sm text-muted-foreground">
            Organize as estruturas usadas nos lançamentos, importações, orçamento e relatórios.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {settingsItems.map((item) => {
            const Icon = item.icon;

            return (
              <Card key={item.href}>
                <CardHeader className="space-y-3">
                  <div className="flex size-10 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline" className="w-full sm:w-auto">
                    <Link href={item.href}>{item.action}</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </section>
      </div>
    </main>
  );
}

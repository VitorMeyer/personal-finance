"use client";

import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type ConfirmStepProps = {
  count: number;
  onViewTransactions: () => void;
  onImportMore: () => void;
};

export function ConfirmStep({ count, onViewTransactions, onImportMore }: ConfirmStepProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-4 p-10 text-center">
        <CheckCircle2 className="size-12 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Importação concluída!</h2>
          <p className="mt-2 text-sm text-muted-foreground">{count} transações foram importadas com sucesso.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onImportMore}>Importar mais</Button>
          <Button type="button" onClick={onViewTransactions}>Ver transações</Button>
        </div>
      </CardContent>
    </Card>
  );
}

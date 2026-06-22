"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ImportBatch = {
  id: string;
  fileName: string;
  source: string;
  rowCount: number;
  importedAt: string;
};

type ImportHistoryProps = {
  batches: ImportBatch[];
};

const sourceLabels: Record<string, string> = {
  "nubank-csv": "Nubank",
  "inter-csv": "Inter",
  "generic-csv": "Genérico",
};

export function ImportHistory({ batches }: ImportHistoryProps) {
  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Histórico de importações</CardTitle>
        <CardDescription>Arquivos já processados e quantidade de transações importadas.</CardDescription>
      </CardHeader>
      <CardContent>
        {batches.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
            <span className="text-3xl" aria-hidden="true">📥</span>
            <p className="mt-3 text-sm text-muted-foreground">Nenhuma importação realizada ainda.</p>
            <Button asChild className="mt-4">
              <Link href="/import">Fazer primeira importação</Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Arquivo</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead className="text-right">Transações</TableHead>
                <TableHead className="text-right">Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium">{batch.fileName}</TableCell>
                  <TableCell className="text-muted-foreground">{sourceLabels[batch.source] ?? batch.source}</TableCell>
                  <TableCell className="text-right tabular-nums">{batch.rowCount}</TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {new Date(batch.importedAt).toLocaleDateString("pt-BR")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

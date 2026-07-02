"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, TagIcon, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { Tag } from "@/types/finance";
import { DeleteConfirmDialog } from "@/components/transactions/DeleteConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type TagListClientProps = {
  initialTags: Tag[];
};
const INITIAL_VISIBLE_COUNT = 12;

export function TagListClient({ initialTags }: TagListClientProps) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<Tag | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const visibleTags = initialTags.slice(0, visibleCount);
  const hasMore = visibleCount < initialTags.length;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const response = await apiFetch(`/api/tags/${deleteTarget.id}`, { method: "DELETE" });
    if (response.ok) {
      setDeleteTarget(null);
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tags</h1>
          <p className="text-sm text-muted-foreground">Organize transações com marcadores reutilizáveis e cores consistentes.</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link href="/settings/tags/new">
            <Plus className="size-4" aria-hidden="true" />
            Nova tag
          </Link>
        </Button>
      </div>

      {initialTags.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <TagIcon className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold">Nenhuma tag cadastrada</h2>
          <p className="mt-1 text-sm text-muted-foreground">Crie tags para filtrar, agrupar e encontrar transações com mais facilidade.</p>
          <Button asChild className="mt-4 w-full sm:w-auto">
            <Link href="/settings/tags/new">
              <Plus className="size-4" aria-hidden="true" />
            Criar primeira tag
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleTags.map((tag) => (
              <Card key={tag.id}>
              <CardHeader>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="size-3 shrink-0 rounded-full ring-1 ring-border" style={{ backgroundColor: tag.color ?? "#aaaaaa" }} aria-hidden="true" />
                  <div className="min-w-0">
                    <CardTitle className="truncate">{tag.name}</CardTitle>
                    <CardDescription className="tabular-nums">{tag.color ?? "#aaaaaa"}</CardDescription>
                  </div>
                </div>
                <CardAction>
                  <Badge className="shrink-0" variant="outline">Tag</Badge>
                </CardAction>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 sm:flex sm:justify-end">
                  <Button asChild className="w-full sm:w-auto" variant="outline">
                    <Link href={`/settings/tags/${tag.id}/edit`}>
                      <Pencil className="size-4" aria-hidden="true" />
                      Editar
                    </Link>
                  </Button>
                  <Button className="w-full sm:w-auto" type="button" variant="destructive" onClick={() => setDeleteTarget(tag)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    Excluir
                  </Button>
                </div>
              </CardContent>
              </Card>
          ))}
          </div>
          {hasMore ? (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setVisibleCount((current) => current + INITIAL_VISIBLE_COUNT)}>
                Carregar mais
              </Button>
            </div>
          ) : null}
        </div>
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          itemName={deleteTarget.name}
          title="Excluir tag"
          description="Tem certeza que deseja excluir esta tag? Esta ação não pode ser desfeita."
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

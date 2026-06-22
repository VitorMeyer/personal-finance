"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { Tag } from "@/types/finance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type TagPickerProps = {
  tags: Tag[];
  selectedTagIds: string[];
  triggerClassName?: string;
  onChange: (tagIds: string[]) => void;
  onTagCreated: (tag: Tag) => void;
};

export function TagPicker({ tags, selectedTagIds, triggerClassName, onChange, onTagCreated }: TagPickerProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#aaaaaa");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const selectedTags = tags.filter((tag) => selectedTagIds.includes(tag.id));

  const toggleTag = (tagId: string) => {
    onChange(
      selectedTagIds.includes(tagId)
        ? selectedTagIds.filter((selectedTagId) => selectedTagId !== tagId)
        : [...selectedTagIds, tagId],
    );
  };

  const handleCreateTag = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setIsCreating(true);

    try {
      const response = await apiFetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Erro ao criar tag");
      }

      const tag = (await response.json()) as Tag;
      onTagCreated(tag);
      onChange([...selectedTagIds, tag.id]);
      setName("");
      setColor("#aaaaaa");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar tag");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button className={triggerClassName ?? "min-h-11 w-full justify-start overflow-hidden"} type="button" variant="outline">
          {selectedTags.length ? (
            <span className="flex items-center gap-1 overflow-hidden">
              {selectedTags.slice(0, 2).map((tag) => <Badge key={tag.id} variant="secondary">{tag.name}</Badge>)}
              {selectedTags.length > 2 && <span className="text-muted-foreground">+{selectedTags.length - 2}</span>}
            </span>
          ) : (
            <span className="text-muted-foreground">Selecionar tags</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Marcadores opcionais</p>
            <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
              {tags.length ? tags.map((tag) => {
                const isSelected = selectedTagIds.includes(tag.id);

                return (
                  <button
                    key={tag.id}
                    type="button"
                    className="flex min-h-9 items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                    onClick={() => toggleTag(tag.id)}
                  >
                    <span className="flex items-center gap-2">
                      <span className="size-2 rounded-full border" style={{ backgroundColor: tag.color ?? "#aaaaaa" }} aria-hidden="true" />
                      {tag.name}
                    </span>
                    {isSelected && <Badge variant="secondary">Selecionada</Badge>}
                  </button>
                );
              }) : <p className="text-sm text-muted-foreground">Nenhuma tag cadastrada.</p>}
            </div>
          </div>

          <form className="space-y-3 border-t pt-3" onSubmit={handleCreateTag}>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="quick-tag-name">Nova tag</label>
              <Input
                id="quick-tag-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ex.: revisar, cliente X"
                required
              />
            </div>
            <div className="flex items-center gap-3">
              <Input
                aria-label="Cor da tag"
                type="color"
                className="h-10 w-16 p-1"
                value={color}
                onChange={(event) => setColor(event.target.value)}
              />
              <Button type="submit" disabled={isCreating || !name.trim()}>
                <Plus className="size-4" aria-hidden="true" />
                {isCreating ? "Criando..." : "Criar tag"}
              </Button>
            </div>
            {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          </form>
        </div>
      </PopoverContent>
    </Popover>
  );
}

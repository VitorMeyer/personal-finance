"use client";

type DeleteConfirmDialogProps = {
  itemName: string;
  title?: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function DeleteConfirmDialog({
  itemName,
  title = "Excluir item",
  description = "Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita.",
  confirmLabel = "Excluir",
  onConfirm,
  onCancel,
}: DeleteConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Confirmar exclusão">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 text-card-foreground shadow-lg">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        <p className="mt-3 rounded-md bg-muted p-3 text-sm font-medium">&ldquo;{itemName}&rdquo;</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="inline-flex h-7 items-center justify-center rounded-md border border-border px-2 text-xs font-medium hover:bg-input/50">
            Cancelar
          </button>
          <button type="button" onClick={onConfirm} className="inline-flex h-7 items-center justify-center rounded-md bg-destructive/10 px-2 text-xs font-medium text-destructive hover:bg-destructive/20">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

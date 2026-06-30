"use client";

import { useState } from "react";
import { Palette } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type ColorSwatch = {
  name: string;
  shades: string[];
};

const palette: ColorSwatch[] = [
  { name: "Verde", shades: ["#dcfce7", "#bbf7d0", "#86efac", "#4ade80", "#22c55e", "#16a34a", "#15803d", "#166534", "#14532d", "#052e16"] },
  { name: "Azul",  shades: ["#dbeafe", "#bfdbfe", "#93c5fd", "#60a5fa", "#3b82f6", "#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a", "#172554"] },
  { name: "Rosa",  shades: ["#fce7f3", "#fbcfe8", "#f9a8d4", "#f472b6", "#ec4899", "#db2777", "#be185d", "#9d174d", "#831843", "#500724"] },
  { name: "Laranja", shades: ["#ffedd5", "#fed7aa", "#fdba74", "#fb923c", "#f97316", "#ea580c", "#c2410c", "#9a3412", "#7c2d12", "#431407"] },
  { name: "Roxo",  shades: ["#f3e8ff", "#e9d5ff", "#d8b4fe", "#c084fc", "#a855f7", "#9333ea", "#7e22ce", "#6b21a8", "#581c87", "#3b0764"] },
  { name: "Ciano", shades: ["#cffafe", "#a5f3fc", "#67e8f9", "#22d3ee", "#06b6d4", "#0891b2", "#0e7490", "#155e75", "#164e63", "#083344"] },
  { name: "Vermelho", shades: ["#fee2e2", "#fecaca", "#fca5a5", "#f87171", "#ef4444", "#dc2626", "#b91c1c", "#991b1b", "#7f1d1d", "#450a0a"] },
  { name: "Cinza", shades: ["#f3f4f6", "#e5e7eb", "#d1d5db", "#9ca3af", "#6b7280", "#4b5563", "#374151", "#1f2937", "#111827", "#030712"] },
];

const pastelSwatches = palette.flatMap((family) =>
  family.shades.slice(0, 4).map((hex) => ({ family, hex })),
);

type ColorPickerProps = {
  value?: string;
  onChange?: (hex: string) => void;
};

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [selectedFamily, setSelectedFamily] = useState<ColorSwatch | null>(null);

  const handleSelectShade = (hex: string) => {
    onChange?.(hex);
    setSelectedFamily(null);
    setOpen(false);
  };

  const handleSelectFamily = (swatch: ColorSwatch) => {
    setSelectedFamily(swatch);
  };

  const handleBack = () => {
    setSelectedFamily(null);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setSelectedFamily(null);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-9 w-full items-center justify-center rounded-md border border-input bg-input/20 transition-colors hover:bg-input/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
            !value && "bg-input/10",
          )}
        >
          {value ? (
            <span
              className="size-5 rounded"
              style={{ backgroundColor: value }}
            />
          ) : (
            <Palette className="size-4 text-muted-foreground" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        {selectedFamily ? (
          <ShadesView
            swatch={selectedFamily}
            selectedHex={value}
            onSelect={handleSelectShade}
            onBack={handleBack}
          />
        ) : (
          <SwatchesView
            currentHex={value}
            onSelect={handleSelectFamily}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

function SwatchesView({
  currentHex,
  onSelect,
}: {
  currentHex?: string;
  onSelect: (swatch: ColorSwatch) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <Palette className="size-4 text-muted-foreground" />
        <span className="text-sm font-medium">Cores</span>
      </div>
      <div className="grid grid-cols-6 gap-2 p-3">
        {pastelSwatches.map(({ family, hex }) => (
          <button
            key={hex}
            type="button"
            className={cn(
              "flex items-center justify-center rounded-md p-1 transition-colors hover:bg-muted",
              currentHex === hex && "bg-muted ring-1 ring-border",
            )}
            onClick={() => onSelect(family)}
          >
            <span
              className="size-6 rounded-[4px] border border-border/50"
              style={{ backgroundColor: hex }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function ShadesView({
  swatch,
  selectedHex,
  onSelect,
  onBack,
}: {
  swatch: ColorSwatch;
  selectedHex?: string;
  onSelect: (hex: string) => void;
  onBack: () => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 border-b px-3 py-2.5">
        <button
          type="button"
          className="flex size-5 items-center justify-center rounded text-muted-foreground hover:text-foreground"
          onClick={onBack}
          aria-label="Voltar"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 3L5 7l4 4" />
          </svg>
        </button>
        <Palette className="size-4 text-muted-foreground" />
        <span className="text-sm font-medium">{swatch.name}</span>
      </div>
      <div className="grid grid-cols-10 p-2 gap-0">
        {swatch.shades.map((hex) => (
          <button
            key={hex}
            type="button"
            className="group relative flex h-9 items-center justify-center"
            onClick={() => onSelect(hex)}
          >
            <span
              className="absolute inset-1 rounded"
              style={{ backgroundColor: hex }}
            />
            {selectedHex === hex && (
              <span className="relative z-10 flex size-4 items-center justify-center rounded-full bg-white/80">
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-foreground/70">
                  <path d="M2 5l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            )}
            <span className="pointer-events-none absolute inset-1 z-10 flex items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100">
              <span className="size-3 rounded-full bg-white/60" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { centsToDecimal, decimalToCents } from "@/lib/finance/currency";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type MoneyInputProps = {
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
  id?: string;
  value: number;
  onCommit: (value: number) => void;
};

export function MoneyInput({ ariaLabel, className, disabled, id, value, onCommit }: MoneyInputProps) {
  const [displayValue, setDisplayValue] = useState(centsToDecimal(value));

  return (
    <Input
      aria-label={ariaLabel}
      id={id}
      className={cn("ml-auto w-28 text-right tabular-nums", className)}
      disabled={disabled}
      inputMode="decimal"
      value={displayValue}
      onBlur={() => {
        const cents = decimalToCents(displayValue);
        setDisplayValue(centsToDecimal(cents));
        if (cents !== value) onCommit(cents);
      }}
      onChange={(event) => setDisplayValue(event.target.value)}
    />
  );
}

"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import type { Obligation } from "@/types/finance";
import { getUrgency } from "@/lib/finance/obligations";
import type { Urgency } from "@/lib/finance/obligations";
import { Badge } from "@/components/ui/badge";

type ObligationUrgencyBadgeProps = {
  obligation: Pick<Obligation, "status" | "dueDate">;
  today: string;
  showIcon?: boolean;
  showLabel?: boolean;
  className?: string;
};

const urgencyLabels: Record<Urgency, string> = {
  overdue: "Atrasada",
  critical: "Hoje",
  warning: "Em breve",
  safe: "Futura",
  paid: "Pago",
  canceled: "Cancelado",
};

const urgencyVariants: Record<Urgency, "default" | "secondary" | "destructive" | "outline"> = {
  overdue: "destructive",
  critical: "destructive",
  warning: "secondary",
  safe: "outline",
  paid: "default",
  canceled: "outline",
};

const UrgencyIcon = ({ urgency }: { urgency: Urgency }) => {
  switch (urgency) {
    case "overdue":
    case "critical":
      return <AlertTriangle className="size-3.5 text-destructive" aria-hidden="true" />;
    case "paid":
      return <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />;
    case "canceled":
      return <XCircle className="size-3.5 text-muted-foreground" aria-hidden="true" />;
    default:
      return null;
  }
};

export function ObligationUrgencyBadge({
  obligation,
  today,
  showIcon = true,
  showLabel = true,
  className = "",
}: ObligationUrgencyBadgeProps) {
  const urgency = getUrgency(obligation, today);

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {showIcon ? <UrgencyIcon urgency={urgency} /> : null}
      {showLabel ? (
        <Badge variant={urgencyVariants[urgency]}>
          {urgencyLabels[urgency]}
        </Badge>
      ) : null}
    </span>
  );
}

export { getUrgency };
export type { Urgency };

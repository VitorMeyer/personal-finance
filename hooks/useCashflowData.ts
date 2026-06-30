import { useState } from "react";

type CashflowData = {
  realized: {
    inflow: number;
    outflow: number;
    net: number;
  };
  projected: {
    inflow: number;
    outflow: number;
    net: number;
  };
};

export function useCashflowData(initialYear: number, initialMonth: number) {
  const [cashflow, setCashflow] = useState<CashflowData | null>(null);

  const refreshCashflow = async (year: number, month: number) => {
    const response = await fetch(
      `/api/transactions?view=cashflow&year=${year}&month=${month}`,
    );
    const json = (await response.json()) as {
      view: string;
      data: CashflowData;
    };

    if (json.view === "cashflow") setCashflow(json.data);
  };

  return { cashflow, refreshCashflow };
}

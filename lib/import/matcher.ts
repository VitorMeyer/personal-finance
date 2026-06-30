import type { Category, Tag } from "@/types/finance";

const categoryKeywords: Record<string, string[]> = {
  "Alimentação": ["mercado", "supermercado", "padaria", "restaurante", "lanche", "delivery", "ifood", "rappi", "almoço", "jantar", "café", "emporio", "emporio rural"],
  "Moradia": ["aluguel", "condomínio", "luz", "água", "gás", "internet", "iptu", "vivo", "claro", "tim"],
  "Mobilidade": ["uber", "99", "transporte", "gasolina", "combustível", "estacionamento", "pedágio", "uberrides"],
  "Software": ["spotify", "netflix", "assinatura", "saas", "ferramenta", "software", "steam", "lite *vivo", "totalacesso"],
  "Operacional": ["escritório", "material", "impressão", "frete", "entrega", "iof"],
  "Receita de clientes": ["contrato", "cliente", "receita", "pagamento recebido"],
  "Salário": ["salário", "prolabore", "pró-labore", "pagamento"],
  "Rendimentos": ["rendimento", "dividendo", "juros", "investimento"],
  "Compras": ["amazon", "shopee", "mercado livre", "magazine", "americanas", "paypal", "mp *", "jim.com", "parcela"],
  "Viagem": ["viagem", "pousada", "hotel", "passagem", "nuvagens", "nupay"],
};

const tagKeywords: Record<string, string[]> = {
  "essencial": ["aluguel", "mercado", "luz", "água", "gás", "internet", "salário", "prolabore"],
  "recorrente": ["assinatura", "mensal", "spotify", "netflix", "aluguel", "condomínio"],
  "parcelado": ["parcela", "parcelamento", "x/"],
  "reembolsável": ["cliente", "reembolso", "viagem", "almoço com cliente"],
};

export function matchCategory(description: string, categories: Category[]): string | undefined {
  const lower = description.toLowerCase();
  const expenseCategories = categories.filter((c) => c.kind === "expense");

  for (const [keywordGroup, keywords] of Object.entries(categoryKeywords)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        const category = expenseCategories.find(
          (c) => c.name.toLowerCase() === keywordGroup.toLowerCase(),
        );

        if (category) return category.id;

        // Keyword matched but no category with exact name — try fuzzy match
        const fuzzy = expenseCategories.find((c) =>
          c.name.toLowerCase().includes(keyword) ||
          keyword.includes(c.name.toLowerCase()),
        );

        if (fuzzy) return fuzzy.id;

        // Fallback: any expense category
        if (expenseCategories.length > 0) return expenseCategories[0].id;
      }
    }
  }

  const uncategorized = categories.find(
    (c) => c.name === "Não classificado" && c.kind === "expense",
  );
  if (uncategorized) return uncategorized.id;

  return undefined;
}

export function matchTags(description: string, tags: Tag[]): string[] {
  const lower = description.toLowerCase();
  const matchedIds: string[] = [];

  for (const [name, keywords] of Object.entries(tagKeywords)) {
    const tag = tags.find((t) => t.name === name);
    if (!tag) continue;

    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        matchedIds.push(tag.id);
        break;
      }
    }
  }

  return matchedIds;
}

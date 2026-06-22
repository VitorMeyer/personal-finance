import type { Category, Tag } from "@/types/finance";

const categoryKeywords: Record<string, string[]> = {
  "Alimentação": ["mercado", "supermercado", "padaria", "restaurante", "lanche", "delivery", "ifood", "rappi", "almoço", "jantar", "café"],
  "Moradia": ["aluguel", "condomínio", "luz", "água", "gás", "internet", "iptu"],
  "Mobilidade": ["uber", "99", "transporte", "gasolina", "combustível", "estacionamento", "pedágio"],
  "Software": ["spotify", "netflix", "assinatura", "saas", "ferramenta", "software"],
  "Operacional": ["escritório", "material", "impressão", "frete", "entrega"],
  "Receita de clientes": ["contrato", "cliente", "receita", "pagamento recebido"],
  "Salário": ["salário", "prolabore", "pró-labore", "pagamento"],
  "Rendimentos": ["rendimento", "dividendo", "juros", "investimento"],
};

const tagKeywords: Record<string, string[]> = {
  "essencial": ["aluguel", "mercado", "luz", "água", "gás", "internet", "salário", "prolabore"],
  "recorrente": ["assinatura", "mensal", "spotify", "netflix", "aluguel", "condomínio"],
  "parcelado": ["parcela", "parcelamento", "x/"],
  "reembolsável": ["cliente", "reembolso", "viagem", "almoço com cliente"],
};

export function matchCategory(description: string, categories: Category[]): string | undefined {
  const lower = description.toLowerCase();

  for (const [name, keywords] of Object.entries(categoryKeywords)) {
    const category = categories.find((c) => c.name === name);
    if (!category) continue;

    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return category.id;
      }
    }
  }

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

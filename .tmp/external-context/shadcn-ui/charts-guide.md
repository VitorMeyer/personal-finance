---
source: Official docs + GitHub source
library: shadcn/ui
package: chart
topic: Charts - BarChart, PieChart, Tooltip, Legend, CSS Variables, Responsiveness
fetched: 2026-06-13
official_docs: https://ui.shadcn.com/docs/components/chart
charts_library: https://ui.shadcn.com/charts/bar
---

# shadcn/ui Charts - Guia Prático

## Visão Geral

shadcn/ui **não faz wrap do Recharts**. Você usa componentes Recharts diretamente e traz componentes customizados (`ChartTooltip`, `ChartLegend`) apenas quando precisa. Os componentes são seus - não há lock-in.

**Stack atual**: Recharts v3 + Tailwind CSS v4

---

## 1. Instalação

```bash
pnpm dlx shadcn@latest add chart
```

Isso instala:
- `recharts` (v3)
- Componente `chart.tsx` em `@/components/ui/chart`
- Tipos `ChartConfig`

---

## 2. ChartContainer

O `ChartContainer` é o wrapper principal. Ele:
- Provê `ResponsiveContainer` do Recharts automaticamente
- Injeta CSS variables via `<style>` inline baseado no `config`
- Aplica estilos base para eixos, grids, tooltips

```tsx
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Bar, BarChart } from "recharts"

const chartConfig = {
  desktop: { label: "Desktop", color: "#2563eb" },
  mobile: { label: "Mobile", color: "#60a5fa" },
} satisfies ChartConfig

export function MyChart() {
  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
      <BarChart data={data}>
        <Bar dataKey="desktop" fill="var(--color-desktop)" />
      </BarChart>
    </ChartContainer>
  )
}
```

### Props importantes

| Prop | Tipo | Descrição |
|------|------|-----------|
| `config` | `ChartConfig` | Obrigatório. Labels, cores, ícones |
| `className` | string | **Deve incluir `min-h-*` ou `aspect-*`** para responsividade |
| `initialDimension` | `{width, height}` | Dimensão inicial (default: 320x200) |
| `id` | string | ID customizado para o chart |

### Responsividade - CRITICAL

O `ChartContainer` usa `ResponsiveContainer` do Recharts internamente. Para funcionar:

```tsx
// ✅ CORRETO - sempre defina altura
<ChartContainer config={config} className="min-h-[200px] w-full">

// ✅ CORRETO - aspect ratio
<ChartContainer config={config} className="aspect-video w-full">

// ❌ ERRADO - sem altura, chart não renderiza
<ChartContainer config={config} className="w-full">
```

---

## 3. ChartConfig

O config é **desacoplado** dos dados. Define labels, ícones e cores.

```tsx
import { Monitor, Smartphone } from "lucide-react"
import { type ChartConfig } from "@/components/ui/chart"

const chartConfig = {
  // Label + cor direta
  desktop: {
    label: "Desktop",
    icon: Monitor,           // opcional - ícone Lucide
    color: "#2563eb",        // cor direta (hex, hsl, oklch)
  },
  // Label + tema light/dark
  mobile: {
    label: "Mobile",
    icon: Smartphone,
    theme: {
      light: "#60a5fa",
      dark: "#3b82f6",
    },
  },
  // Apenas label (sem cor - para tooltip/legend labels)
  total: {
    label: "Total de Visitantes",
  },
} satisfies ChartConfig
```

### Como o CSS funciona

O `ChartContainer` gera um `<style>` com CSS variables:

```css
/* Gerado automaticamente para cada chart */
[data-chart=chart-abc123] {
  --color-desktop: #2563eb;
  --color-mobile: #60a5fa;
}

/* Dark mode se usar theme: */
.dark [data-chart=chart-abc123] {
  --color-desktop: #3b82f6;
}
```

---

## 4. Usando Cores nos Componentes

### Via `var(--color-KEY)` (Recomendado)

```tsx
// Em componentes Recharts
<Bar dataKey="desktop" fill="var(--color-desktop)" />
<Pie dataKey="value" fill="var(--color-browser)" />

// Em dados do chart
const chartData = [
  { browser: "chrome", visitors: 275, fill: "var(--color-chrome)" },
  { browser: "safari", visitors: 200, fill: "var(--color-safari)" },
]

// Em Tailwind (LabelList, etc)
<LabelList className="fill-(--color-desktop)" />
```

### CSS Variables no globals.css (Recomendado para theming global)

```css
@layer base {
  :root {
    --chart-1: oklch(0.646 0.222 41.116);
    --chart-2: oklch(0.6 0.118 184.704);
    --chart-3: oklch(0.398 0.07 227.392);
    --chart-4: oklch(0.828 0.189 84.429);
    --chart-5: oklch(0.769 0.188 70.08);
  }

  .dark {
    --chart-1: oklch(0.488 0.243 264.376);
    --chart-2: oklch(0.696 0.17 162.48);
    --chart-3: oklch(0.398 0.07 227.392);
    --chart-4: oklch(0.828 0.189 84.429);
    --chart-5: oklch(0.769 0.188 70.08);
  }
}
```

Depois no config:
```tsx
const chartConfig = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
} satisfies ChartConfig
```

---

## 5. ChartTooltip + ChartTooltipContent

```tsx
import { ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

// Uso básico
<ChartTooltip content={<ChartTooltipContent />} />

// Com customizações
<ChartTooltip
  content={
    <ChartTooltipContent
      indicator="dot"        // "dot" | "line" | "dashed"
      hideLabel={false}      // esconde o label do tooltip
      hideIndicator={false}  // esconde o indicador colorido
      labelKey="total"       // key do config para o label
      nameKey="browser"      // key do config para os nomes
    />
  }
/>
```

### Props do ChartTooltipContent

| Prop | Tipo | Default | Descrição |
|------|------|---------|-----------|
| `indicator` | `"dot" \| "line" \| "dashed"` | `"dot"` | Estilo do indicador colorido |
| `hideLabel` | boolean | `false` | Esconde o label principal |
| `hideIndicator` | boolean | `false` | Esconde o indicador |
| `labelKey` | string | - | Key do config para label customizado |
| `nameKey` | string | - | Key do config para nomes customizados |
| `labelFormatter` | function | - | Formata o label `(value, payload) => ReactNode` |
| `formatter` | function | - | Formata cada item `(value, name, item, index, payload) => ReactNode` |
| `color` | string | - | Cor do indicador (override) |

### Exemplo com labelKey/nameKey

```tsx
const chartData = [
  { browser: "chrome", visitors: 187 },
  { browser: "safari", visitors: 200 },
]

const chartConfig = {
  visitors: { label: "Total de Visitantes" },
  chrome: { label: "Chrome", color: "var(--chart-1)" },
  safari: { label: "Safari", color: "var(--chart-2)" },
} satisfies ChartConfig

// Usa "Total de Visitantes" como label e "Chrome"/"Safari" como nomes
<ChartTooltip
  content={<ChartTooltipContent labelKey="visitors" nameKey="browser" />}
/>
```

---

## 6. ChartLegend + ChartLegendContent

```tsx
import { ChartLegend, ChartLegendContent } from "@/components/ui/chart"

// Uso básico
<ChartLegend content={<ChartLegendContent />} />

// Com nameKey customizado
<ChartLegend content={<ChartLegendContent nameKey="browser" />} />
```

### Props do ChartLegendContent

| Prop | Tipo | Descrição |
|------|------|-----------|
| `nameKey` | string | Key do config para nomes customizados |
| `hideIcon` | boolean | Esconde ícones, mostra apenas texto |
| `verticalAlign` | `"top" \| "bottom"` | Posição da legenda (default: "bottom") |

---

## 7. BarChart - Exemplo Completo

```tsx
"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart"

const chartData = [
  { month: "Jan", receita: 4000, despesa: 2400 },
  { month: "Fev", receita: 3000, despesa: 1398 },
  { month: "Mar", receita: 2000, despesa: 9800 },
  { month: "Abr", receita: 2780, despesa: 3908 },
  { month: "Mai", receita: 1890, despesa: 4800 },
  { month: "Jun", receita: 2390, despesa: 3800 },
]

const chartConfig = {
  receita: {
    label: "Receita",
    color: "var(--chart-1)",  // usa CSS variable
  },
  despesa: {
    label: "Despesa",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

export function ReceitaDespesaChart() {
  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <BarChart accessibilityLayer data={chartData}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `R$ ${value}`}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="receita" fill="var(--color-receita)" radius={4} />
        <Bar dataKey="despesa" fill="var(--color-despesa)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}
```

### Bar Chart Stacked

```tsx
<BarChart data={chartData}>
  <CartesianGrid vertical={false} />
  <XAxis dataKey="month" tickLine={false} axisLine={false} />
  <ChartTooltip content={<ChartTooltipContent />} />
  <Bar dataKey="receita" fill="var(--color-receita)" stackId="a" radius={[0, 0, 4, 4]} />
  <Bar dataKey="despesa" fill="var(--color-despesa)" stackId="a" radius={[4, 4, 0, 0]} />
</BarChart>
```

### Bar Chart Horizontal

```tsx
<BarChart data={chartData} layout="vertical">
  <CartesianGrid horizontal={false} />
  <XAxis type="number" />
  <YAxis dataKey="month" type="category" tickLine={false} axisLine={false} />
  <Bar dataKey="receita" fill="var(--color-receita)" radius={4} />
</BarChart>
```

---

## 8. PieChart - Exemplo Completo

```tsx
"use client"

import { Pie, PieChart, Cell } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart"

const chartData = [
  { browser: "chrome", visitors: 275, fill: "var(--color-chrome)" },
  { browser: "safari", visitors: 200, fill: "var(--color-safari)" },
  { browser: "firefox", visitors: 187, fill: "var(--color-firefox)" },
  { browser: "edge", visitors: 173, fill: "var(--color-edge)" },
  { browser: "other", visitors: 90, fill: "var(--color-other)" },
]

const chartConfig = {
  visitors: { label: "Visitantes" },
  chrome: { label: "Chrome", color: "var(--chart-1)" },
  safari: { label: "Safari", color: "var(--chart-2)" },
  firefox: { label: "Firefox", color: "var(--chart-3)" },
  edge: { label: "Edge", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
} satisfies ChartConfig

export function BrowserPieChart() {
  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <PieChart>
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <ChartLegend content={<ChartLegendContent nameKey="browser" />} />
        <Pie
          data={chartData}
          dataKey="visitors"
          nameKey="browser"
          cx="50%"
          cy="50%"
          outerRadius={100}
          innerRadius={60}  // donut chart
          strokeWidth={2}
          stroke="hsl(var(--background))"
        />
      </PieChart>
    </ChartContainer>
  )
}
```

### Custom Labels no Pie

```tsx
import { LabelList } from "recharts"

<Pie data={chartData} dataKey="visitors" nameKey="browser">
  <LabelList
    dataKey="browser"
    className="fill-background"
    stroke="none"
    fontSize={12}
    formatter={(value: string) => chartConfig[value as keyof typeof chartConfig]?.label}
  />
</Pie>
```

### Pie com Percentual no Label

```tsx
const RADIAN = Math.PI / 180

const renderCustomLabel = ({
  cx, cy, midAngle, innerRadius, outerRadius, percent
}: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)

  return (
    <text
      x={x} y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      className="text-xs font-medium"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

<Pie data={chartData} dataKey="visitors" label={renderCustomLabel} labelLine={false}>
  {chartData.map((entry, index) => (
    <Cell key={`cell-${index}`} fill={entry.fill} />
  ))}
</Pie>
```

---

## 9. Recharts v3 - Mudanças Importantes

Se atualizando de v2:

1. **CSS Variables**: Use `var(--chart-1)` em vez de `hsl(var(--chart-1))`
2. **Tooltip**: Use `ChartTooltip.defaultIndex` apenas para estado inicial
3. **Bar layout**: Remova `layout` de `<Bar>` se o `<BarChart>` já define
4. **Altura**: Sempre mantenha `min-h-*` ou `aspect-*` no `ChartContainer`

---

## 10. Padrões de Uso no Projeto

### Estrutura recomendada de arquivos

```
components/
  charts/
    receita-despesa-chart.tsx
    categorias-pie-chart.tsx
    evolucao-line-chart.tsx
  ui/
    chart.tsx          ← componente shadcn (não editar)
```

### Card + Chart (padrão shadcn)

```tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

<Card>
  <CardHeader>
    <CardTitle>Receita vs Despesa</CardTitle>
  </CardHeader>
  <CardContent>
    <ReceitaDespesaChart />
  </CardContent>
</Card>
```

### Responsividade com Cards

```tsx
// Grid responsivo de charts
<div className="grid gap-4 md:grid-cols-2">
  <Card>
    <CardHeader><CardTitle>Chart 1</CardTitle></CardHeader>
    <CardContent><Chart1 /></CardContent>
  </Card>
  <Card>
    <CardHeader><CardTitle>Chart 2</CardTitle></CardHeader>
    <CardContent><Chart2 /></CardContent>
  </Card>
</div>
```

---

## 11. Referências

- **Docs principal**: https://ui.shadcn.com/docs/components/chart
- **Charts Library** (exemplos prontos): https://ui.shadcn.com/charts/bar
- **Pie Charts**: https://ui.shadcn.com/charts/pie
- **Recharts API**: https://recharts.org/en-US/api
- **Source chart.tsx**: https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/chart.tsx

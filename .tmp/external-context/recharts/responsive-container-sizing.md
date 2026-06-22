---
source: Context7 API
library: recharts
package: recharts
topic: ResponsiveContainer and BarChart sizing - empty/invisible chart fix
fetched: 2026-06-15
official_docs: https://recharts.org/en-US/api/ResponsiveContainer
---

# Recharts: ResponsiveContainer & BarChart Sizing

## Why Charts Render Empty/Invisible

**Root cause**: `ResponsiveContainer` defaults to `width: '100%'` and `height: '100%'`. If the parent container has **no explicit height**, the chart calculates height as 0px → renders nothing.

### Default Props (Source: responsiveContainerUtils.ts)

```typescript
export const defaultResponsiveContainerProps = {
  width: '100%',
  height: '100%',
  debounce: 0,
  minWidth: 0,
  initialDimension: {
    width: -1,   // ← triggers "width/height should be > 0" warning
    height: -1,
  },
} as const;
```

### Warning When Parent Has No Dimensions

```typescript
// ResponsiveContainer.tsx
warn(
  containerWidth < 0 || containerHeight < 0 ||
  (calculatedWidth != null && calculatedWidth > 0) ||
  (calculatedHeight != null && calculatedHeight > 0),
  `The width(%s) and height(%s) of chart should be greater than 0, 
   please check the style of container, or the props width(%s) and height(%s), 
   or add a minWidth(%s) or minHeight(%s) or use aspect(%s) to control the height and width.`
);
```

---

## Recommended Patterns

### Pattern 1: Fixed Height (Simplest, Most Reliable)

```jsx
<ResponsiveContainer width="100%" height={300}>
  <BarChart data={data}>
    <XAxis dataKey="name" />
    <YAxis />
    <Bar dataKey="value" fill="#8884d8" />
    <Tooltip />
  </BarChart>
</ResponsiveContainer>
```

**When to use**: Dashboards, cards, widgets where chart height is known.

---

### Pattern 2: Parent with Explicit Height + 100%

```jsx
// Parent must have explicit height!
<div style={{ height: '400px', width: '100%' }}>
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data}>
      <XAxis dataKey="name" />
      <YAxis />
      <Bar dataKey="value" fill="#8884d8" />
    </BarChart>
  </ResponsiveContainer>
</div>
```

**When to use**: Responsive layouts where parent controls dimensions.

---

### Pattern 3: Aspect Ratio (Auto-height from width)

```jsx
<ResponsiveContainer width="100%" aspect={2}>
  <BarChart data={data}>
    <XAxis dataKey="name" />
    <YAxis />
    <Bar dataKey="value" fill="#8884d8" />
  </BarChart>
</ResponsiveContainer>
```

**When to use**: Want height proportional to width (e.g., aspect={2} = width is 2x height).

---

### Pattern 4: Initial Dimensions for SSR (Avoid -1 Warning)

```jsx
<ResponsiveContainer
  width="100%"
  height="100%"
  initialDimension={{ width: 800, height: 400 }}
>
  <BarChart data={data}>
    <XAxis dataKey="name" />
    <YAxis />
    <Bar dataKey="value" fill="#8884d8" />
  </BarChart>
</ResponsiveContainer>
```

**When to use**: SSR (Next.js) where ResizeObserver isn't available on first render.

---

### Pattern 5: Min Dimensions (Safety Net)

```jsx
<ResponsiveContainer
  width="100%"
  height="100%"
  minWidth={300}
  minHeight={200}
>
  <BarChart data={data}>
    <XAxis dataKey="name" />
    <YAxis />
    <Bar dataKey="value" fill="#8884d8" />
  </BarChart>
</ResponsiveContainer>
```

---

## SSR Behavior (Source: ResponsiveContainer.tsx)

```typescript
// When ResizeObserver is undefined (SSR), uses static calculation
const { calculatedWidth, calculatedHeight } = calculateChartDimensions(
  undefined, undefined, { width, height, aspect, maxHeight }
);

// If fixed dimensions resolved → skip ResizeObserver entirely
if (isNumber(calculatedWidth) && isNumber(calculatedHeight)) {
  return (
    <ResponsiveContainerContextProvider 
      width={calculatedWidth} 
      height={calculatedHeight}
    >
      {props.children}
    </ResponsiveContainerContextProvider>
  );
}
```

**Key insight**: Provide fixed `width` + `height` OR `aspect` to avoid SSR issues.

---

## Complete Working Example

```jsx
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const data = [
  { name: 'Jan', value: 400 },
  { name: 'Feb', value: 300 },
  { name: 'Mar', value: 600 },
];

// ✅ Fixed height - always works
export function MyChart() {
  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="value" fill="#8884d8" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// ✅ Responsive with parent height
export function ResponsiveChart() {
  return (
    <div style={{ width: '100%', height: '50vh', minHeight: '300px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="name" />
          <YAxis />
          <Bar dataKey="value" fill="#82ca9d" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

---

## Troubleshooting Checklist

| Issue | Fix |
|-------|-----|
| Chart invisible, no error | Add explicit `height={300}` to `ResponsiveContainer` |
| "width/height should be > 0" warning | Parent has no dimensions OR use `initialDimension` |
| Chart works locally, empty in production | SSR issue → provide fixed `width`+`height` or `aspect` |
| Chart flickers on mount | Add `debounce={50}` to `ResponsiveContainer` |
| Chart doesn't resize | Check parent has `width: 100%` and isn't `display: none` |

---

## Props Reference

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `width` | `string \| number` | `'100%'` | Container width |
| `height` | `string \| number` | `'100%'` | Container height |
| `aspect` | `number` | - | Width/height ratio (e.g., 2 = width is 2x height) |
| `minWidth` | `number` | `0` | Minimum width in px |
| `minHeight` | `number` | - | Minimum height in px |
| `maxHeight` | `number` | - | Maximum height in px |
| `debounce` | `number` | `0` | Resize debounce in ms |
| `initialDimension` | `{width, height}` | `{width: -1, height: -1}` | Initial dimensions for SSR |

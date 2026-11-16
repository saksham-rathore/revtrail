# Revtrail dashboard design

## 1. Principles

- Calm, data first layouts keep attention on traffic and revenue.
- Use colour to communicate state, series, and interaction.
- Support both light and dark themes with the same hierarchy and contrast.

## 2. Tokens

| Name                 | Light     | Dark      | Use                  |
| -------------------- | --------- | --------- | -------------------- |
| `--background`       | `#fafafa` | `#171717` | Page canvas          |
| `--sidebar`          | `#fff`    | `#171717` | Sidebar surface      |
| `--card`             | `#f4f4f5` | `#202020` | Outer cards          |
| `--card-inner`       | `#fff`    | `#171717` | Nested surfaces      |
| `--card-border`      | `#e7e7e9` | `#2a2a2a` | Dividers and borders |
| `--foreground`       | `#0a0a0a` | `#f5f5f5` | Primary text         |
| `--muted-foreground` | `#6b6b70` | `#aaa`    | Secondary text       |
| `--faint`            | `#929298` | `#999`    | Tertiary text        |
| `--accent`           | `#2563eb` | `#3b82f6` | Links and focus      |
| `--success`          | `#15803d` | `#00d890` | Positive state       |
| `--danger`           | `#dc2626` | `#ff5964` | Negative state       |
| `--bar-pages`        | `#dce6f5` | `#293a4e` | Page series          |
| `--bar-sources`      | `#f3e1db` | `#402c2a` | Source series        |
| `--bar-events`       | `#ddf0e5` | `#1f3a2e` | Event series         |
| `--bar-neutral`      | `#eeeeef` | `#303030` | Neutral series       |
| `--chart-line`       | `#2563eb` | `#3b82f6` | Chart line           |
| `--marker-money`     | `#16a34a` | `#00d89b` | Revenue marker ring  |
| `--marker-now`       | `#8b5cf6` | `#9f7aea` | Current time marker  |
| `--surface-hover`    | `#eeeeef` | `#242424` | Hover rows           |
| `--surface-selected` | `#e7e7e9` | `#333`    | Selected controls    |
| `--ring`             | `#2563eb` | `#3b82f6` | Focus ring           |

## 3. Layout

Sidebar width is 256px and 64px collapsed. Content max width is 1240px. Page padding is 24px desktop and 16px mobile. Grid gaps are 16px. Outer card radius is 16px, inner card radius 12px. Rows are 40px high with an 8px radius.

## 4. Typography

Use Inter. Page title: 18px/600. KPI value: 32px/500, tabular. Card title: 14px/600. Row text: 14px/500. Labels: 12px/500, muted. Numbers always use `font-variant-numeric: tabular-nums`.

## 5. Components

Exports from `components/dashboard/ui/index.ts`:

- `PageHeader`: page title, status, and actions; props `title`, `status`, `actions`.
- `Card`: outer or inner surface; props `variant`, `className`, optional `heading`, `tabs`, `columns`, `actions`, and section attributes.
- `Panel`: shared outer/inner dashboard panel; `variant` selects the established `data`, `realtime`, or `overview` layout. Supports a title, tabs, columns, actions, body, footer, and entrance order.
- `BarList`: ranked rows with icon slots, one or more numeric cells, responsive column hiding, links, selected state, animated fills, and optional bottom fade/details action. Visual variants are `pages`, `sources`, `events`, `neutral`, and `money`; `layout` selects the established `data`, `realtime`, or `overview` row structure.
- `KpiRow` and `KpiCard`: shared KPI layout and cards, with an interactive Overview variant.
- `SectionGrid`: responsive section layout; prop `children`.
- `EmptyState`: empty content with an optional icon and action; props `title`, `children`, `action`.
- `Skeleton`: loading placeholder; prop `className`.
- `Badge`: compact state label; props `children`, `tone` (`neutral`, `success`, `danger`, `accent`) and optional `size`.
- `Tag`: alias of `Badge` for category labels.
- `IconButton`: icon-only action with accessible name; props `label`, `children`, button attributes.
- `DataTable`: table frame with accessible name; props `children`, `label`.
- `PillTabs`: compact tab selection; props `label`, `tabs`, `value`, `onChange`, optional `variant`.
- `LinkTabs`: URL-driven pill tabs; props `label`, `tabs`, `current`.
- `DetailsDialog` / `ModalDialog`: centred native dialog with Escape and backdrop dismissal.
- Settings forms: `Section`, `Field`, `Input`, `Select`, `Button`, `ButtonLink`, `Notice`, `Rows`, and `Row`.
- `CopyButton`, `CopyField`, `CodeTabs`, `ToastProvider`, `useToast`, and `AnchorNav`.
- `MetricInfo`: explanatory tooltip beside a metric; props `id`, `definition`.
- `SourceIcon`: source brand or fallback mark; props `source` and optional size settings.

## 6. Motion

Use 150–400ms durations and `cubic-bezier(0.22,1,0.36,1)` easing. Stagger items by 40ms. Use number-flow for changing numbers, grow bars from zero, and crossfade tab content over 150ms. Respect `prefers-reduced-motion`.

## 7. Do / Don't

- Do keep the chart and its summary easy to scan.
- Do reserve bright colour for meaning or interaction.
- Do keep text contrast readable in both themes.
- Do use tabular numerals for data.
- Don't use colour as the only state cue.
- Don't add decorative gradients to data surfaces.
- Don't crowd cards with unnecessary labels.
- Don't animate when reduced motion is requested.

## 8. How to verify

Capture screenshots in both themes at 1440×900 and 390×844. Check the Overview, navigation, chart, labels, and empty/loading states in each theme.

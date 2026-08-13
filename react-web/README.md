# Retail Ledger — React Dashboard

A fast, interactive rewrite of the Retail Store Executive Dashboard built with
**React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts**. It fetches
2,000 retail transactions **live from a Google Sheet** and renders KPI cards,
charts, filters, and a searchable data table — all without a backend.

## Features

- **Live data** — pulls a CSV from the public Google Sheet's `gviz/tq`
  endpoint on load, with Off / 5m auto-refresh and a manual Sync button.
  Shows a clear error if the sheet is empty or unreachable.
- **Global filters** — date range, Location, StoreID, Product Category,
  Payment Method; every chart and KPI reacts. Active filter count is shown in
  the top bar.
- **KPI cards** — Total Revenue, Transactions, Units Sold, Avg Transaction,
  Avg Basket Size with deltas vs the preceding equal-length period and animated
  count-up values.
- **Charts** — monthly revenue trend (grouped by Location or Product), revenue
  by product category, payment-method donut, store performance matrix, and a
  Time-of-Day × Day-of-Week volume heatmap.
- **Data table** — searchable, sortable, with CSV export.
- **Themes** — a single theme menu in the top bar offers **Light**, **Dark**,
  **Glass** (liquid-glass translucency), and **Dark glass**. Charts re-theme via
  CSS variables; choices persist in `localStorage` and default to your system
  color scheme.

## Getting started

```bash
npm install
npm run dev      # start dev server → http://localhost:5173
npm run build    # type-check + production build (output: dist/)
npm run preview  # serve the production build locally
npm run lint     # oxlint
```

Requires Node 20+.

## Data source

The app reads the sheet with ID `1lMlVukBtgsWiUa9FLA2Mzg7v7gALKFlHYWmMrpMowHI`
(live, shared "anyone with the link"). To switch sheets, change `SHEET_ID` in
`src/lib/data.ts`.

## Structure

```
src/
├── App.tsx                # Layout, filter state, theme/glass state, wiring
├── components/
│   ├── Topbar.tsx         # Header: title, sync/refresh, theme dropdown, live pill
│   ├── Sidebar.tsx        # Global filters + auto-refresh control
│   ├── Section.tsx        # Section wrapper (title + header actions)
│   ├── KpiGrid.tsx        # KPI cards with deltas + count-up
│   ├── DataTable.tsx      # Searchable/sortable table with CSV export
│   └── charts/            # Recharts: RevenueTrend, CategoryBar, PaymentDonut,
│                          #   StorePerformance, VolumeHeatmap, chartTheme
├── hooks/
│   ├── useRetailData.ts   # Sheet fetch + polling + filter/metric derivation
│   └── useCountUp.ts      # Animated number hook
├── lib/
│   ├── data.ts            # CSV parsing, rows, filters, metrics
│   └── format.ts          # Number/date/currency formatters
└── index.css              # Tailwind v4 tokens, dark mode, liquid-glass styles
```

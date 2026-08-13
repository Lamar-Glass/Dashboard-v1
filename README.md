# Dashboard-v1 — Retail Store Executive Dashboard

An interactive, executive-ready dashboard built on **2,000 retail transactions**
(Jan 2023 – Jun 2025) across locations, stores, products, and payment channels.
Data is pulled **live from a Google Sheet** — no API keys required — and the
dashboard auto-refreshes.

This repo contains **two implementations** of the same dashboard:

| App | Stack | Folder |
| --- | --- | --- |
| **React** | React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts | [`react-web/`](react-web/) |
| **Streamlit** | Streamlit + Plotly + pandas | root (`app.py`) |

## Project structure

```
Dashboard-v1/
├── app.py            # Streamlit entry point (layout, sidebar filters, auto-refresh)
├── components.py     # Plotly chart builders + KPI card HTML renderer
├── data_loader.py    # Google Sheets / Excel loading, validation, derivations, filtering
├── requirements.txt  # Python dependencies
├── .streamlit/       # Streamlit theme configuration
├── Retail-Store-Transactions.xlsx  # Local fallback copy of the dataset
└── react-web/        # React rewrite (see its own README)
    ├── src/
    │   ├── App.tsx               # Layout, filters, theme/glass state, wiring
    │   ├── components/           # Topbar, Sidebar, Section, KpiGrid, DataTable, charts
    │   ├── hooks/                # useRetailData (fetch/poll), useCountUp
    │   └── lib/                  # data layer + formatters
    └── public/                   # static assets
```

## Data source & live updates

- Both apps read the **live Google Sheet** as the source of truth:
  `https://docs.google.com/spreadsheets/d/1lMlVukBtgsWiUa9FLA2Mzg7v7gALKFlHYWmMrpMowHI`
  (shared with "anyone with the link can view").
- The **React app** fetches a CSV via the sheet's `gviz/tq` endpoint. If the
  sheet returns an empty response it shows a clear error instead of silently
  failing.
- The **Streamlit app** falls back to the bundled
  `Retail-Store-Transactions.xlsx` when the sheet is unreachable, and shows a
  badge in the sidebar.
- **Auto-refresh**: the React app offers Off / 5m polling plus a manual Sync
  button and a "synced …" timestamp; the Streamlit app offers Off / 1m / 5m /
  15m / 30m / 1h via `streamlit-autorefresh` plus a manual refresh button.
- To point the apps at a different sheet, change `SHEET_ID` in
  `react-web/src/lib/data.ts` (React) or `data_loader.py` (Streamlit). The
  sheet must be shared with "anyone with the link can view".

## What's inside

- **Global filters** — date range, Location, StoreID, Product Category, Payment
  Method (multi-select, applied to every chart and KPI).
- **KPI cards** — Total Revenue, Total Transactions, Total Units Sold, Avg
  Transaction Value, Avg Basket Size — with deltas vs the preceding equal-length
  period.
- **Core charts** — monthly revenue trend (group by Location / Product), revenue
  by product category, payment-method donut.
- **Operational deep-dive** — store performance matrix (by Location or
  StoreID), transaction-volume heatmap (Time of Day × Day of Week), and a
  searchable raw data table with CSV export.
- **Themes (React app)** — a single theme menu in the top bar offers Light,
  Dark, Glass (liquid-glass translucency), and Dark glass; choices persist in
  `localStorage`.

## Run locally

### React app

```bash
cd react-web
npm install
npm run dev        # → http://localhost:5173
npm run build      # type-check + production build
npm run lint       # oxlint
```

### Streamlit app

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run app.py             # → http://localhost:8501
```

## Deploy

- **React** — `npm run build` produces a static site in `react-web/dist/` that
  deploys to any static host (Vercel, Netlify, GitHub Pages, …).
- **Streamlit** — a single-folder app; push to GitHub and point
  [Streamlit Community Cloud](https://streamlit.io/cloud) at `app.py`, or run in
  Docker (`python:3.12-slim`, `streamlit run app.py --server.port 8501
  --server.address 0.0.0.0`).

## Notes

- `TotalPrice = Quantity × UnitPrice` was validated; some rows differ only by
  floating-point rounding (~1e-13), which is expected for float math.
- Date fields are derived into `Year`, `Month`, `YearMonth`, and `Quarter` for
  time-series grouping.

"""Retail Store Executive Dashboard - Streamlit entry point.

Theme: "The Retail Ledger" — a store-owner's ledger / annual-report aesthetic.
Warm paper background, hairline ink rules, Fraunces serif headlines, and
IBM Plex Mono tabular figures for every number. KPI cards are styled as
receipt stubs and the masthead carries a register-tape period block.

Layout:
  - Sidebar : global filters (date range, location, store, product, payment).
  - Row 1   : five KPI ledger stubs with prior-period deltas.
  - Row 2   : monthly revenue trend (+ group-by toggle) & category bar & payment donut.
  - Row 3   : store performance matrix & time-of-day x day-of-week heatmap.
  - Row 4   : searchable raw-data table with CSV export.

Run locally:  streamlit run app.py
"""

from __future__ import annotations

from datetime import date, datetime

import pandas as pd
import streamlit as st

import components as comp
import data_loader as dl
from streamlit_autorefresh import st_autorefresh

# Auto-refresh options: label -> seconds (0 disables auto-refresh).
REFRESH_OPTIONS = {
    "Off": 0,
    "1 min": 60,
    "5 min": 300,
    "15 min": 900,
    "30 min": 1800,
    "1 hr": 3600,
}

st.set_page_config(
    page_title="The Retail Ledger — Executive Dashboard",
    page_icon="🧾",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ---------------------------------------------------------------------------
# Theme
# ---------------------------------------------------------------------------

st.markdown(
    """
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&family=Archivo:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

      :root {
        --paper: #F6F2E9;
        --panel: #FCFAF4;
        --panel-2: #EFE9DC;
        --ink: #211B13;
        --ink-2: #6E6455;
        --rule: #E3DAC8;
        --pine: #22443A;
        --brass: #A98A4F;
        --oxblood: #7C3B2E;
      }

      /* Page canvas: warm paper with a thin ledger-gradient top rule */
      .stApp {
        background: var(--paper);
        color: var(--ink);
        border-top: 3px solid transparent;
        border-image: linear-gradient(90deg, var(--pine), var(--brass) 55%, var(--oxblood)) 1;
      }
      [data-testid="stHeader"] { background: rgba(246,242,233,0.92); }
      [data-testid="stSidebar"] { background: var(--panel-2); border-right: 1px solid var(--rule); }
      .block-container { padding-top: 1.6rem; padding-bottom: 4rem; }

      /* Global font defaults */
      html, body, [class*="st-"], input, textarea, select, [data-testid="stWidgetLabel"] {
        font-family: 'Archivo', sans-serif;
      }

      /* Masthead */
      .masthead {
        display: flex; justify-content: space-between; align-items: flex-end;
        gap: 24px; flex-wrap: wrap; padding: 4px 0 2px;
      }
      .eyebrow {
        font-family: 'IBM Plex Mono', monospace; font-size: 11px;
        letter-spacing: .18em; text-transform: uppercase; color: var(--ink-2);
      }
      .masthead .title {
        font-family: 'Fraunces', serif; font-weight: 500; font-size: 36px;
        line-height: 1.04; letter-spacing: -.01em; color: var(--ink); margin-top: 8px;
      }
      .receipt {
        border: 1px solid var(--rule); background: var(--panel); border-radius: 4px;
        padding: 10px 14px; min-width: 260px;
        font-family: 'IBM Plex Mono', monospace; font-size: 10.5px;
        letter-spacing: .1em; text-transform: uppercase; color: var(--ink-2);
        line-height: 1.75;
      }
      .receipt b {
        display: block; color: var(--ink); font-size: 13px; font-weight: 600;
        letter-spacing: .02em; font-variant-numeric: tabular-nums;
      }
      .receipt .lead { color: var(--pine); }

      /* Section headers: mono eyebrow over serif headline */
      .section-head { margin: 26px 0 4px; padding-top: 18px; border-top: 1px solid var(--rule); }
      .section-eyebrow {
        font-family: 'IBM Plex Mono', monospace; font-size: 10px;
        letter-spacing: .2em; text-transform: uppercase; color: var(--brass);
      }
      .section-title {
        font-family: 'Fraunces', serif; font-size: 21px; font-weight: 500;
        color: var(--ink); margin-top: 4px;
      }
      .section-head + [data-testid="stHorizontalBlock"] { margin-top: 10px; }

      /* KPI ledger stubs */
      .kpi-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
        gap: 16px; margin: 22px 0 6px;
      }
      .kpi-card {
        background: var(--panel);
        border: 1px solid var(--rule);
        border-top: 3px solid var(--pine);
        border-radius: 3px;
        padding: 13px 16px 15px;
        position: relative;
        box-shadow: 0 1px 0 rgba(33,27,19,0.04);
        animation: rise .5s ease both;
      }
      .kpi-card:nth-child(2) { animation-delay: .05s; }
      .kpi-card:nth-child(3) { animation-delay: .1s; }
      .kpi-card:nth-child(4) { animation-delay: .15s; }
      .kpi-card:nth-child(5) { animation-delay: .2s; }
      .kpi-card::before {
        content: ""; position: absolute; top: -8px; left: 20px;
        width: 10px; height: 10px; background: var(--paper);
        border: 1px solid var(--rule); border-radius: 50%;
      }
      .kpi-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 18px rgba(33,27,19,0.09);
        transition: transform .18s ease, box-shadow .18s ease;
      }
      .kpi-label {
        font-family: 'IBM Plex Mono', monospace; font-size: 10px;
        letter-spacing: .15em; text-transform: uppercase; color: var(--ink-2);
      }
      .kpi-value {
        font-family: 'IBM Plex Mono', monospace; font-weight: 600; font-size: 25px;
        color: var(--ink); margin-top: 6px; font-variant-numeric: tabular-nums;
      }
      .kpi-delta { font-family: 'IBM Plex Mono', monospace; font-size: 11px; letter-spacing: .02em; margin-top: 8px; }
      .kpi-delta.up { color: var(--pine); }
      .kpi-delta.down { color: var(--oxblood); }

      /* Sidebar widgets */
      [data-testid="stSidebar"] h1 { font-family: 'Fraunces', serif; font-weight: 600; color: var(--ink); }
      [data-testid="stSidebar"] label { color: var(--ink-2) !important; font-size: 12px; }
      [data-testid="stSidebar"] .stExpander {
        border: 1px solid var(--rule); background: var(--panel);
        border-radius: 4px; color: var(--ink-2);
      }
      [data-testid="stMultiSelect"] [data-baseweb="tag"] {
        background: var(--panel) !important; color: var(--ink) !important;
        border: 1px solid var(--rule) !important; border-radius: 3px !important;
      }
      [data-testid="stMultiSelect"] [data-baseweb="tag"] span { color: var(--ink) !important; }
      [data-testid="stDateInput"] input, [data-testid="stTextInput"] input {
        font-family: 'IBM Plex Mono', monospace; color: var(--ink);
      }

      /* Captions & misc text */
      [data-testid="stCaptionContainer"] { color: var(--ink-2); }
      #MainMenu { visibility: hidden; }
      footer { visibility: hidden; }

      @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
      @media (prefers-reduced-motion: reduce) {
        * { transition: none !important; animation: none !important; }
      }
    </style>
    """,
    unsafe_allow_html=True,
)


# ---------------------------------------------------------------------------
# Sidebar part 1 — data refresh (defines the interval used by the cache below)
# ---------------------------------------------------------------------------

with st.sidebar:
    st.title("The Retail Ledger")

    refresh_label = st.selectbox(
        "Auto-refresh",
        list(REFRESH_OPTIONS),
        index=1,  # default: 1 min
        key="refresh",
    )
    refresh_secs = REFRESH_OPTIONS[refresh_label]


# ---------------------------------------------------------------------------
# Data (live Google Sheets source, cached with a TTL)
# ---------------------------------------------------------------------------

@st.cache_data(
    show_spinner="Balancing the ledger…",
    ttl=refresh_secs if refresh_secs else None,
)
def load_cached(refresh_label: str) -> tuple[pd.DataFrame, dict, str, datetime]:
    """Load + validate the dataset; cached for the selected refresh interval.

    The returned ``fetched_at`` timestamp travels with the cached payload, so
    the "last updated" badge reflects the actual most-recent fetch — not the
    last app rerun. ``ttl=None`` (auto-refresh Off) keeps the data until the
    user hits "Refresh now", which clears the cache explicitly.
    """
    df, source, fetched_at = dl.load_data(source="sheets")
    check = dl.validate_totals(df)
    return df, check, source, fetched_at


with st.sidebar:
    if st.button("Refresh now", width="stretch", key="refresh_now"):
        load_cached.clear()
        st.rerun()

    st.caption(
        "Polls the Google Sheet on the selected interval. "
        "The data source is live."
    )


df, check, data_source, fetched_at = load_cached(refresh_label)
DATA_MIN = df["Date"].min()
DATA_MAX = df["Date"].max()

# Force a full rerun every interval so the cache TTL is re-checked and fresh
# data is picked up without the user touching anything.
if refresh_secs:
    st_autorefresh(interval=refresh_secs * 1000, key="ledger_autorefresh")


# ---------------------------------------------------------------------------
# Sidebar part 2 — global filters
# ---------------------------------------------------------------------------

with st.sidebar:
    st.divider()

    start_default, end_default = DATA_MIN.date(), DATA_MAX.date()

    date_range = st.date_input(
        "Date Range",
        value=(start_default, end_default),
        min_value=start_default,
        max_value=end_default,
        key="date_range",
    )

    locations = st.multiselect("Location", dl.LOCATIONS, default=dl.LOCATIONS, key="locations")
    store_ids = st.multiselect("Store ID", dl.STORE_IDS, default=dl.STORE_IDS, key="store_ids")
    products = st.multiselect("Product Category", dl.PRODUCTS, default=dl.PRODUCTS, key="products")
    payments = st.multiselect("Payment Method", dl.PAYMENTS, default=dl.PAYMENTS, key="payments")

    if st.button("Reset all filters", width="stretch"):
        for key in ("date_range", "locations", "store_ids", "products", "payments"):
            st.session_state.pop(key, None)
        st.rerun()

    with st.expander("Data quality check"):
        status_class = "ok" if check["valid"] else "warn"
        explanation = (
            "All differences are within floating-point precision, "
            "confirming TotalPrice = Quantity × UnitPrice."
            if check["valid"]
            else "Discrepancies found outside float tolerance."
        )
        st.markdown(
            f"Rows: <b>{check['rows']:,}</b> · Records where "
            f"<code>TotalPrice ≠ Quantity × UnitPrice</code>: "
            f"<b class='{status_class}'>{check['mismatches']}</b><br>"
            f"Full-period revenue: <b>${check['total_revenue']:,.2f}</b><br>"
            f"<span style='color:#6E6455'>{explanation}</span>",
            unsafe_allow_html=True,
        )

    source_label = "Google Sheets" if data_source == "sheets" else "Local Excel (fallback)"
    st.caption(
        f"Source: <b>{source_label}</b><br>"
        f"Updated: {fetched_at.strftime('%b %d, %Y %H:%M')} · "
        f"{len(df):,} records",
        unsafe_allow_html=True,
    )

# Normalise the date input (single date selection returns a bare date).
if isinstance(date_range, (tuple, list)):
    start, end = date_range[0], date_range[1]
else:
    start = end = date_range

filters = {
    "start": pd.Timestamp(start),
    "end": pd.Timestamp(end),
    "locations": locations,
    "store_ids": store_ids,
    "products": products,
    "payments": payments,
}

filtered = dl.apply_filters(df, **filters)


# ---------------------------------------------------------------------------
# Masthead + KPI row
# ---------------------------------------------------------------------------

metrics = dl.compute_metrics(filtered)
prior, n_days = dl.prior_period_metrics(
    df,
    pd.Timestamp(start),
    pd.Timestamp(end),
    {k: v for k, v in filters.items() if k not in ("start", "end")},
)

st.markdown(
    f"""
    <div class="masthead">
      <div>
        <div class="eyebrow">Retail Operations · Executive Report</div>
        <div class="title">The Retail Ledger</div>
      </div>
      <div class="receipt">
        Period
        <b>{start.strftime('%b %d, %Y')} → {end.strftime('%b %d, %Y')}</b>
        Records <b class="lead">{len(filtered):,} of {len(df):,}</b>
        Issued <b>{date.today().strftime('%b %d, %Y')}</b>
      </div>
    </div>
    """,
    unsafe_allow_html=True,
)

st.markdown(comp.metric_cards_html(metrics, prior, n_days), unsafe_allow_html=True)

if filtered.empty:
    st.warning("No records match the selected filters. Adjust or reset the sidebar.")
    st.stop()

# ---------------------------------------------------------------------------
# Row 2 - Core business performance
# ---------------------------------------------------------------------------

comp.section_header("Performance · Trends", "Monthly revenue trend")

toggle_col, trend_col = st.columns([1, 5])
with toggle_col:
    group_by = st.radio(
        "Group by",
        ["Location", "Product Category"],
        horizontal=False,
        label_visibility="collapsed",
        key="trend_group",
    )
with trend_col:
    st.plotly_chart(
        comp.monthly_revenue_trend(filtered, group_by),
        width="stretch",
        config={"displayModeBar": False},
    )

cat_col, pay_col = st.columns(2)

with cat_col:
    comp.section_header("Product mix", "Revenue by product category")
    st.plotly_chart(
        comp.revenue_by_category(filtered),
        width="stretch",
        config={"displayModeBar": False},
    )

with pay_col:
    comp.section_header("Channels", "Payment method distribution")
    st.plotly_chart(
        comp.payment_donut(filtered),
        width="stretch",
        config={"displayModeBar": False},
    )

# ---------------------------------------------------------------------------
# Row 3 - Operational deep-dive
# ---------------------------------------------------------------------------

store_col, heat_col = st.columns(2)

with store_col:
    comp.section_header("Store network", "Store performance matrix")
    dim = st.radio(
        "Breakdown by",
        ["Location", "Store ID"],
        horizontal=True,
        label_visibility="collapsed",
        key="store_dim",
    )
    dimension = "Location" if dim == "Location" else "StoreID"
    st.plotly_chart(
        comp.store_performance(filtered, dimension),
        width="stretch",
        config={"displayModeBar": False},
    )

with heat_col:
    comp.section_header("Operating windows", "Time of day × day of week")
    st.plotly_chart(
        comp.shopping_heatmap(filtered),
        width="stretch",
        config={"displayModeBar": False},
    )

# ---------------------------------------------------------------------------
# Row 4 - Raw data (search + export)
# ---------------------------------------------------------------------------

comp.section_header("Transaction ledger", "Raw data")

search_col, export_col = st.columns([3, 1])
with search_col:
    query = st.text_input(
        "Search transactions",
        placeholder="e.g. TX300001, Laptop, Noah, Store A…",
        label_visibility="collapsed",
    )
with export_col:
    csv = filtered.to_csv(index=False).encode("utf-8")
    st.download_button(
        "Export filtered CSV",
        data=csv,
        file_name="retail_transactions_filtered.csv",
        mime="text/csv",
        width="stretch",
    )

view = filtered
if query.strip():
    text_grid = filtered.astype(str)
    mask = text_grid.apply(
        lambda col: col.str.contains(query.strip(), case=False, regex=False)
    ).any(axis=1)
    view = filtered.loc[mask]

st.caption(f"Showing {len(view):,} of {len(filtered):,} filtered rows")
st.dataframe(
    view,
    width="stretch",
    height=420,
    hide_index=True,
    column_config={
        "Date": st.column_config.DateColumn("Date", format="YYYY-MM-DD"),
        "Quantity": st.column_config.NumberColumn("Quantity", format="%d"),
        "UnitPrice": st.column_config.NumberColumn("Unit Price ($)", format="$%.2f"),
        "TotalPrice": st.column_config.NumberColumn("Total Price ($)", format="$%.2f"),
    },
)

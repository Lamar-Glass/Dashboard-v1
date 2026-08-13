"""Plotly chart builders, the HTML KPI-card renderer, and section headers.

All figures share one visual language — the "Retail Ledger" theme: warm paper
background, hairline ink rules, editorial desaturated series colours, and
tabular figures. Section titles carry an eyebrow label (see ``section_header``)
so the grouping of each chart is encoded, not decorated.
"""

from __future__ import annotations

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from data_loader import DAY_OF_WEEK, TIME_OF_DAY

# Editorial palette — desaturated, "annual report" tones (no electric neons).
CATEGORY_COLORS = [
    "#22443A",  # pine
    "#A98A4F",  # brass
    "#7C3B2E",  # oxblood
    "#5A6E8C",  # slate blue
    "#6E4A5E",  # plum
    "#6B7A5E",  # sage
    "#8A5A34",  # umber
    "#3F5B52",  # dark sage
    "#9A6A55",  # clay
    "#4E5B4E",  # olive
]

# Ledger-ink tokens shared with the CSS in app.py.
INK = "#211B13"
INK_2 = "#6E6455"
RULE = "#E3DAC8"
PAPER = "#F6F2E9"
PANEL = "#FCFAF4"

# Accent per KPI card (rendered as the 3px top bar of each ledger stub).
KPI_ACCENTS = {
    "revenue": "#22443A",      # pine
    "transactions": "#A98A4F", # brass
    "units": "#5A6E8C",        # slate blue
    "avg_transaction": "#7C3B2E",  # oxblood
    "avg_basket": "#6E4A5E",   # plum
}


def section_header(eyebrow: str, title: str) -> None:
    """Emit a section title: mono eyebrow over a serif headline."""
    st.markdown(
        f'<div class="section-head">'
        f'<div class="section-eyebrow">{eyebrow}</div>'
        f'<div class="section-title">{title}</div>'
        f"</div>",
        unsafe_allow_html=True,
    )


def _style_layout(fig: go.Figure, height: int = 380) -> go.Figure:
    """Apply the shared ledger theme to any figure.

    The figure is styled as a self-contained "panel": paper background with a
    hairline ink border drawn at the paper edge. This keeps the look consistent
    across Streamlit versions without relying on container CSS hooks.
    """
    fig.add_shape(
        type="rect", xref="paper", yref="paper",
        x0=0, y0=0, x1=1, y1=1,
        line=dict(color=RULE, width=1),
        layer="below",
    )
    fig.update_layout(
        template="plotly_white",
        paper_bgcolor=PANEL,
        plot_bgcolor="rgba(0,0,0,0)",
        height=height,
        margin=dict(l=10, r=10, t=24, b=10),
        font=dict(family="IBM Plex Mono, ui-monospace, monospace",
                  color=INK_2, size=11),
        hoverlabel=dict(bgcolor=PANEL, bordercolor=RULE,
                        font=dict(family="IBM Plex Mono, monospace",
                                  color=INK, size=11)),
        legend=dict(bgcolor="rgba(0,0,0,0)", orientation="h",
                    yanchor="bottom", y=1.02, x=0,
                    font=dict(family="Archivo, sans-serif", color=INK, size=11)),
    )
    fig.update_xaxes(gridcolor=RULE, zerolinecolor=RULE, tickcolor=RULE)
    fig.update_yaxes(gridcolor=RULE, zerolinecolor=RULE, tickcolor=RULE)
    return fig


def monthly_revenue_trend(df: pd.DataFrame, group_by: str) -> go.Figure:
    """Line chart of revenue over ``YearMonth``, grouped by Location or Product."""
    group_col = "Location" if group_by == "Location" else "Product"

    grouped = (
        df.groupby(["YearMonth", group_col], observed=True)["TotalPrice"]
        .sum()
        .reset_index()
    )
    pivot = (
        grouped.pivot(index="YearMonth", columns=group_col, values="TotalPrice")
        .fillna(0)
        .sort_index()
    )

    fig = go.Figure()
    for i, series in enumerate(pivot.columns):
        fig.add_trace(
            go.Scatter(
                x=pivot.index,
                y=pivot[series],
                mode="lines+markers",
                name=str(series),
                line=dict(width=2, color=CATEGORY_COLORS[i % len(CATEGORY_COLORS)]),
                marker=dict(size=5, color=CATEGORY_COLORS[i % len(CATEGORY_COLORS)]),
                hovertemplate="%{x}<br>Revenue: $%{y:,.0f}<extra></extra>",
            )
        )
    fig.update_layout(
        xaxis_title="Year-Month",
        yaxis_title="Revenue ($)",
        legend_title_text="",
    )
    fig.update_yaxes(tickformat=",.0f")
    return _style_layout(fig)


def revenue_by_category(df: pd.DataFrame) -> go.Figure:
    """Horizontal bar of revenue per product, sorted descending.

    The leading category is highlighted in brass — a single, restrained accent.
    """
    grouped = (
        df.groupby("Product", observed=True)
        .agg(revenue=("TotalPrice", "sum"), units=("Quantity", "sum"))
        .reset_index()
        .sort_values("revenue", ascending=True)
    )

    colors = [
        "#A98A4F" if i == len(grouped) - 1 else "#22443A"
        for i in range(len(grouped))
    ]

    fig = go.Figure(
        go.Bar(
            x=grouped["revenue"],
            y=grouped["Product"].astype(str),
            orientation="h",
            marker=dict(color=colors, opacity=0.92,
                        line=dict(color=PANEL, width=1)),
            customdata=grouped["units"],
            hovertemplate="Product: %{y}<br>Revenue: $%{x:,.0f}"
                          "<br>Units sold: %{customdata:,.0f}<extra></extra>",
        )
    )
    fig.update_layout(xaxis_title="Revenue ($)", yaxis_title="")
    fig.update_xaxes(tickformat=",.0f")
    return _style_layout(fig)


def payment_donut(df: pd.DataFrame) -> go.Figure:
    """Donut chart of revenue share across payment channels."""
    grouped = (
        df.groupby("PaymentType", observed=True)
        .agg(revenue=("TotalPrice", "sum"), count=("TransactionID", "count"))
        .reset_index()
        .sort_values("revenue", ascending=False)
    )
    labels = grouped["PaymentType"].astype(str)
    values = grouped["revenue"]
    colors = CATEGORY_COLORS[: len(labels)]

    fig = go.Figure(
        go.Pie(
            labels=labels,
            values=values,
            hole=0.55,
            sort=False,
            marker=dict(colors=colors, line=dict(color=PANEL, width=2)),
            textinfo="label+percent",
            textfont=dict(size=11, color=INK, family="IBM Plex Mono, monospace"),
            hovertemplate="%{label}<br>Revenue: $%{value:,.0f}"
                          "<br>Share: %{percent}<extra></extra>",
        )
    )
    fig.update_layout(showlegend=False)
    return _style_layout(fig, height=380)


def store_performance(df: pd.DataFrame, dimension: str) -> go.Figure:
    """Vertical bar chart of revenue per Location or StoreID."""
    grouped = (
        df.groupby(dimension, observed=True)
        .agg(revenue=("TotalPrice", "sum"),
             transactions=("TransactionID", "count"),
             units=("Quantity", "sum"))
        .reset_index()
        .sort_values("revenue", ascending=False)
    )
    labels = grouped[dimension].astype(str)
    colors = [
        CATEGORY_COLORS[i % len(CATEGORY_COLORS)] for i in range(len(labels))
    ]

    fig = go.Figure(
        go.Bar(
            x=labels,
            y=grouped["revenue"],
            marker=dict(color=colors, line=dict(color=PANEL, width=1)),
            customdata=grouped[["transactions", "units"]],
            hovertemplate="%{x}<br>Revenue: $%{y:,.0f}"
                          "<br>Transactions: %{customdata[0]:,}"
                          "<br>Units sold: %{customdata[1]:,}<extra></extra>",
        )
    )
    fig.update_layout(xaxis_title=dimension, yaxis_title="Revenue ($)")
    fig.update_yaxes(tickformat=",.0f")
    return _style_layout(fig)


def shopping_heatmap(df: pd.DataFrame) -> go.Figure:
    """Heatmap of transaction volume: TimeOfDay (rows) x DayOfWeek (cols)."""
    pivot = (
        df.pivot_table(
            index="TimeOfDay",
            columns="DayOfWeek",
            values="TransactionID",
            aggfunc="count",
            observed=True,
        )
        .reindex(index=TIME_OF_DAY, columns=DAY_OF_WEEK)
        .fillna(0)
    )

    fig = go.Figure(
        go.Heatmap(
            x=[str(c) for c in pivot.columns],
            y=[str(r) for r in pivot.index],
            z=pivot.values,
            text=pivot.values.astype(int),
            texttemplate="%{text}",
            textfont=dict(size=11, color=INK),
            colorscale=[
                [0.0, "#DDE3D2"],
                [0.55, "#6E9B83"],
                [1.0, "#2F5B49"],
            ],
            showscale=False,
            hovertemplate="%{y} / %{x}<br>Transactions: %{text}<extra></extra>",
        )
    )
    fig.update_layout(xaxis_title="", yaxis_title="")
    return _style_layout(fig, height=380)


# ---------------------------------------------------------------------------
# KPI cards (rendered as ledger stubs)
# ---------------------------------------------------------------------------

def _money(value: float, compact: bool = False) -> str:
    """Format a dollar amount for KPI display."""
    if compact and abs(value) >= 1_000_000:
        return f"${value / 1_000_000:,.2f}M"
    return f"${value:,.0f}"


def metric_cards_html(metrics: dict, prior: dict | None, n_days: int | None) -> str:
    """Build the HTML for the five KPI ledger stubs, with prior-period deltas.

    ``prior`` is the metrics dict for the comparison window (see
    ``data_loader.prior_period_metrics``); ``None`` means "no history" and
    hides the delta line entirely.
    """
    specs = [
        ("Total Revenue", _money(metrics["revenue"]), "revenue"),
        ("Total Transactions", f"{metrics['transactions']:,}", "transactions"),
        ("Total Units Sold", f"{metrics['units']:,}", "units"),
        ("Avg Transaction Value", _money(metrics["avg_transaction"], compact=True),
         "avg_transaction"),
        ("Avg Basket Size", f"{metrics['avg_basket']:.2f} items", "avg_basket"),
    ]

    cards = []
    for label, value, key in specs:
        delta_html = ""
        if prior is not None and n_days:
            prev_val = prior[key]
            if prev_val:
                pct = (metrics[key] - prev_val) / prev_val * 100
                arrow = "▲" if pct >= 0 else "▼"
                cls = "up" if pct >= 0 else "down"
                delta_html = (
                    f'<div class="kpi-delta {cls}">{arrow} {abs(pct):.1f}% '
                    f"vs prior {n_days}d</div>"
                )
        accent = KPI_ACCENTS[key]
        cards.append(
            f'<div class="kpi-card" style="border-top-color:{accent};">'
            f'<div class="kpi-label">{label}</div>'
            f'<div class="kpi-value">{value}</div>'
            f"{delta_html}</div>"
        )

    return f'<div class="kpi-grid">{"".join(cards)}</div>'

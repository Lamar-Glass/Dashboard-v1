"""Data loading and pre-processing layer for the Retail Store Dashboard.

Responsibilities:
  - Pull the live dataset from the Google Sheets source (public CSV export),
    falling back to the local Excel file when the sheet is unreachable.
  - Validate data quality (``TotalPrice == Quantity * UnitPrice``).
  - Derive calendar dimensions (Year, Month, Year-Month, Quarter).
  - Apply the global sidebar filters to the full dataset.
  - Compute KPI metrics and prior-period deltas for comparison.

Every chart and KPI card in the app consumes the DataFrames produced here.
"""

from __future__ import annotations

import io
from datetime import datetime
from typing import Dict, Optional, Tuple

import numpy as np
import pandas as pd
import requests

DATA_FILE = "Retail-Store-Transactions.xlsx"

# Live Google Sheets source (public read access via CSV export).
SHEET_ID = "1lMlVukBtgsWiUa9FLA2Mzg7v7gALKFlHYWmMrpMowHI"
SHEET_CSV_URL = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv"

# Canonical option ordering used across the whole app (sidebar, axes, legends).
LOCATIONS = ["Store A", "Store B", "Store C", "Store D"]
STORE_IDS = [f"S{i}" for i in range(1, 11)]
PRODUCTS = ["Monitor", "Phone", "Printer", "Chair", "Tablet", "Desk", "Laptop"]
PAYMENTS = ["Debit Card", "Credit Card", "Online", "Cash", "Gift Card"]
TIME_OF_DAY = ["Morning", "Afternoon", "Evening"]
DAY_OF_WEEK = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]

# Filter keys used both by the sidebar and by the filtering helpers.
FILTER_KEYS = ("start", "end", "locations", "store_ids", "products", "payments")


def fetch_from_sheets(url: str = SHEET_CSV_URL) -> pd.DataFrame:
    """Download the current contents of the Google Sheet as a DataFrame."""
    resp = requests.get(url, timeout=30)
    resp.raise_for_status()
    return pd.read_csv(io.StringIO(resp.text))


def load_data(source: str = "sheets") -> Tuple[pd.DataFrame, str, datetime]:
    """Load the dataset and return ``(df, source, fetched_at)``.

    ``source`` is ``"sheets"`` when the live Google Sheet was used and
    ``"local"`` when we fell back to the bundled Excel file.
    """
    if source == "sheets":
        try:
            df = fetch_from_sheets()
            used = "sheets"
        except Exception:
            df = pd.read_excel(DATA_FILE)
            used = "local"
    else:
        df = pd.read_excel(DATA_FILE)
        used = "local"

    fetched_at = datetime.now()

    # Normalise the date column to a proper datetime dtype (data has no time-of-day).
    df["Date"] = pd.to_datetime(df["Date"]).dt.normalize()

    # Derive calendar dimensions for time-series filtering / grouping.
    df["Year"] = df["Date"].dt.year
    df["Month"] = df["Date"].dt.month
    df["YearMonth"] = df["Date"].dt.strftime("%Y-%m")
    df["Quarter"] = df["Date"].dt.to_period("Q").astype(str)

    # Store categorical columns with a canonical order so plots render sensibly
    # (e.g. Morning -> Evening, Monday -> Sunday) regardless of first appearance.
    ordered = {
        "Location": LOCATIONS,
        "Product": PRODUCTS,
        "PaymentType": PAYMENTS,
        "TimeOfDay": TIME_OF_DAY,
        "DayOfWeek": DAY_OF_WEEK,
    }
    for col, order in ordered.items():
        df[col] = pd.Categorical(df[col], categories=order, ordered=True)

    return df, used, fetched_at


def validate_totals(df: pd.DataFrame) -> Dict[str, object]:
    """Verify ``TotalPrice = Quantity * UnitPrice`` within float precision.

    Returns a small report dict used for the sidebar data-quality note.
    """
    calc = df["Quantity"] * df["UnitPrice"]
    mismatches = int((~np.isclose(df["TotalPrice"], calc)).sum())
    return {
        "rows": int(len(df)),
        "mismatches": mismatches,
        "valid": mismatches == 0,
        "total_revenue": float(df["TotalPrice"].sum()),
    }


def apply_filters(df: pd.DataFrame, **filters) -> pd.DataFrame:
    """Apply the global sidebar filters to a DataFrame."""
    mask = (
        (df["Date"] >= pd.Timestamp(filters["start"]))
        & (df["Date"] <= pd.Timestamp(filters["end"]))
        & (df["Location"].isin(filters["locations"]))
        & (df["StoreID"].isin(filters["store_ids"]))
        & (df["Product"].isin(filters["products"]))
        & (df["PaymentType"].isin(filters["payments"]))
    )
    return df.loc[mask]


def compute_metrics(df: pd.DataFrame) -> Dict[str, float]:
    """Compute the five headline KPIs for a (possibly filtered) DataFrame."""
    revenue = float(df["TotalPrice"].sum())
    transactions = int(len(df))
    units = int(df["Quantity"].sum())
    return {
        "revenue": revenue,
        "transactions": transactions,
        "units": units,
        "avg_transaction": revenue / transactions if transactions else 0.0,
        "avg_basket": units / transactions if transactions else 0.0,
    }


def prior_period_metrics(
    df_full: pd.DataFrame,
    start: pd.Timestamp,
    end: pd.Timestamp,
    categorical_filters: Dict[str, list],
) -> Tuple[Optional[Dict[str, float]], Optional[int]]:
    """Compute the same KPIs for the window immediately preceding the selection.

    The comparison window has the same length (in days) as the selected range
    and sits directly before it. Returns ``(metrics, n_days)`` or
    ``(None, None)`` when there is not enough history on the dataset.
    """
    n_days = int((end - start).days) + 1
    prior_end = start - pd.Timedelta(days=1)
    prior_start = prior_end - pd.Timedelta(days=n_days - 1)

    if prior_start < df_full["Date"].min():
        return None, None

    filters = {
        "start": prior_start,
        "end": prior_end,
        **categorical_filters,
    }
    prior = apply_filters(df_full, **filters)
    return compute_metrics(prior), n_days

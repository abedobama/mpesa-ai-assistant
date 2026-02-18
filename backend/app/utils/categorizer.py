"""Transaction categorization utilities."""

from __future__ import annotations

import re


def categorize_transaction(
        transaction_type: str, description: str = "", recipient: str = ""
) -> str:
    """
    Categorize a transaction based on its type and description.

    Args:
        transaction_type: The type of transaction
        description: Transaction description
        recipient: Recipient or sender name

    Returns:
        Category string
    """
    type_lower = transaction_type.lower()
    desc_lower = description.lower()
    recip_lower = recipient.lower()

    combined = f"{type_lower} {desc_lower} {recip_lower}"

    if any(kw in combined for kw in ['airtime', 'bundles', 'safaricom']):
        return "Airtime & Bundles"

    if any(kw in combined for kw in ['till', 'buy goods', 'merchant']):
        return "Buy Goods (Till)"

    if any(kw in combined for kw in ['paybill', 'pay bill', 'business']):
        # Sub-categorize paybill
        if any(kw in combined for kw in ['kplc', 'kenya power', 'electricity', 'power']):
            return "Utilities - Electricity"
        if any(kw in combined for kw in ['water', 'nairobi water']):
            return "Utilities - Water"
        if any(kw in combined for kw in ['dstv', 'gotv', 'zuku', 'startimes', 'showmax']):
            return "Entertainment"
        if any(kw in combined for kw in ['school', 'university', 'college', 'fees', 'education']):
            return "Education"
        if any(kw in combined for kw in ['rent', 'landlord']):
            return "Rent"
        if any(kw in combined for kw in ['insurance', 'nhif', 'britam', 'jubilee']):
            return "Insurance"
        if any(kw in combined for kw in ['loan', 'tala', 'branch', 'fuliza', 'kcb-mpesa', 'mshwari']):
            return "Loans"
        return "Pay Bill"

    if any(kw in combined for kw in ['withdraw', 'agent withdraw', 'atm']):
        return "Withdrawals"

    if any(kw in combined for kw in ['deposit', 'agent deposit', 'cash in']):
        return "Deposits"

    if any(kw in combined for kw in ['receive', 'received']):
        return "Received"

    if any(kw in combined for kw in ['sent', 'send', 'transfer']):
        # Sub-categorize sends
        if any(kw in combined for kw in ['family', 'mum', 'dad', 'mother', 'father', 'sister', 'brother']):
            return "Family Support"
        return "Sent to People"

    return "Other"


def get_category_color(category: str) -> str:
    """
    Get a color code for a category (for charting).

    Args:
        category: Category name

    Returns:
        Hex color string
    """
    colors = {
        "Sent to People": "#FF6384",
        "Buy Goods (Till)": "#36A2EB",
        "Pay Bill": "#FFCE56",
        "Airtime & Bundles": "#4BC0C0",
        "Withdrawals": "#9966FF",
        "Deposits": "#00C853",
        "Received": "#2ECC71",
        "Utilities - Electricity": "#E74C3C",
        "Utilities - Water": "#3498DB",
        "Entertainment": "#9B59B6",
        "Education": "#F39C12",
        "Rent": "#1ABC9C",
        "Insurance": "#E67E22",
        "Loans": "#C0392B",
        "Family Support": "#D35400",
        "Other": "#95A5A6",
    }
    return colors.get(category, "#95A5A6")
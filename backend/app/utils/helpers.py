"""Helper utility functions."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Optional


def parse_amount(amount_str: str) -> float:
    """
    Parse an amount string to a float.

    Args:
        amount_str: String representation of amount (e.g., "KES 2,500.00")

    Returns:
        Float value of the amount
    """
    if not amount_str:
        return 0.0

    cleaned = re.sub(r'[^\d.,\-]', '', str(amount_str))
    cleaned = cleaned.replace(',', '')

    try:
        return float(cleaned)
    except (ValueError, TypeError):
        return 0.0


def parse_date(date_str: str) -> Optional[datetime]:
    """
    Parse various M-Pesa date formats.

    Args:
        date_str: Date string in various formats

    Returns:
        datetime object or None
    """
    formats = [
        "%d/%m/%Y %H:%M:%S",
        "%d/%m/%Y %H:%M",
        "%d-%m-%Y %H:%M:%S",
        "%d-%m-%Y %H:%M",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%d %b %Y %H:%M:%S",
        "%d %B %Y %H:%M:%S",
        "%d/%m/%y %H:%M:%S",
        "%d/%m/%Y",
        "%Y-%m-%d",
    ]

    date_str = date_str.strip()

    for fmt in formats:
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            continue

    return None


def format_currency(amount: float) -> str:
    """
    Format an amount as KES currency.

    Args:
        amount: Float amount

    Returns:
        Formatted currency string
    """
    if amount < 0:
        return f"-KES {abs(amount):,.2f}"
    return f"KES {amount:,.2f}"


def extract_phone_number(text: str) -> str:
    """
    Extract a Kenyan phone number from text.

    Args:
        text: Text potentially containing a phone number

    Returns:
        Phone number string or empty string
    """
    patterns = [
        r'(07\d{8})',
        r'(01\d{8})',
        r'(\+254\d{9})',
        r'(254\d{9})',
    ]

    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            phone = match.group(1)
            if phone.startswith('+254'):
                phone = '0' + phone[4:]
            elif phone.startswith('254'):
                phone = '0' + phone[3:]
            return phone

    return ""


def extract_name(text: str) -> str:
    """
    Extract a person or business name from transaction text.

    Args:
        text: Transaction description text

    Returns:
        Extracted name or 'Unknown'
    """
    text = text.strip()

    phone_pattern = r'0[17]\d{8}'
    text_no_phone = re.sub(phone_pattern, '', text).strip()

    prefixes_to_remove = [
        r'^(to|from|sent to|received from|paid to|payment to|payment from)\s+',
    ]
    for prefix in prefixes_to_remove:
        text_no_phone = re.sub(prefix, '', text_no_phone, flags=re.IGNORECASE).strip()

    suffixes_to_remove = [
        r'\s*-\s*$',
        r'\s+Till\s+\d+',
        r'\s+Paybill\s+\d+',
    ]
    for suffix in suffixes_to_remove:
        text_no_phone = re.sub(suffix, '', text_no_phone, flags=re.IGNORECASE).strip()

    text_no_phone = re.sub(r'\s+', ' ', text_no_phone).strip()

    if text_no_phone and len(text_no_phone) > 1:
        return text_no_phone

    return "Unknown"


def sanitize_filename(filename: str) -> str:
    """
    Sanitize a filename for safe storage.

    Args:
        filename: Original filename

    Returns:
        Sanitized filename
    """
    sanitized = re.sub(r'[^\w\s\-.]', '', filename)
    sanitized = re.sub(r'\s+', '_', sanitized)
    return sanitized


def generate_transaction_text(transaction: dict) -> str:
    """
    Generate a natural language description of a transaction for embedding.

    Args:
        transaction: Transaction dictionary

    Returns:
        Natural language description
    """
    tx_type = transaction.get('transaction_type', 'Unknown')
    amount = transaction.get('amount', 0)
    recipient = transaction.get('recipient_sender', 'Unknown')
    date = transaction.get('date', 'Unknown date')
    balance = transaction.get('balance', 0)
    tx_id = transaction.get('transaction_id', 'Unknown')
    phone = transaction.get('phone_number', '')

    text = f"Transaction {tx_id} on {date}: "

    if tx_type == "Sent":
        text += f"Sent KES {amount:,.2f} to {recipient}"
    elif tx_type == "Received":
        text += f"Received KES {amount:,.2f} from {recipient}"
    elif tx_type == "Payment" or tx_type == "Till":
        text += f"Paid KES {amount:,.2f} to {recipient} (Till/Buy Goods)"
    elif tx_type == "Paybill":
        text += f"Paid KES {amount:,.2f} to {recipient} (Paybill)"
    elif tx_type == "Withdrawal":
        text += f"Withdrew KES {amount:,.2f} from agent {recipient}"
    elif tx_type == "Deposit":
        text += f"Deposited KES {amount:,.2f} at agent {recipient}"
    elif tx_type == "Airtime":
        text += f"Bought airtime worth KES {amount:,.2f}"
    else:
        text += f"{tx_type} of KES {amount:,.2f} with {recipient}"

    if phone:
        text += f" (Phone: {phone})"
    text += f". Balance after: KES {balance:,.2f}."

    return text
"""M-Pesa PDF statement parser with multiple format support."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Optional

from ..models.schemas import Transaction, TransactionType
from .helpers import parse_amount, parse_date, extract_phone_number, extract_name
from .categorizer import categorize_transaction


class MpesaParser:
    """Parser for M-Pesa transaction statements in various formats."""

    # Common M-Pesa transaction code pattern
    TX_CODE_PATTERN = re.compile(r'\b([A-Z]{2,3}[A-Z0-9]{7,10})\b')

    # Date patterns
    DATE_PATTERN = re.compile(
        r'(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}\s+\d{1,2}:\d{2}(?::\d{2})?)'
    )
    DATE_PATTERN_SHORT = re.compile(
        r'(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4})'
    )

    # Amount patterns
    AMOUNT_PATTERN = re.compile(
        r'(?:KES|Ksh|Kshs?)\.?\s*([\d,]+\.?\d*)', re.IGNORECASE
    )

    # Phone number pattern
    PHONE_PATTERN = re.compile(r'((?:\+?254|0)[17]\d{8})')

    def __init__(self):
        """Initialize the parser."""
        self._transaction_counter = 0

    def parse_text(self, text: str) -> list[Transaction]:
        """
        Parse extracted PDF text into transactions.

        Args:
            text: Raw text extracted from M-Pesa statement PDF

        Returns:
            List of Transaction objects
        """
        transactions = []
        self._transaction_counter = 0

        # Try structured format first
        structured = self._parse_structured_format(text)
        if structured:
            transactions.extend(structured)

        # Try tabular format
        tabular = self._parse_tabular_format(text)
        if tabular:
            transactions.extend(tabular)

        # Try narrative/line-by-line format
        narrative = self._parse_narrative_format(text)
        if narrative:
            transactions.extend(narrative)

        # Deduplicate by transaction ID
        seen_ids = set()
        unique_transactions = []
        for tx in transactions:
            if tx.transaction_id not in seen_ids:
                seen_ids.add(tx.transaction_id)
                unique_transactions.append(tx)

        return unique_transactions

    def _parse_structured_format(self, text: str) -> list[Transaction]:
        """
        Parse structured format with labeled fields.

        Handles format like:
        Transaction ID: QJK1234567
        Date: 15/01/2024 14:23:05
        Type: Send Money
        ...
        """
        transactions = []

        # Split into blocks by transaction ID label
        blocks = re.split(
            r'(?=Transaction\s+(?:ID|Code|Ref)[\s:]+[A-Z]{2,3}[A-Z0-9]{7,10})',
            text,
            flags=re.IGNORECASE
        )

        for block in blocks:
            if not block.strip():
                continue

            tx_id_match = re.search(
                r'Transaction\s+(?:ID|Code|Ref)[\s:]+([A-Z]{2,3}[A-Z0-9]{7,10})',
                block, re.IGNORECASE
            )
            if not tx_id_match:
                continue

            tx_id = tx_id_match.group(1)

            date_match = re.search(
                r'Date[\s:]+(.+?)(?:\n|$)', block, re.IGNORECASE
            )
            date_str = date_match.group(1).strip() if date_match else ""

            type_match = re.search(
                r'Type[\s:]+(.+?)(?:\n|$)', block, re.IGNORECASE
            )
            type_str = type_match.group(1).strip() if type_match else ""

            recipient_match = re.search(
                r'(?:Recipient|Sender|Party|Details|Name)[\s:]+(.+?)(?:\n|$)',
                block, re.IGNORECASE
            )
            recipient_str = recipient_match.group(1).strip() if recipient_match else ""

            amount_match = re.search(
                r'Amount[\s:]+(.+?)(?:\n|$)', block, re.IGNORECASE
            )
            amount = parse_amount(amount_match.group(1)) if amount_match else 0.0

            balance_match = re.search(
                r'Balance[\s:]+(.+?)(?:\n|$)', block, re.IGNORECASE
            )
            balance = parse_amount(balance_match.group(1)) if balance_match else 0.0

            tx_type = self._classify_transaction_type(type_str, recipient_str, block)
            phone = extract_phone_number(recipient_str) or extract_phone_number(block)
            name = extract_name(recipient_str) if recipient_str else "Unknown"

            category = categorize_transaction(tx_type.value, block, name)

            transactions.append(Transaction(
                transaction_id=tx_id,
                date=date_str,
                transaction_type=tx_type,
                recipient_sender=name,
                phone_number=phone,
                amount=amount,
                balance=balance,
                description=block.strip()[:300],
                category=category,
            ))

        return transactions

    def _parse_tabular_format(self, text: str) -> list[Transaction]:
        """
        Parse tabular format commonly found in M-Pesa PDF statements.

        Looks for rows with transaction code, date, description, amounts.
        """
        transactions = []

        lines = text.split('\n')

        for i, line in enumerate(lines):
            line = line.strip()
            if not line:
                continue

            tx_codes = self.TX_CODE_PATTERN.findall(line)
            if not tx_codes:
                continue

            # Check if line also has a date
            date_match = self.DATE_PATTERN.search(line) or self.DATE_PATTERN_SHORT.search(line)
            if not date_match:
                # Check next line
                if i + 1 < len(lines):
                    combined = line + " " + lines[i + 1].strip()
                    date_match = self.DATE_PATTERN.search(combined) or self.DATE_PATTERN_SHORT.search(combined)
                    if date_match:
                        line = combined

            if not date_match:
                continue

            tx_id = tx_codes[0]
            date_str = date_match.group(1)

            amounts = self.AMOUNT_PATTERN.findall(line)
            if not amounts:
                # Look for plain numbers that could be amounts
                plain_amounts = re.findall(r'([\d,]+\.\d{2})', line)
                amounts = plain_amounts

            amount = parse_amount(amounts[0]) if amounts else 0.0
            balance = parse_amount(amounts[-1]) if len(amounts) > 1 else 0.0

            phone = extract_phone_number(line)
            tx_type = self._classify_transaction_type("", "", line)
            name = self._extract_name_from_line(line, tx_id, date_str, amounts)

            category = categorize_transaction(tx_type.value, line, name)

            transactions.append(Transaction(
                transaction_id=tx_id,
                date=date_str,
                transaction_type=tx_type,
                recipient_sender=name,
                phone_number=phone,
                amount=amount,
                balance=balance,
                description=line[:300],
                category=category,
            ))

        return transactions

    def _parse_narrative_format(self, text: str) -> list[Transaction]:
        """
        Parse narrative format lines.

        Handles:
        - "Sent KES 1,000 to JOHN KAMAU 0722123456"
        - "Received KES 5,000 from JANE WANJIKU 0733456789"
        - "Paid KES 500 to NAIVAS SUPERMARKET Till 123456"
        - "Bought KES 100 airtime"
        - "Withdrew KES 3,000 from Agent 234567"
        """
        transactions = []

        patterns = [
            # Sent money
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Ss]ent\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'to\s+(.+?)(?:\n|$)',
                    re.IGNORECASE
                ),
                TransactionType.SENT,
            ),
            # Received money
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Rr]eceived\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'from\s+(.+?)(?:\n|$)',
                    re.IGNORECASE
                ),
                TransactionType.RECEIVED,
            ),
            # Paid to Till
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Pp]aid\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'to\s+(.+?)\s*(?:Till|till)\s*(\d+)?',
                    re.IGNORECASE
                ),
                TransactionType.TILL,
            ),
            # Paybill
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Pp]aid\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'to\s+(.+?)\s*(?:Paybill|paybill|Pay Bill)\s*(\d+)?',
                    re.IGNORECASE
                ),
                TransactionType.PAYBILL,
            ),
            # Bought airtime
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Bb]ought\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'(?:of\s+)?airtime',
                    re.IGNORECASE
                ),
                TransactionType.AIRTIME,
            ),
            # Withdrew
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Ww]ithdrew\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'from\s+(.+?)(?:\n|$)',
                    re.IGNORECASE
                ),
                TransactionType.WITHDRAWAL,
            ),
            # Deposited
            (
                re.compile(
                    r'(?:^|\n)\s*(?:(\w{10,13})\s+)?'
                    r'(?:(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)\s+)?'
                    r'[Dd]eposited\s+(?:KES|Ksh)\.?\s*([\d,]+\.?\d*)\s+'
                    r'(?:at|to)\s+(.+?)(?:\n|$)',
                    re.IGNORECASE
                ),
                TransactionType.DEPOSIT,
            ),
        ]

        for pattern, tx_type in patterns:
            for match in pattern.finditer(text):
                self._transaction_counter += 1
                groups = match.groups()

                tx_id = groups[0] if groups[0] else f"MOCK{self._transaction_counter:07d}"
                date_str = groups[1] if groups[1] else ""
                amount = parse_amount(groups[2]) if groups[2] else 0.0
                detail = groups[3].strip() if len(groups) > 3 and groups[3] else ""

                phone = extract_phone_number(detail)
                name = extract_name(detail) if detail else (
                    "Safaricom" if tx_type == TransactionType.AIRTIME else "Unknown"
                )

                category = categorize_transaction(tx_type.value, match.group(0), name)

                transactions.append(Transaction(
                    transaction_id=tx_id,
                    date=date_str,
                    transaction_type=tx_type,
                    recipient_sender=name,
                    phone_number=phone,
                    amount=amount,
                    balance=0.0,
                    description=match.group(0).strip()[:300],
                    category=category,
                ))

        return transactions

    def _classify_transaction_type(
            self, type_str: str, recipient: str, full_text: str
    ) -> TransactionType:
        """
        Classify the transaction type from text clues.

        Args:
            type_str: Explicit type string if available
            recipient: Recipient/sender info
            full_text: Full text of the transaction

        Returns:
            TransactionType enum value
        """
        combined = f"{type_str} {recipient} {full_text}".lower()

        if any(kw in combined for kw in ['airtime', 'bought airtime', 'bundles']):
            return TransactionType.AIRTIME

        if any(kw in combined for kw in ['withdraw', 'withdrew', 'cash out', 'atm']):
            return TransactionType.WITHDRAWAL

        if any(kw in combined for kw in ['deposit', 'deposited', 'cash in']):
            return TransactionType.DEPOSIT

        if any(kw in combined for kw in ['till', 'buy goods', 'merchant payment']):
            return TransactionType.TILL

        if any(kw in combined for kw in ['paybill', 'pay bill', 'business payment']):
            return TransactionType.PAYBILL

        if any(kw in combined for kw in ['receive', 'received', 'got from']):
            return TransactionType.RECEIVED

        if any(kw in combined for kw in [
            'sent', 'send', 'transfer', 'paid to', 'payment to'
        ]):
            return TransactionType.SENT

        if any(kw in combined for kw in ['payment', 'paid']):
            return TransactionType.PAYMENT

        return TransactionType.UNKNOWN

    def _extract_name_from_line(
            self, line: str, tx_id: str, date_str: str, amounts: list
    ) -> str:
        """Extract a name from a transaction line after removing known parts."""
        cleaned = line
        cleaned = cleaned.replace(tx_id, '')
        cleaned = cleaned.replace(date_str, '')

        for amt in amounts:
            cleaned = cleaned.replace(amt, '')

        # Remove common keywords
        for kw in ['KES', 'Ksh', 'Kshs', 'Sent', 'Received', 'Paid', 'to', 'from',
                   'Till', 'Paybill', 'airtime', 'Withdrew', 'Deposited', 'Agent',
                   'Completed', 'Confirmed', 'Transaction', 'balance', 'Balance']:
            cleaned = re.sub(r'\b' + kw + r'\b', '', cleaned, flags=re.IGNORECASE)

        # Remove phone numbers
        cleaned = re.sub(r'(?:\+?254|0)[17]\d{8}', '', cleaned)
        # Remove special characters
        cleaned = re.sub(r'[^\w\s]', ' ', cleaned)
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()

        if cleaned and len(cleaned) > 1:
            return cleaned.title()

        return "Unknown"
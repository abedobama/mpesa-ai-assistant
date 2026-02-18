"""Transaction analysis service for computing statistics and insights."""

from __future__ import annotations

import logging
from collections import Counter, defaultdict
from datetime import datetime
from typing import Any, Optional

import pandas as pd

from ..models.schemas import Transaction, TransactionStats, TransactionType
from ..utils.helpers import parse_date

logger = logging.getLogger(__name__)


class TransactionAnalyzer:
    """Service for analyzing M-Pesa transactions and generating insights."""

    def __init__(self):
        """Initialize the analyzer."""
        self._transactions: list[Transaction] = []
        self._df: Optional[pd.DataFrame] = None

    def set_transactions(self, transactions: list[Transaction]) -> None:
        """
        Set the transactions to analyze.

        Args:
            transactions: List of Transaction objects
        """
        self._transactions = transactions
        self._build_dataframe()

    def add_transactions(self, transactions: list[Transaction]) -> None:
        """
        Add more transactions to the existing set.

        Args:
            transactions: List of Transaction objects to add
        """
        self._transactions.extend(transactions)
        self._build_dataframe()

    def get_transactions(self) -> list[Transaction]:
        """Get all stored transactions."""
        return self._transactions

    def clear(self) -> None:
        """Clear all transactions."""
        self._transactions = []
        self._df = None

    def _build_dataframe(self) -> None:
        """Build a pandas DataFrame from transactions for analysis."""
        if not self._transactions:
            self._df = None
            return

        records = []
        for tx in self._transactions:
            parsed_date = parse_date(tx.date)
            records.append({
                'transaction_id': tx.transaction_id,
                'date_str': tx.date,
                'date': parsed_date,
                'transaction_type': tx.transaction_type.value if isinstance(tx.transaction_type, TransactionType) else tx.transaction_type,
                'recipient_sender': tx.recipient_sender,
                'phone_number': tx.phone_number,
                'amount': tx.amount,
                'balance': tx.balance,
                'category': tx.category,
                'description': tx.description,
            })

        self._df = pd.DataFrame(records)

        if 'date' in self._df.columns:
            self._df['date'] = pd.to_datetime(self._df['date'], errors='coerce')
            self._df['month'] = self._df['date'].dt.to_period('M').astype(str)
            self._df['day_of_week'] = self._df['date'].dt.day_name()
            self._df['day'] = self._df['date'].dt.date.astype(str)
            self._df['hour'] = self._df['date'].dt.hour

    def compute_stats(self) -> TransactionStats:
        """
        Compute comprehensive transaction statistics.

        Returns:
            TransactionStats object with all computed metrics
        """
        if not self._transactions or self._df is None:
            return TransactionStats()

        df = self._df

        # Basic totals by type
        type_groups = df.groupby('transaction_type')['amount'].sum()

        total_sent = float(type_groups.get('Sent', 0))
        total_received = float(type_groups.get('Received', 0))
        total_airtime = float(type_groups.get('Airtime', 0))
        total_withdrawn = float(type_groups.get('Withdrawal', 0))
        total_deposited = float(type_groups.get('Deposit', 0))
        total_till = float(type_groups.get('Till', 0)) + float(type_groups.get('Payment', 0))
        total_paybill = float(type_groups.get('Paybill', 0))

        # Outgoing = sent + airtime + withdrawn + till + paybill
        total_outgoing = total_sent + total_airtime + total_withdrawn + total_till + total_paybill
        net_cash_flow = total_received + total_deposited - total_outgoing

        # Highest/lowest transaction
        max_idx = df['amount'].idxmax() if not df['amount'].empty else None
        highest_tx = float(df['amount'].max()) if max_idx is not None else 0.0
        highest_detail = None
        if max_idx is not None:
            row = df.loc[max_idx]
            highest_detail = {
                'transaction_id': row['transaction_id'],
                'amount': float(row['amount']),
                'type': row['transaction_type'],
                'recipient': row['recipient_sender'],
                'date': row['date_str'],
            }

        lowest_tx = float(df['amount'].min()) if not df['amount'].empty else 0.0
        avg_tx = float(df['amount'].mean()) if not df['amount'].empty else 0.0

        # Most frequent recipient (excluding "Unknown" and self-receipts)
        outgoing_df = df[df['transaction_type'].isin(['Sent', 'Till', 'Paybill', 'Payment'])]
        if not outgoing_df.empty:
            recipient_counts = outgoing_df['recipient_sender'].value_counts()
            recipient_counts = recipient_counts[recipient_counts.index != 'Unknown']
            if not recipient_counts.empty:
                most_freq_recipient = str(recipient_counts.index[0])
                most_freq_count = int(recipient_counts.iloc[0])
            else:
                most_freq_recipient = ""
                most_freq_count = 0
        else:
            most_freq_recipient = ""
            most_freq_count = 0

        # Spending by category
        spending_categories = df[df['transaction_type'].isin([
            'Sent', 'Till', 'Paybill', 'Payment', 'Airtime', 'Withdrawal'
        ])]
        if not spending_categories.empty:
            spending_by_cat = spending_categories.groupby('category')['amount'].sum()
            spending_by_category = {str(k): float(v) for k, v in spending_by_cat.items()}
        else:
            spending_by_category = {}

        # Monthly spending
        spending_df = df[df['transaction_type'].isin([
            'Sent', 'Till', 'Paybill', 'Payment', 'Airtime', 'Withdrawal'
        ])]
        if not spending_df.empty and 'month' in spending_df.columns:
            monthly = spending_df.groupby('month')['amount'].sum()
            monthly_spending = {str(k): float(v) for k, v in monthly.items()}
        else:
            monthly_spending = {}

        # Daily transaction volume
        if 'day' in df.columns:
            daily_vol = df.groupby('day').size()
            daily_volume = {str(k): int(v) for k, v in daily_vol.items()}
        else:
            daily_volume = {}

        # Top 10 recipients
        if not outgoing_df.empty:
            top_recip = outgoing_df.groupby('recipient_sender').agg(
                total_amount=('amount', 'sum'),
                count=('amount', 'count')
            ).sort_values('total_amount', ascending=False).head(10)

            top_recipients = [
                {
                    'name': str(name),
                    'total_amount': float(row['total_amount']),
                    'count': int(row['count']),
                }
                for name, row in top_recip.iterrows()
                if name != 'Unknown'
            ]
        else:
            top_recipients = []

        # Transaction type breakdown
        type_breakdown = df['transaction_type'].value_counts()
        transaction_type_breakdown = {str(k): int(v) for k, v in type_breakdown.items()}

        # Date range
        valid_dates = df['date'].dropna()
        if not valid_dates.empty:
            date_range = {
                'start': str(valid_dates.min()),
                'end': str(valid_dates.max()),
            }
        else:
            date_range = {}

        # Weekday spending
        if not spending_df.empty and 'day_of_week' in spending_df.columns:
            weekday_spend = spending_df.groupby('day_of_week')['amount'].sum()
            weekday_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday',
                             'Friday', 'Saturday', 'Sunday']
            weekday_spending = {}
            for day in weekday_order:
                weekday_spending[day] = float(weekday_spend.get(day, 0))
        else:
            weekday_spending = {}

        return TransactionStats(
            total_transactions=len(self._transactions),
            total_sent=total_sent,
            total_received=total_received,
            total_airtime=total_airtime,
            total_withdrawn=total_withdrawn,
            total_deposited=total_deposited,
            total_till_payments=total_till,
            total_paybill_payments=total_paybill,
            net_cash_flow=net_cash_flow,
            highest_transaction=highest_tx,
            highest_transaction_detail=highest_detail,
            lowest_transaction=lowest_tx,
            average_transaction=avg_tx,
            most_frequent_recipient=most_freq_recipient,
            most_frequent_recipient_count=most_freq_count,
            spending_by_category=spending_by_category,
            monthly_spending=monthly_spending,
            daily_volume=daily_volume,
            top_recipients=top_recipients,
            transaction_type_breakdown=transaction_type_breakdown,
            date_range=date_range,
            weekday_spending=weekday_spending,
        )

    def search_transactions(
            self,
            query: Optional[str] = None,
            transaction_type: Optional[str] = None,
            date_from: Optional[str] = None,
            date_to: Optional[str] = None,
            amount_min: Optional[float] = None,
            amount_max: Optional[float] = None,
            recipient: Optional[str] = None,
            sort_by: str = "date",
            sort_order: str = "desc",
            page: int = 1,
            page_size: int = 50,
    ) -> tuple[list[Transaction], int]:
        """
        Search and filter transactions.

        Returns:
            Tuple of (filtered transactions list, total count)
        """
        if self._df is None or self._df.empty:
            return [], 0

        df = self._df.copy()

        # Apply filters
        if query:
            query_lower = query.lower()
            mask = (
                    df['recipient_sender'].str.lower().str.contains(query_lower, na=False) |
                    df['transaction_id'].str.lower().str.contains(query_lower, na=False) |
                    df['description'].str.lower().str.contains(query_lower, na=False) |
                    df['phone_number'].str.contains(query, na=False)
            )
            df = df[mask]

        if transaction_type:
            df = df[df['transaction_type'].str.lower() == transaction_type.lower()]

        if date_from:
            from_date = parse_date(date_from)
            if from_date:
                df = df[df['date'] >= from_date]

        if date_to:
            to_date = parse_date(date_to)
            if to_date:
                df = df[df['date'] <= to_date]

        if amount_min is not None:
            df = df[df['amount'] >= amount_min]

        if amount_max is not None:
            df = df[df['amount'] <= amount_max]

        if recipient:
            df = df[df['recipient_sender'].str.lower().str.contains(
                recipient.lower(), na=False
            )]

        total_count = len(df)

        # Sorting
        sort_col_map = {
            'date': 'date',
            'amount': 'amount',
            'type': 'transaction_type',
            'recipient': 'recipient_sender',
        }
        sort_col = sort_col_map.get(sort_by, 'date')
        ascending = sort_order.lower() == 'asc'
        df = df.sort_values(sort_col, ascending=ascending, na_position='last')

        # Pagination
        start = (page - 1) * page_size
        end = start + page_size
        page_df = df.iloc[start:end]

        # Convert back to Transaction objects
        result = []
        for _, row in page_df.iterrows():
            result.append(Transaction(
                transaction_id=str(row['transaction_id']),
                date=str(row['date_str']),
                transaction_type=row['transaction_type'],
                recipient_sender=str(row['recipient_sender']),
                phone_number=str(row['phone_number']),
                amount=float(row['amount']),
                balance=float(row['balance']),
                description=str(row['description']),
                category=str(row['category']),
            ))

        return result, total_count

    def get_context_for_query(self, query: str) -> str:
        """
        Generate a context string summarizing transactions for AI queries.

        Args:
            query: The user's question

        Returns:
            Context string with relevant transaction data
        """
        if not self._transactions:
            return "No transactions loaded."

        stats = self.compute_stats()

        context = f"""
M-PESA TRANSACTION SUMMARY:
============================
Total Transactions: {stats.total_transactions}
Date Range: {stats.date_range.get('start', 'N/A')} to {stats.date_range.get('end', 'N/A')}

FINANCIAL OVERVIEW:
- Total Sent: KES {stats.total_sent:,.2f}
- Total Received: KES {stats.total_received:,.2f}
- Total Airtime: KES {stats.total_airtime:,.2f}
- Total Withdrawn: KES {stats.total_withdrawn:,.2f}
- Total Deposited: KES {stats.total_deposited:,.2f}
- Total Till Payments: KES {stats.total_till_payments:,.2f}
- Total Paybill Payments: KES {stats.total_paybill_payments:,.2f}
- Net Cash Flow: KES {stats.net_cash_flow:,.2f}
- Highest Single Transaction: KES {stats.highest_transaction:,.2f}
- Average Transaction: KES {stats.average_transaction:,.2f}

MOST FREQUENT RECIPIENT: {stats.most_frequent_recipient} ({stats.most_frequent_recipient_count} times)

SPENDING BY CATEGORY:
"""
        for cat, amount in sorted(stats.spending_by_category.items(), key=lambda x: x[1], reverse=True):
            context += f"- {cat}: KES {amount:,.2f}\n"

        context += "\nMONTHLY SPENDING:\n"
        for month, amount in sorted(stats.monthly_spending.items()):
            context += f"- {month}: KES {amount:,.2f}\n"

        context += "\nTOP 10 RECIPIENTS:\n"
        for i, rec in enumerate(stats.top_recipients[:10], 1):
            context += f"{i}. {rec['name']}: KES {rec['total_amount']:,.2f} ({rec['count']} transactions)\n"

        context += "\nTRANSACTION TYPE BREAKDOWN:\n"
        for ttype, count in stats.transaction_type_breakdown.items():
            context += f"- {ttype}: {count} transactions\n"

        context += "\nWEEKDAY SPENDING:\n"
        for day, amount in stats.weekday_spending.items():
            context += f"- {day}: KES {amount:,.2f}\n"

        # Add recent transactions
        context += "\nRECENT TRANSACTIONS (last 30):\n"
        recent = sorted(
            self._transactions,
            key=lambda x: x.date if x.date else "",
            reverse=True
        )[:30]
        for tx in recent:
            context += (
                f"- [{tx.transaction_id}] {tx.date}: {tx.transaction_type.value if hasattr(tx.transaction_type, 'value') else tx.transaction_type} "
                f"KES {tx.amount:,.2f} | {tx.recipient_sender} | Balance: KES {tx.balance:,.2f}\n"
            )

        return context

    def get_transactions_as_text(self) -> str:
        """Get all transactions formatted as text for embedding."""
        from ..utils.helpers import generate_transaction_text
        texts = []
        for tx in self._transactions:
            texts.append(generate_transaction_text(tx.model_dump()))
        return "\n".join(texts)
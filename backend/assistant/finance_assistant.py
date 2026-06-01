"""
PocketPilot — Finance Assistant (Q&A Engine)
Intent classification → Query routing → Response formatting
Fully offline, deterministic, rule-based
"""

import re
from datetime import date
from typing import Dict, Optional
from backend.engines.logic_engines import TransactionEngine, BudgetEngine, GoalEngine
from backend.ai.insights_engine import AIInsightsEngine

CURRENCY = "₱"


# ─── INTENT DEFINITIONS ───────────────────────────────────────────────────────

class Intent:
    GET_BALANCE        = "GET_BALANCE"
    GET_TOTAL_EXPENSE  = "GET_TOTAL_EXPENSE"
    GET_TOTAL_INCOME   = "GET_TOTAL_INCOME"
    GET_SAVINGS        = "GET_SAVINGS"
    GET_TOP_CATEGORY   = "GET_TOP_CATEGORY"
    GET_BUDGET_STATUS  = "GET_BUDGET_STATUS"
    GET_HEALTH_SCORE   = "GET_HEALTH_SCORE"
    GET_GOALS          = "GET_GOALS"
    GET_SUMMARY        = "GET_SUMMARY"
    UNKNOWN            = "UNKNOWN"


INTENT_PATTERNS = [
    # Balance
    (Intent.GET_BALANCE, [
        r'\bbalance\b', r'\bhow much do i have\b', r'\bremaining\b',
        r'\bcash\b', r'\bmoney\b', r'\bkuanta\b', r'\bmagkano.*left\b',
    ]),
    # Expenses
    (Intent.GET_TOTAL_EXPENSE, [
        r'\bexpenses?\b', r'\bspent\b', r'\bspending\b', r'\bgastos\b',
        r'\bhow much.*spend\b', r'\btotal.*expense\b', r'\bexpenditure\b',
    ]),
    # Income
    (Intent.GET_TOTAL_INCOME, [
        r'\bincome\b', r'\bearned\b', r'\bsalary\b', r'\bkita\b',
        r'\bhow much.*earn\b', r'\btotal.*income\b', r'\bsweldo\b',
    ]),
    # Savings
    (Intent.GET_SAVINGS, [
        r'\bsavings?\b', r'\bsaving rate\b', r'\bhow much.*saved\b',
        r'\bnakatipid\b', r'\btipid\b',
    ]),
    # Top category
    (Intent.GET_TOP_CATEGORY, [
        r'\btop category\b', r'\bbiggest.*spend\b', r'\bmost.*spent\b',
        r'\bwhere.*money.*going\b', r'\bhighest.*expense\b',
        r'\bwhat.*spend.*most\b',
    ]),
    # Budget
    (Intent.GET_BUDGET_STATUS, [
        r'\bbudget\b', r'\bbadyet\b', r'\bover budget\b',
        r'\bbudget.*status\b', r'\bhow.*budget\b',
    ]),
    # Health score
    (Intent.GET_HEALTH_SCORE, [
        r'\bhealth\b', r'\bhealth score\b', r'\bfinancial health\b',
        r'\bscore\b', r'\bhow.*doing financially\b', r'\bgrade\b',
    ]),
    # Goals
    (Intent.GET_GOALS, [
        r'\bgoal\b', r'\bgoals\b', r'\bsavings goal\b',
        r'\btarget\b', r'\bprogress\b',
    ]),
    # Summary
    (Intent.GET_SUMMARY, [
        r'\bsummary\b', r'\bbudsget\b', r'\boverview\b',
        r'\bthis month\b', r'\bmonthly\b', r'\breport\b',
        r'\bbuwan\b',
    ]),
]


# ─── INTENT CLASSIFIER ────────────────────────────────────────────────────────

class IntentClassifier:
    def classify(self, text: str) -> str:
        text_lower = text.lower().strip()

        for intent, patterns in INTENT_PATTERNS:
            for pattern in patterns:
                if re.search(pattern, text_lower):
                    return intent

        return Intent.UNKNOWN

    def extract_month(self, text: str) -> Optional[str]:
        """Try to extract a month reference from text."""
        text_lower = text.lower()
        today = date.today()

        if "last month" in text_lower or "previous month" in text_lower:
            month = today.month - 1
            year  = today.year
            if month < 1:
                month = 12; year -= 1
            return f"{year}-{month:02d}"

        if "this month" in text_lower or "current month" in text_lower:
            return today.strftime("%Y-%m")

        # Match "January", "February", etc.
        months = {
            "january": "01", "february": "02", "march": "03",
            "april": "04", "may": "05", "june": "06",
            "july": "07", "august": "08", "september": "09",
            "october": "10", "november": "11", "december": "12",
        }
        for name, num in months.items():
            if name in text_lower:
                return f"{today.year}-{num}"

        return None


# ─── RESPONSE FORMATTER ───────────────────────────────────────────────────────

class ResponseFormatter:
    def format_currency(self, amount: float) -> str:
        return f"{CURRENCY}{amount:,.2f}"

    def format_balance(self, balance: float, income: float, expenses: float, month: str) -> str:
        direction = "positive" if balance >= 0 else "negative"
        return (
            f"Your balance for {month} is {self.format_currency(balance)} ({direction}). "
            f"Income: {self.format_currency(income)}, Expenses: {self.format_currency(expenses)}."
        )

    def format_expense(self, amount: float, month: str) -> str:
        return f"You've spent {self.format_currency(amount)} in {month}."

    def format_income(self, amount: float, month: str) -> str:
        return f"You've earned {self.format_currency(amount)} in {month}."

    def format_savings(self, rate: float, income: float, expenses: float) -> str:
        saved = income - expenses
        if saved <= 0:
            return (
                f"You're spending more than you earn. "
                f"Savings rate: {rate:.1f}%. Consider reducing expenses."
            )
        return (
            f"You've saved {self.format_currency(saved)} this month "
            f"({rate:.1f}% savings rate)."
        )

    def format_top_category(self, cat: Optional[tuple], month: str) -> str:
        if not cat:
            return f"No expense categories found for {month}."
        return (
            f"Your highest spending category in {month} is "
            f"{cat[0].capitalize()} at {self.format_currency(cat[1])}."
        )

    def format_budget_status(self, utils: list) -> str:
        if not utils:
            return "No budgets set. Go to the Budget screen to add limits."
        over  = [u for u in utils if u["overspending"]]
        ok    = [u for u in utils if not u["overspending"]]
        parts = []
        if over:
            parts.append(f"Over budget: {', '.join(u['category'] for u in over)}.")
        if ok:
            parts.append(f"Within budget: {', '.join(u['category'] for u in ok)}.")
        return " ".join(parts)

    def format_health(self, health: dict) -> str:
        return (
            f"Your financial health score is {health['score']}/100 ({health['grade']}). "
            + (health["reasons"][0] if health["reasons"] else "")
        )

    def format_goals(self, goals: list) -> str:
        if not goals:
            return "You have no savings goals yet. Add one in the Goals screen."
        active = [g for g in goals if g and g["status"] == "active"]
        if not active:
            return "All your goals are completed! Set a new one to keep saving."
        lines = []
        for g in active[:3]:
            lines.append(
                f"{g['name']}: {g['progress_pct']:.0f}% "
                f"({CURRENCY}{g['current']:,.0f} of {CURRENCY}{g['target']:,.0f})"
            )
        return "Active goals: " + " | ".join(lines)

    def format_summary(self, summary: dict) -> str:
        return (
            f"Month {summary['month']}: "
            f"Income {self.format_currency(summary['income'])}, "
            f"Expenses {self.format_currency(summary['expenses'])}, "
            f"Balance {self.format_currency(summary['balance'])}, "
            f"Savings rate {summary['savings_rate']:.1f}%."
        )

    def format_unknown(self) -> str:
        return (
            "I can answer questions about your balance, income, expenses, "
            "savings, budget status, goals, or monthly summary. "
            "Try asking: 'What's my balance?' or 'How much did I spend?'"
        )


# ─── FINANCE ASSISTANT (MAIN CLASS) ───────────────────────────────────────────

class FinanceAssistant:
    """
    Natural language Q&A engine for financial data.
    Pipeline: text → intent → query engine → formatted response
    """

    def __init__(
        self,
        tx_engine:     TransactionEngine,
        budget_engine: BudgetEngine,
        goal_engine:   GoalEngine,
        ai_engine:     AIInsightsEngine,
    ):
        self.tx        = tx_engine
        self.budget    = budget_engine
        self.goals     = goal_engine
        self.ai        = ai_engine
        self.classifier = IntentClassifier()
        self.formatter  = ResponseFormatter()

    def ask(self, text: str) -> Dict:
        """
        Main entry point. Returns:
        {
            "intent":   str,
            "response": str,
            "data":     dict  (raw data for UI)
        }
        """
        intent = self.classifier.classify(text)
        month  = self.classifier.extract_month(text) or date.today().strftime("%Y-%m")

        if intent == Intent.GET_BALANCE:
            income   = self.tx.total_income(month)
            expenses = self.tx.total_expenses(month)
            balance  = income - expenses
            response = self.formatter.format_balance(balance, income, expenses, month)
            data     = {"balance": balance, "income": income, "expenses": expenses, "month": month}

        elif intent == Intent.GET_TOTAL_EXPENSE:
            amount   = self.tx.total_expenses(month)
            response = self.formatter.format_expense(amount, month)
            data     = {"expenses": amount, "month": month}

        elif intent == Intent.GET_TOTAL_INCOME:
            amount   = self.tx.total_income(month)
            response = self.formatter.format_income(amount, month)
            data     = {"income": amount, "month": month}

        elif intent == Intent.GET_SAVINGS:
            income   = self.tx.total_income(month)
            expenses = self.tx.total_expenses(month)
            rate     = self.tx.savings_rate(month)
            response = self.formatter.format_savings(rate, income, expenses)
            data     = {"savings_rate": rate, "income": income, "expenses": expenses}

        elif intent == Intent.GET_TOP_CATEGORY:
            cat      = self.tx.top_category(month)
            response = self.formatter.format_top_category(cat, month)
            data     = {"top_category": cat[0] if cat else None, "amount": cat[1] if cat else 0}

        elif intent == Intent.GET_BUDGET_STATUS:
            utils    = self.budget.all_utilizations(month)
            response = self.formatter.format_budget_status(utils)
            data     = {"utilizations": utils}

        elif intent == Intent.GET_HEALTH_SCORE:
            health   = self.ai.financial_health_score(month)
            response = self.formatter.format_health(health)
            data     = health

        elif intent == Intent.GET_GOALS:
            goals    = self.goals.all_progress()
            response = self.formatter.format_goals(goals)
            data     = {"goals": goals}

        elif intent == Intent.GET_SUMMARY:
            summary  = self.tx.monthly_summary(month)
            response = self.formatter.format_summary(summary)
            data     = summary

        else:
            response = self.formatter.format_unknown()
            data     = {}

        return {
            "intent":   intent,
            "response": response,
            "data":     data,
            "month":    month,
        }

"""
PocketPilot — Business Logic Engines
Transaction, Budget, and Goal engines
"""

from datetime import date, datetime, timedelta
from typing import List, Dict, Optional, Tuple
from backend.models.schemas import (
    Transaction, Budget, SavingsGoal,
    TransactionType, Category, GoalStatus
)
from backend.database.repositories import (
    TransactionRepository, BudgetRepository, GoalRepository
)


# ─── TRANSACTION ENGINE ───────────────────────────────────────────────────────

class TransactionEngine:
    def __init__(self, repo: TransactionRepository):
        self.repo = repo

    def total_income(self, month: Optional[str] = None) -> float:
        return self.repo.get_total(TransactionType.INCOME, month)

    def total_expenses(self, month: Optional[str] = None) -> float:
        return self.repo.get_total(TransactionType.EXPENSE, month)

    def balance(self, month: Optional[str] = None) -> float:
        return round(self.total_income(month) - self.total_expenses(month), 2)

    def net_balance_all_time(self) -> float:
        return self.balance()

    def category_breakdown(self, month: Optional[str] = None) -> Dict[str, float]:
        return self.repo.get_category_totals(month)

    def top_category(self, month: Optional[str] = None) -> Optional[Tuple[str, float]]:
        breakdown = self.category_breakdown(month)
        if not breakdown:
            return None
        top = max(breakdown, key=breakdown.get)
        return (top, breakdown[top])

    def savings_rate(self, month: Optional[str] = None) -> float:
        income = self.total_income(month)
        if income == 0:
            return 0.0
        expenses = self.total_expenses(month)
        rate = ((income - expenses) / income) * 100
        return round(max(rate, 0.0), 2)

    def weekly_summary(self) -> Dict:
        today = date.today()
        week_start = (today - timedelta(days=today.weekday())).isoformat()
        week_end = today.isoformat()
        txs = self.repo.get_by_date_range(week_start, week_end)

        income   = sum(t.amount for t in txs if t.type == TransactionType.INCOME)
        expenses = sum(t.amount for t in txs if t.type == TransactionType.EXPENSE)
        cats     = {}
        for t in txs:
            if t.type == TransactionType.EXPENSE:
                cats[t.category.value] = cats.get(t.category.value, 0) + t.amount

        return {
            "period":        f"{week_start} to {week_end}",
            "income":        round(income, 2),
            "expenses":      round(expenses, 2),
            "balance":       round(income - expenses, 2),
            "tx_count":      len(txs),
            "top_category":  max(cats, key=cats.get) if cats else None,
            "categories":    cats,
        }

    def monthly_summary(self, month: Optional[str] = None) -> Dict:
        month = month or date.today().strftime("%Y-%m")
        txs = self.repo.get_by_month(month)

        income   = sum(t.amount for t in txs if t.type == TransactionType.INCOME)
        expenses = sum(t.amount for t in txs if t.type == TransactionType.EXPENSE)
        cats     = {}
        for t in txs:
            if t.type == TransactionType.EXPENSE:
                cats[t.category.value] = cats.get(t.category.value, 0) + t.amount

        return {
            "month":        month,
            "income":       round(income, 2),
            "expenses":     round(expenses, 2),
            "balance":      round(income - expenses, 2),
            "tx_count":     len(txs),
            "categories":   cats,
            "savings_rate": self.savings_rate(month),
        }


# ─── BUDGET ENGINE ────────────────────────────────────────────────────────────

class BudgetEngine:
    def __init__(self, budget_repo: BudgetRepository, tx_repo: TransactionRepository):
        self.budget_repo = budget_repo
        self.tx_repo     = tx_repo

    def utilization(self, category: Category, month: Optional[str] = None) -> Dict:
        month = month or date.today().strftime("%Y-%m")
        budget = self.budget_repo.get_by_category_month(category, month)
        if not budget:
            return {"category": category.value, "month": month, "has_budget": False}

        spent   = self.tx_repo.get_category_totals(month).get(category.value, 0.0)
        pct     = round((spent / budget.limit) * 100, 2) if budget.limit else 0
        over    = spent > budget.limit
        return {
            "category":    category.value,
            "month":       month,
            "has_budget":  True,
            "limit":       budget.limit,
            "spent":       round(spent, 2),
            "remaining":   round(budget.limit - spent, 2),
            "utilization": pct,
            "overspending": over,
        }

    def all_utilizations(self, month: Optional[str] = None) -> List[Dict]:
        month   = month or date.today().strftime("%Y-%m")
        budgets = self.budget_repo.get_by_month(month)
        cats    = self.tx_repo.get_category_totals(month)
        result  = []

        for b in budgets:
            spent = cats.get(b.category.value, 0.0)
            pct   = round((spent / b.limit) * 100, 2) if b.limit else 0
            result.append({
                "category":    b.category.value,
                "limit":       b.limit,
                "spent":       round(spent, 2),
                "remaining":   round(b.limit - spent, 2),
                "utilization": pct,
                "overspending": spent > b.limit,
            })

        return sorted(result, key=lambda x: x["utilization"], reverse=True)

    def overspent_categories(self, month: Optional[str] = None) -> List[Dict]:
        return [u for u in self.all_utilizations(month) if u["overspending"]]


# ─── GOAL ENGINE ─────────────────────────────────────────────────────────────

class GoalEngine:
    def __init__(self, goal_repo: GoalRepository):
        self.repo = goal_repo

    def progress(self, goal_id: str) -> Optional[Dict]:
        goal = self.repo.get_by_id(goal_id)
        if not goal:
            return None

        pct       = goal.progress_pct()
        remaining = max(goal.target - goal.current, 0.0)

        forecast_days = None
        if goal.deadline:
            try:
                deadline_dt = date.fromisoformat(goal.deadline)
                days_left   = (deadline_dt - date.today()).days
                forecast    = "on_track" if pct >= (days_left and 1) else "behind"
                forecast_days = days_left
            except Exception:
                forecast = "unknown"
        else:
            forecast = "no_deadline"

        return {
            "id":           goal.id,
            "name":         goal.name,
            "target":       goal.target,
            "current":      goal.current,
            "remaining":    round(remaining, 2),
            "progress_pct": pct,
            "status":       goal.status.value,
            "deadline":     goal.deadline,
            "forecast":     forecast,
            "days_left":    forecast_days,
        }

    def all_progress(self) -> List[Dict]:
        goals = self.repo.get_all()
        return [self.progress(g.id) for g in goals]

    def completion_forecast(self, goal_id: str, monthly_contribution: float) -> Optional[Dict]:
        goal = self.repo.get_by_id(goal_id)
        if not goal or monthly_contribution <= 0:
            return None

        remaining = max(goal.target - goal.current, 0.0)
        months    = remaining / monthly_contribution
        target_date = date.today().replace(day=1)

        # Advance by estimated months
        yr  = target_date.year + int(months) // 12
        mo  = target_date.month + int(months) % 12
        if mo > 12:
            mo -= 12; yr += 1
        est_date = date(yr, mo, 1).isoformat()

        return {
            "goal_id":             goal.id,
            "name":                goal.name,
            "remaining":           round(remaining, 2),
            "monthly_needed":      round(monthly_contribution, 2),
            "estimated_months":    round(months, 1),
            "estimated_completion": est_date,
        }

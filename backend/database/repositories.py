"""
PocketPilot — Repository Layer
Full CRUD + filtered queries for all entities
"""

import sqlite3
from typing import List, Optional
from datetime import date

from backend.models.schemas import (
    Transaction, Budget, SavingsGoal, AIInsight,
    TransactionType, Category, GoalStatus
)


# ─── TRANSACTION REPOSITORY ───────────────────────────────────────────────────

class TransactionRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def create(self, tx: Transaction) -> Transaction:
        tx.validate()
        self.conn.execute(
            """INSERT INTO transactions (id, amount, type, category, description, date, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (tx.id, tx.amount, tx.type.value, tx.category.value,
             tx.description, tx.date, tx.created_at)
        )
        self.conn.commit()
        return tx

    def get_by_id(self, tx_id: str) -> Optional[Transaction]:
        row = self.conn.execute(
            "SELECT * FROM transactions WHERE id = ?", (tx_id,)
        ).fetchone()
        return Transaction.from_dict(dict(row)) if row else None

    def get_all(self, limit: int = 200) -> List[Transaction]:
        rows = self.conn.execute(
            "SELECT * FROM transactions ORDER BY date DESC, created_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [Transaction.from_dict(dict(r)) for r in rows]

    def get_by_type(self, tx_type: TransactionType) -> List[Transaction]:
        rows = self.conn.execute(
            "SELECT * FROM transactions WHERE type = ? ORDER BY date DESC",
            (tx_type.value,)
        ).fetchall()
        return [Transaction.from_dict(dict(r)) for r in rows]

    def get_by_category(self, category: Category) -> List[Transaction]:
        rows = self.conn.execute(
            "SELECT * FROM transactions WHERE category = ? ORDER BY date DESC",
            (category.value,)
        ).fetchall()
        return [Transaction.from_dict(dict(r)) for r in rows]

    def get_by_date_range(self, start: str, end: str) -> List[Transaction]:
        rows = self.conn.execute(
            "SELECT * FROM transactions WHERE date BETWEEN ? AND ? ORDER BY date DESC",
            (start, end)
        ).fetchall()
        return [Transaction.from_dict(dict(r)) for r in rows]

    def get_by_month(self, year_month: str) -> List[Transaction]:
        """year_month format: '2024-01'"""
        rows = self.conn.execute(
            "SELECT * FROM transactions WHERE date LIKE ? ORDER BY date DESC",
            (f"{year_month}%",)
        ).fetchall()
        return [Transaction.from_dict(dict(r)) for r in rows]

    def update(self, tx: Transaction) -> Transaction:
        tx.validate()
        self.conn.execute(
            """UPDATE transactions SET amount=?, type=?, category=?, description=?, date=?
               WHERE id=?""",
            (tx.amount, tx.type.value, tx.category.value, tx.description, tx.date, tx.id)
        )
        self.conn.commit()
        return tx

    def delete(self, tx_id: str) -> bool:
        cur = self.conn.execute("DELETE FROM transactions WHERE id = ?", (tx_id,))
        self.conn.commit()
        return cur.rowcount > 0

    def get_total(self, tx_type: TransactionType, month: Optional[str] = None) -> float:
        if month:
            row = self.conn.execute(
                "SELECT COALESCE(SUM(amount),0) as total FROM transactions WHERE type=? AND date LIKE ?",
                (tx_type.value, f"{month}%")
            ).fetchone()
        else:
            row = self.conn.execute(
                "SELECT COALESCE(SUM(amount),0) as total FROM transactions WHERE type=?",
                (tx_type.value,)
            ).fetchone()
        return float(row["total"])

    def get_category_totals(self, month: Optional[str] = None) -> dict:
        if month:
            rows = self.conn.execute(
                """SELECT category, SUM(amount) as total FROM transactions
                   WHERE type='expense' AND date LIKE ?
                   GROUP BY category ORDER BY total DESC""",
                (f"{month}%",)
            ).fetchall()
        else:
            rows = self.conn.execute(
                """SELECT category, SUM(amount) as total FROM transactions
                   WHERE type='expense'
                   GROUP BY category ORDER BY total DESC"""
            ).fetchall()
        return {r["category"]: float(r["total"]) for r in rows}


# ─── BUDGET REPOSITORY ────────────────────────────────────────────────────────

class BudgetRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def create(self, budget: Budget) -> Budget:
        budget.validate()
        self.conn.execute(
            """INSERT OR REPLACE INTO budgets (id, category, month, limit_amt, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (budget.id, budget.category.value, budget.month, budget.limit, budget.created_at)
        )
        self.conn.commit()
        return budget

    def get_by_id(self, budget_id: str) -> Optional[Budget]:
        row = self.conn.execute(
            "SELECT * FROM budgets WHERE id = ?", (budget_id,)
        ).fetchone()
        if not row:
            return None
        d = dict(row); d["limit"] = d.pop("limit_amt")
        return Budget.from_dict(d)

    def get_all(self) -> List[Budget]:
        rows = self.conn.execute("SELECT * FROM budgets ORDER BY month DESC").fetchall()
        result = []
        for r in rows:
            d = dict(r); d["limit"] = d.pop("limit_amt")
            result.append(Budget.from_dict(d))
        return result

    def get_by_month(self, month: str) -> List[Budget]:
        rows = self.conn.execute(
            "SELECT * FROM budgets WHERE month = ?", (month,)
        ).fetchall()
        result = []
        for r in rows:
            d = dict(r); d["limit"] = d.pop("limit_amt")
            result.append(Budget.from_dict(d))
        return result

    def get_by_category_month(self, category: Category, month: str) -> Optional[Budget]:
        row = self.conn.execute(
            "SELECT * FROM budgets WHERE category=? AND month=?",
            (category.value, month)
        ).fetchone()
        if not row:
            return None
        d = dict(row); d["limit"] = d.pop("limit_amt")
        return Budget.from_dict(d)

    def update(self, budget: Budget) -> Budget:
        budget.validate()
        self.conn.execute(
            "UPDATE budgets SET limit_amt=?, month=? WHERE id=?",
            (budget.limit, budget.month, budget.id)
        )
        self.conn.commit()
        return budget

    def delete(self, budget_id: str) -> bool:
        cur = self.conn.execute("DELETE FROM budgets WHERE id = ?", (budget_id,))
        self.conn.commit()
        return cur.rowcount > 0


# ─── GOAL REPOSITORY ──────────────────────────────────────────────────────────

class GoalRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def create(self, goal: SavingsGoal) -> SavingsGoal:
        goal.validate()
        self.conn.execute(
            """INSERT INTO savings_goals (id, name, target, current, deadline, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (goal.id, goal.name, goal.target, goal.current,
             goal.deadline, goal.status.value, goal.created_at)
        )
        self.conn.commit()
        return goal

    def get_by_id(self, goal_id: str) -> Optional[SavingsGoal]:
        row = self.conn.execute(
            "SELECT * FROM savings_goals WHERE id = ?", (goal_id,)
        ).fetchone()
        return SavingsGoal.from_dict(dict(row)) if row else None

    def get_all(self) -> List[SavingsGoal]:
        rows = self.conn.execute("SELECT * FROM savings_goals ORDER BY created_at DESC").fetchall()
        return [SavingsGoal.from_dict(dict(r)) for r in rows]

    def get_by_status(self, status: GoalStatus) -> List[SavingsGoal]:
        rows = self.conn.execute(
            "SELECT * FROM savings_goals WHERE status = ? ORDER BY created_at DESC",
            (status.value,)
        ).fetchall()
        return [SavingsGoal.from_dict(dict(r)) for r in rows]

    def update(self, goal: SavingsGoal) -> SavingsGoal:
        goal.validate()
        self.conn.execute(
            """UPDATE savings_goals SET name=?, target=?, current=?, deadline=?, status=?
               WHERE id=?""",
            (goal.name, goal.target, goal.current, goal.deadline, goal.status.value, goal.id)
        )
        self.conn.commit()
        return goal

    def contribute(self, goal_id: str, amount: float) -> Optional[SavingsGoal]:
        goal = self.get_by_id(goal_id)
        if not goal:
            return None
        goal.current = min(goal.current + amount, goal.target)
        if goal.current >= goal.target:
            goal.status = GoalStatus.COMPLETED
        return self.update(goal)

    def delete(self, goal_id: str) -> bool:
        cur = self.conn.execute("DELETE FROM savings_goals WHERE id = ?", (goal_id,))
        self.conn.commit()
        return cur.rowcount > 0


# ─── INSIGHT REPOSITORY ───────────────────────────────────────────────────────

class InsightRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def create(self, insight: AIInsight) -> AIInsight:
        self.conn.execute(
            """INSERT INTO ai_insights (id, type, severity, title, message, generated_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (insight.id, insight.type.value, insight.severity.value,
             insight.title, insight.message, insight.generated_at)
        )
        self.conn.commit()
        return insight

    def get_all(self, limit: int = 50) -> List[AIInsight]:
        rows = self.conn.execute(
            "SELECT * FROM ai_insights ORDER BY generated_at DESC LIMIT ?", (limit,)
        ).fetchall()
        return [AIInsight.from_dict(dict(r)) for r in rows]

    def delete_old(self, keep: int = 20):
        self.conn.execute(
            """DELETE FROM ai_insights WHERE id NOT IN
               (SELECT id FROM ai_insights ORDER BY generated_at DESC LIMIT ?)""",
            (keep,)
        )
        self.conn.commit()

    def clear(self):
        self.conn.execute("DELETE FROM ai_insights")
        self.conn.commit()

"""
PocketPilot — Backend Main Entry Point
Unified service layer that wires all engines together.
Frontend calls this via the JSON bridge (service_adapter.py).
"""

import json
from pathlib import Path
from typing import Optional

from backend.database.connection import initialize_db
from backend.database.repositories import (
    TransactionRepository, BudgetRepository, GoalRepository, InsightRepository
)
from backend.models.schemas import (
    Transaction, Budget, SavingsGoal,
    TransactionType, Category, GoalStatus
)
from backend.engines.logic_engines import TransactionEngine, BudgetEngine, GoalEngine
from backend.ai.insights_engine import AIInsightsEngine
from backend.voice.voice_parser import VoiceParser, classify_voice_intent
from backend.assistant.finance_assistant import FinanceAssistant


class PocketPilotService:
    """
    Single-entry-point service class.
    All public methods return plain dicts (JSON-serializable).
    """

    def __init__(self, db_path: Optional[Path] = None):
        self.conn   = initialize_db(db_path)
        self.tx_repo    = TransactionRepository(self.conn)
        self.budget_repo = BudgetRepository(self.conn)
        self.goal_repo  = GoalRepository(self.conn)
        self.insight_repo = InsightRepository(self.conn)

        self.tx_engine     = TransactionEngine(self.tx_repo)
        self.budget_engine = BudgetEngine(self.budget_repo, self.tx_repo)
        self.goal_engine   = GoalEngine(self.goal_repo)
        self.ai_engine     = AIInsightsEngine(self.tx_engine, self.budget_engine, self.goal_engine)
        self.voice_parser  = VoiceParser()
        self.assistant     = FinanceAssistant(
            self.tx_engine, self.budget_engine, self.goal_engine, self.ai_engine
        )

    # ─── TRANSACTIONS ────────────────────────────────────────────────────────

    def add_transaction(self, amount: float, type_: str, category: str,
                        description: str = "", date_str: str = "") -> dict:
        kwargs = dict(
            amount=amount,
            type=TransactionType(type_),
            category=Category(category),
            description=description,
        )
        if date_str:
            kwargs["date"] = date_str
        tx = Transaction(**kwargs)
        self.tx_repo.create(tx)
        return tx.to_dict()

    def get_transactions(self, limit: int = 100) -> list:
        return [t.to_dict() for t in self.tx_repo.get_all(limit)]

    def delete_transaction(self, tx_id: str) -> bool:
        return self.tx_repo.delete(tx_id)

    def get_dashboard(self, month: Optional[str] = None) -> dict:
        summary = self.tx_engine.monthly_summary(month)
        health  = self.ai_engine.financial_health_score(month)
        recent  = [t.to_dict() for t in self.tx_repo.get_all(5)]
        return {
            "summary": summary,
            "health":  health,
            "recent":  recent,
        }

    # ─── BUDGETS ─────────────────────────────────────────────────────────────

    def add_budget(self, category: str, limit: float, month: Optional[str] = None) -> dict:
        budget = Budget(
            category=Category(category),
            limit=limit,
            **({"month": month} if month else {})
        )
        self.budget_repo.create(budget)
        return budget.to_dict()

    def get_budgets(self, month: Optional[str] = None) -> list:
        if month:
            budgets = self.budget_repo.get_by_month(month)
        else:
            budgets = self.budget_repo.get_all()
        return [b.to_dict() for b in budgets]

    def get_budget_utilizations(self, month: Optional[str] = None) -> list:
        return self.budget_engine.all_utilizations(month)

    def delete_budget(self, budget_id: str) -> bool:
        return self.budget_repo.delete(budget_id)

    # ─── GOALS ───────────────────────────────────────────────────────────────

    def add_goal(self, name: str, target: float, deadline: Optional[str] = None) -> dict:
        goal = SavingsGoal(name=name, target=target, deadline=deadline)
        self.goal_repo.create(goal)
        return goal.to_dict()

    def get_goals(self) -> list:
        return [g.to_dict() for g in self.goal_repo.get_all()]

    def get_goals_progress(self) -> list:
        return [p for p in self.goal_engine.all_progress() if p]

    def contribute_to_goal(self, goal_id: str, amount: float) -> Optional[dict]:
        goal = self.goal_repo.contribute(goal_id, amount)
        return goal.to_dict() if goal else None

    def delete_goal(self, goal_id: str) -> bool:
        return self.goal_repo.delete(goal_id)

    # ─── AI INSIGHTS ─────────────────────────────────────────────────────────

    def generate_insights(self, month: Optional[str] = None) -> list:
        insights = self.ai_engine.generate_all_insights(month)
        saved    = []
        self.insight_repo.clear()
        for ins in insights:
            self.insight_repo.create(ins)
            saved.append(ins.to_dict())
        return saved

    def get_insights(self) -> list:
        return [i.to_dict() for i in self.insight_repo.get_all()]

    def get_health_score(self, month: Optional[str] = None) -> dict:
        return self.ai_engine.financial_health_score(month)

    # ─── VOICE ───────────────────────────────────────────────────────────────

    def process_voice_input(self, text: str) -> dict:
        """
        Routes voice input to either transaction parser or assistant Q&A.
        Returns unified response.
        """
        intent = classify_voice_intent(text)

        if intent == "transaction":
            result = self.voice_parser.parse(text)
            if result.get("success"):
                tx = self.add_transaction(
                    amount=result["amount"],
                    type_=result["type"],
                    category=result["category"],
                    description=result["description"],
                )
                return {
                    "mode":     "transaction",
                    "success":  True,
                    "message":  (
                        f"Added {result['type']}: ₱{result['amount']:,.2f} "
                        f"for {result['category']}"
                    ),
                    "transaction": tx,
                }
            else:
                return {
                    "mode":    "transaction",
                    "success": False,
                    "message": result.get("error", "Could not parse transaction"),
                }
        else:
            answer = self.assistant.ask(text)
            return {
                "mode":     "assistant",
                "success":  True,
                "message":  answer["response"],
                "intent":   answer["intent"],
                "data":     answer["data"],
            }

    def ask_assistant(self, text: str) -> dict:
        return self.assistant.ask(text)


# ─── SINGLETON ───────────────────────────────────────────────────────────────

_service: Optional[PocketPilotService] = None

def get_service() -> PocketPilotService:
    global _service
    if _service is None:
        _service = PocketPilotService()
    return _service


if __name__ == "__main__":
    svc = PocketPilotService()

    # Seed demo data
    svc.add_transaction(50000, "income", "salary", "Monthly salary")
    svc.add_transaction(500,  "expense", "food",      "Lunch at canteen")
    svc.add_transaction(200,  "expense", "transport", "Grab to work")
    svc.add_transaction(15000,"expense", "housing",   "Rent")
    svc.add_transaction(3000, "expense", "food",      "Weekly groceries")
    svc.add_transaction(1500, "expense", "utilities", "Electric bill")
    svc.add_budget("food",      5000)
    svc.add_budget("transport", 3000)
    svc.add_budget("housing",   15000)
    svc.add_goal("Emergency Fund", 100000, "2025-12-31")
    svc.add_goal("Laptop",         50000,  "2025-06-30")

    print("=== Dashboard ===")
    print(json.dumps(svc.get_dashboard(), indent=2))

    print("\n=== AI Insights ===")
    for ins in svc.generate_insights():
        print(f"[{ins['type'].upper()}] {ins['title']}: {ins['message']}")

    print("\n=== Voice: Transaction ===")
    r = svc.process_voice_input("I spent 350 on food")
    print(r["message"])

    print("\n=== Voice: Assistant ===")
    r = svc.process_voice_input("What's my balance?")
    print(r["message"])

    print("\n=== Assistant: Top Category ===")
    r = svc.ask_assistant("What's my top spending category?")
    print(r["response"])

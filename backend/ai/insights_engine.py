"""
PocketPilot — AI Insights Engine (Rule-Based, 100% Offline)
Generates financial insights, health scores, warnings, recommendations
NO ML, NO external APIs — pure deterministic logic
"""

from datetime import date
from typing import List, Dict, Optional
from backend.models.schemas import AIInsight, InsightType, InsightSeverity
from backend.engines.logic_engines import TransactionEngine, BudgetEngine, GoalEngine


CURRENCY = "₱"


class AIInsightsEngine:
    """
    Rule-based engine that analyzes financial data and generates actionable insights.
    All logic is deterministic and runs entirely offline.
    """

    def __init__(
        self,
        tx_engine:     TransactionEngine,
        budget_engine: BudgetEngine,
        goal_engine:   GoalEngine,
    ):
        self.tx      = tx_engine
        self.budget  = budget_engine
        self.goals   = goal_engine

    # ─── HEALTH SCORE ────────────────────────────────────────────────────────

    def financial_health_score(self, month: Optional[str] = None) -> Dict:
        """
        Computes a 0–100 financial health score from multiple rule factors.
        """
        month   = month or date.today().strftime("%Y-%m")
        score   = 100
        reasons = []

        income   = self.tx.total_income(month)
        expenses = self.tx.total_expenses(month)
        balance  = income - expenses

        # Rule 1: Expenses > income
        if income > 0 and expenses > income:
            deduct  = min(40, int(((expenses - income) / income) * 100))
            score  -= deduct
            reasons.append(f"Expenses exceed income by {CURRENCY}{abs(balance):,.2f}")

        # Rule 2: Savings rate
        savings_rate = self.tx.savings_rate(month)
        if income == 0:
            score -= 20
            reasons.append("No income recorded this month")
        elif savings_rate < 5:
            score -= 25
            reasons.append(f"Savings rate critically low: {savings_rate:.1f}%")
        elif savings_rate < 10:
            score -= 15
            reasons.append(f"Savings rate below 10%: {savings_rate:.1f}%")
        elif savings_rate < 20:
            score -= 5

        # Rule 3: Category dominance (any category > 40% of expenses)
        cats = self.tx.category_breakdown(month)
        if expenses > 0 and cats:
            for cat, amt in cats.items():
                pct = (amt / expenses) * 100
                if pct > 60:
                    score -= 15
                    reasons.append(f"{cat.capitalize()} takes {pct:.0f}% of expenses")
                    break
                elif pct > 40:
                    score -= 8
                    reasons.append(f"{cat.capitalize()} takes {pct:.0f}% of expenses")
                    break

        # Rule 4: Budget overspending
        over = self.budget.overspent_categories(month)
        if len(over) >= 3:
            score -= 15
            reasons.append(f"Overspending in {len(over)} budget categories")
        elif len(over) >= 1:
            score -= 7
            reasons.append(f"Overspending in {over[0]['category']}")

        # Rule 5: Zero transactions (no data = unknown health)
        summary = self.tx.monthly_summary(month)
        if summary["tx_count"] == 0:
            return {
                "score":   0,
                "grade":   "N/A",
                "month":   month,
                "reasons": ["No transactions recorded yet"],
            }

        score = max(0, min(100, score))

        if score >= 85:
            grade = "Excellent"
        elif score >= 70:
            grade = "Good"
        elif score >= 50:
            grade = "Fair"
        elif score >= 30:
            grade = "Poor"
        else:
            grade = "Critical"

        return {
            "score":   score,
            "grade":   grade,
            "month":   month,
            "reasons": reasons if reasons else ["Finances look healthy!"],
        }

    # ─── INSIGHT GENERATORS ──────────────────────────────────────────────────

    def generate_weekly_insights(self) -> List[AIInsight]:
        summary = self.tx.weekly_summary()
        insights = []

        if summary["tx_count"] == 0:
            return []

        # High spending week
        if summary["expenses"] > summary["income"] and summary["income"] > 0:
            insights.append(AIInsight(
                type=InsightType.WARNING,
                severity=InsightSeverity.HIGH,
                title="Spending Exceeds Income This Week",
                message=(
                    f"You spent {CURRENCY}{summary['expenses']:,.2f} but earned "
                    f"{CURRENCY}{summary['income']:,.2f} this week. "
                    f"Consider reducing discretionary spending."
                )
            ))

        # Top spending category
        if summary["top_category"]:
            cat   = summary["top_category"]
            amt   = summary["categories"].get(cat, 0)
            pct   = (amt / summary["expenses"] * 100) if summary["expenses"] > 0 else 0
            if pct > 50:
                insights.append(AIInsight(
                    type=InsightType.WARNING,
                    severity=InsightSeverity.MEDIUM,
                    title=f"{cat.capitalize()} Dominates This Week",
                    message=(
                        f"{CURRENCY}{amt:,.2f} ({pct:.0f}% of expenses) went to {cat}. "
                        f"This category is unusually dominant."
                    )
                ))

        # Positive: saved money
        if summary["balance"] > 0:
            insights.append(AIInsight(
                type=InsightType.ACHIEVEMENT,
                severity=InsightSeverity.LOW,
                title="Positive Weekly Balance",
                message=(
                    f"Great job! You saved {CURRENCY}{summary['balance']:,.2f} this week. "
                    f"Keep up the momentum."
                )
            ))

        return insights

    def generate_monthly_insights(self, month: Optional[str] = None) -> List[AIInsight]:
        month   = month or date.today().strftime("%Y-%m")
        summary = self.tx.monthly_summary(month)
        insights = []

        if summary["tx_count"] == 0:
            return [AIInsight(
                type=InsightType.SUMMARY,
                severity=InsightSeverity.LOW,
                title="No Transactions This Month",
                message="Start tracking your income and expenses to get personalized insights."
            )]

        # Monthly summary insight
        insights.append(AIInsight(
            type=InsightType.SUMMARY,
            severity=InsightSeverity.LOW,
            title=f"Monthly Summary — {month}",
            message=(
                f"Income: {CURRENCY}{summary['income']:,.2f} | "
                f"Expenses: {CURRENCY}{summary['expenses']:,.2f} | "
                f"Balance: {CURRENCY}{summary['balance']:,.2f} | "
                f"Savings Rate: {summary['savings_rate']:.1f}%"
            )
        ))

        # Savings rate warning
        if summary["savings_rate"] < 10 and summary["income"] > 0:
            insights.append(AIInsight(
                type=InsightType.RECOMMENDATION,
                severity=InsightSeverity.HIGH,
                title="Low Savings Rate",
                message=(
                    f"Your savings rate is {summary['savings_rate']:.1f}%, "
                    f"below the recommended 20%. Try to save at least "
                    f"{CURRENCY}{summary['income'] * 0.2:,.2f} per month."
                )
            ))

        # Category dominance
        if summary["expenses"] > 0 and summary["categories"]:
            for cat, amt in summary["categories"].items():
                pct = (amt / summary["expenses"]) * 100
                if pct > 40:
                    insights.append(AIInsight(
                        type=InsightType.WARNING,
                        severity=InsightSeverity.MEDIUM,
                        title=f"High {cat.capitalize()} Spending",
                        message=(
                            f"{cat.capitalize()} accounts for {pct:.0f}% of your expenses "
                            f"({CURRENCY}{amt:,.2f}). Consider if this aligns with your priorities."
                        )
                    ))
                    break

        # Budget overspending
        over = self.budget.overspent_categories(month)
        for item in over:
            insights.append(AIInsight(
                type=InsightType.WARNING,
                severity=InsightSeverity.HIGH,
                title=f"Budget Exceeded: {item['category'].capitalize()}",
                message=(
                    f"You spent {CURRENCY}{item['spent']:,.2f} on {item['category']} "
                    f"against a budget of {CURRENCY}{item['limit']:,.2f} "
                    f"({item['utilization']:.0f}% used)."
                )
            ))

        # Health score recommendation
        health = self.financial_health_score(month)
        if health["score"] < 50:
            insights.append(AIInsight(
                type=InsightType.RECOMMENDATION,
                severity=InsightSeverity.HIGH,
                title=f"Financial Health: {health['grade']} ({health['score']}/100)",
                message=(
                    "Your financial health needs attention. "
                    + " | ".join(health["reasons"])
                )
            ))

        return insights

    def generate_spending_warnings(self, month: Optional[str] = None) -> List[AIInsight]:
        month    = month or date.today().strftime("%Y-%m")
        insights = []

        over = self.budget.overspent_categories(month)
        for item in over:
            excess = item["spent"] - item["limit"]
            insights.append(AIInsight(
                type=InsightType.WARNING,
                severity=InsightSeverity.HIGH,
                title=f"⚠️ Over Budget: {item['category'].capitalize()}",
                message=(
                    f"Exceeded by {CURRENCY}{excess:,.2f}. "
                    f"Spent {CURRENCY}{item['spent']:,.2f} / "
                    f"Budget {CURRENCY}{item['limit']:,.2f}."
                )
            ))

        # Near-limit warnings (80–100%)
        all_utils = self.budget.all_utilizations(month)
        for item in all_utils:
            if 80 <= item["utilization"] < 100:
                insights.append(AIInsight(
                    type=InsightType.WARNING,
                    severity=InsightSeverity.MEDIUM,
                    title=f"Approaching Limit: {item['category'].capitalize()}",
                    message=(
                        f"{item['utilization']:.0f}% of {item['category']} budget used. "
                        f"Only {CURRENCY}{item['remaining']:,.2f} remaining."
                    )
                ))

        return insights

    def generate_savings_recommendations(self) -> List[AIInsight]:
        insights = []
        month    = date.today().strftime("%Y-%m")
        income   = self.tx.total_income(month)
        expenses = self.tx.total_expenses(month)
        rate     = self.tx.savings_rate(month)

        if income == 0:
            return []

        recommended_savings = income * 0.20

        if rate < 10:
            insights.append(AIInsight(
                type=InsightType.RECOMMENDATION,
                severity=InsightSeverity.HIGH,
                title="Boost Your Savings Rate",
                message=(
                    f"You're saving {rate:.1f}% of income. "
                    f"Aim for 20% ({CURRENCY}{recommended_savings:,.2f}/month). "
                    f"Try cutting non-essential expenses by "
                    f"{CURRENCY}{recommended_savings - (income - expenses):,.2f}."
                )
            ))
        elif rate < 20:
            insights.append(AIInsight(
                type=InsightType.RECOMMENDATION,
                severity=InsightSeverity.MEDIUM,
                title="Increase Savings to 20%",
                message=(
                    f"Good start at {rate:.1f}%. "
                    f"Increase by {CURRENCY}{recommended_savings - (income - expenses):,.2f}/month "
                    f"to reach the 20% goal."
                )
            ))
        else:
            insights.append(AIInsight(
                type=InsightType.ACHIEVEMENT,
                severity=InsightSeverity.LOW,
                title="Excellent Savings Rate!",
                message=(
                    f"You're saving {rate:.1f}% of your income — above the 20% target. "
                    f"Consider investing the surplus for long-term growth."
                )
            ))

        # Goal-based recommendations
        goals = self.goals.all_progress()
        active = [g for g in goals if g and g["status"] == "active"]
        if active:
            near = [g for g in active if g["progress_pct"] >= 80]
            for g in near:
                insights.append(AIInsight(
                    type=InsightType.ACHIEVEMENT,
                    severity=InsightSeverity.LOW,
                    title=f"Almost There: {g['name']}",
                    message=(
                        f"You're {g['progress_pct']:.0f}% of the way to your goal! "
                        f"Only {CURRENCY}{g['remaining']:,.2f} left to go."
                    )
                ))

        return insights

    def generate_all_insights(self, month: Optional[str] = None) -> List[AIInsight]:
        """Master generator — produces complete insight set"""
        insights = []
        insights += self.generate_monthly_insights(month)
        insights += self.generate_spending_warnings(month)
        insights += self.generate_savings_recommendations()
        insights += self.generate_weekly_insights()

        # Deduplicate by title
        seen   = set()
        unique = []
        for ins in insights:
            if ins.title not in seen:
                seen.add(ins.title)
                unique.append(ins)

        return unique

"""
PocketPilot — Data Models & Schemas
Strict validation, enums, SQLite-compatible schema mapping
"""

from dataclasses import dataclass, field
from datetime import datetime, date
from enum import Enum
from typing import Optional, List
import uuid


# ─── ENUMS ───────────────────────────────────────────────────────────────────

class TransactionType(str, Enum):
    INCOME  = "income"
    EXPENSE = "expense"


class Category(str, Enum):
    FOOD          = "food"
    TRANSPORT     = "transport"
    HOUSING       = "housing"
    ENTERTAINMENT = "entertainment"
    HEALTH        = "health"
    EDUCATION     = "education"
    SHOPPING      = "shopping"
    UTILITIES     = "utilities"
    SAVINGS       = "savings"
    SALARY        = "salary"
    FREELANCE     = "freelance"
    INVESTMENT    = "investment"
    OTHER         = "other"


class InsightType(str, Enum):
    WARNING        = "warning"
    RECOMMENDATION = "recommendation"
    SUMMARY        = "summary"
    ACHIEVEMENT    = "achievement"


class InsightSeverity(str, Enum):
    LOW    = "low"
    MEDIUM = "medium"
    HIGH   = "high"


class GoalStatus(str, Enum):
    ACTIVE    = "active"
    COMPLETED = "completed"
    PAUSED    = "paused"


# ─── MODELS ──────────────────────────────────────────────────────────────────

@dataclass
class Transaction:
    amount:       float
    type:         TransactionType
    category:     Category
    description:  str               = ""
    date:         str               = field(default_factory=lambda: date.today().isoformat())
    id:           str               = field(default_factory=lambda: str(uuid.uuid4()))
    created_at:   str               = field(default_factory=lambda: datetime.now().isoformat())

    def validate(self):
        if self.amount <= 0:
            raise ValueError("Amount must be positive")
        if not isinstance(self.type, TransactionType):
            raise ValueError(f"Invalid type: {self.type}")
        if not isinstance(self.category, Category):
            raise ValueError(f"Invalid category: {self.category}")
        return True

    def to_dict(self) -> dict:
        return {
            "id":          self.id,
            "amount":      self.amount,
            "type":        self.type.value,
            "category":    self.category.value,
            "description": self.description,
            "date":        self.date,
            "created_at":  self.created_at,
        }

    @classmethod
    def from_dict(cls, d: dict) -> "Transaction":
        return cls(
            id=d["id"],
            amount=float(d["amount"]),
            type=TransactionType(d["type"]),
            category=Category(d["category"]),
            description=d.get("description", ""),
            date=d["date"],
            created_at=d.get("created_at", datetime.now().isoformat()),
        )


@dataclass
class Budget:
    category:     Category
    limit:        float
    month:        str               = field(default_factory=lambda: date.today().strftime("%Y-%m"))
    id:           str               = field(default_factory=lambda: str(uuid.uuid4()))
    created_at:   str               = field(default_factory=lambda: datetime.now().isoformat())

    def validate(self):
        if self.limit <= 0:
            raise ValueError("Budget limit must be positive")
        return True

    def to_dict(self) -> dict:
        return {
            "id":         self.id,
            "category":   self.category.value,
            "limit":      self.limit,
            "month":      self.month,
            "created_at": self.created_at,
        }

    @classmethod
    def from_dict(cls, d: dict) -> "Budget":
        return cls(
            id=d["id"],
            category=Category(d["category"]),
            limit=float(d["limit"]),
            month=d["month"],
            created_at=d.get("created_at", datetime.now().isoformat()),
        )


@dataclass
class SavingsGoal:
    name:         str
    target:       float
    current:      float            = 0.0
    deadline:     Optional[str]    = None
    status:       GoalStatus       = GoalStatus.ACTIVE
    id:           str              = field(default_factory=lambda: str(uuid.uuid4()))
    created_at:   str              = field(default_factory=lambda: datetime.now().isoformat())

    def validate(self):
        if self.target <= 0:
            raise ValueError("Target must be positive")
        if self.current < 0:
            raise ValueError("Current amount cannot be negative")
        if not self.name.strip():
            raise ValueError("Goal name required")
        return True

    def progress_pct(self) -> float:
        if self.target == 0:
            return 0.0
        return min(round((self.current / self.target) * 100, 2), 100.0)

    def to_dict(self) -> dict:
        return {
            "id":         self.id,
            "name":       self.name,
            "target":     self.target,
            "current":    self.current,
            "deadline":   self.deadline,
            "status":     self.status.value,
            "created_at": self.created_at,
        }

    @classmethod
    def from_dict(cls, d: dict) -> "SavingsGoal":
        return cls(
            id=d["id"],
            name=d["name"],
            target=float(d["target"]),
            current=float(d["current"]),
            deadline=d.get("deadline"),
            status=GoalStatus(d.get("status", "active")),
            created_at=d.get("created_at", datetime.now().isoformat()),
        )


@dataclass
class AIInsight:
    type:         InsightType
    severity:     InsightSeverity
    title:        str
    message:      str
    generated_at: str              = field(default_factory=lambda: datetime.now().isoformat())
    id:           str              = field(default_factory=lambda: str(uuid.uuid4()))

    def to_dict(self) -> dict:
        return {
            "id":           self.id,
            "type":         self.type.value,
            "severity":     self.severity.value,
            "title":        self.title,
            "message":      self.message,
            "generated_at": self.generated_at,
        }

    @classmethod
    def from_dict(cls, d: dict) -> "AIInsight":
        return cls(
            id=d["id"],
            type=InsightType(d["type"]),
            severity=InsightSeverity(d["severity"]),
            title=d["title"],
            message=d["message"],
            generated_at=d.get("generated_at", datetime.now().isoformat()),
        )

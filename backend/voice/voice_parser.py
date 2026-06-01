"""
PocketPilot — Voice Parser (Transaction Mode)
Regex + keyword parsing for natural language transaction input
100% offline, no ML, no APIs
"""

import re
from typing import Optional, Dict
from backend.models.schemas import TransactionType, Category


# ─── KEYWORD MAPS ─────────────────────────────────────────────────────────────

EXPENSE_KEYWORDS = [
    "spent", "spend", "paid", "pay", "bought", "buy", "purchased",
    "used", "cost", "costs", "expense", "charged", "withdrew",
    "nagbayad", "nagastos", "bumili", "gastos",
]

INCOME_KEYWORDS = [
    "received", "receive", "earned", "earn", "got", "get",
    "income", "salary", "paid me", "deposited", "deposit",
    "natanggap", "kita", "sweldo",
]

CATEGORY_MAP: Dict[str, Category] = {
    # Food
    "food":        Category.FOOD,
    "eat":         Category.FOOD,
    "eating":      Category.FOOD,
    "meal":        Category.FOOD,
    "meals":       Category.FOOD,
    "lunch":       Category.FOOD,
    "dinner":      Category.FOOD,
    "breakfast":   Category.FOOD,
    "snack":       Category.FOOD,
    "grocery":     Category.FOOD,
    "groceries":   Category.FOOD,
    "restaurant":  Category.FOOD,
    "coffee":      Category.FOOD,
    "pagkain":     Category.FOOD,

    # Transport
    "transport":   Category.TRANSPORT,
    "jeep":        Category.TRANSPORT,
    "jeepney":     Category.TRANSPORT,
    "grab":        Category.TRANSPORT,
    "uber":        Category.TRANSPORT,
    "bus":         Category.TRANSPORT,
    "taxi":        Category.TRANSPORT,
    "gas":         Category.TRANSPORT,
    "fuel":        Category.TRANSPORT,
    "fare":        Category.TRANSPORT,
    "mrt":         Category.TRANSPORT,
    "lrt":         Category.TRANSPORT,
    "commute":     Category.TRANSPORT,
    "travel":      Category.TRANSPORT,
    "pamasahe":    Category.TRANSPORT,

    # Housing
    "rent":        Category.HOUSING,
    "housing":     Category.HOUSING,
    "house":       Category.HOUSING,
    "condo":       Category.HOUSING,
    "apartment":   Category.HOUSING,
    "landlord":    Category.HOUSING,

    # Entertainment
    "entertainment": Category.ENTERTAINMENT,
    "movie":       Category.ENTERTAINMENT,
    "cinema":      Category.ENTERTAINMENT,
    "netflix":     Category.ENTERTAINMENT,
    "spotify":     Category.ENTERTAINMENT,
    "game":        Category.ENTERTAINMENT,
    "gaming":      Category.ENTERTAINMENT,
    "drinks":      Category.ENTERTAINMENT,
    "bar":         Category.ENTERTAINMENT,
    "fun":         Category.ENTERTAINMENT,
    "libangan":    Category.ENTERTAINMENT,

    # Health
    "health":      Category.HEALTH,
    "medicine":    Category.HEALTH,
    "doctor":      Category.HEALTH,
    "hospital":    Category.HEALTH,
    "pharmacy":    Category.HEALTH,
    "clinic":      Category.HEALTH,
    "medical":     Category.HEALTH,
    "gamot":       Category.HEALTH,

    # Education
    "education":   Category.EDUCATION,
    "school":      Category.EDUCATION,
    "tuition":     Category.EDUCATION,
    "books":       Category.EDUCATION,
    "course":      Category.EDUCATION,
    "training":    Category.EDUCATION,
    "paaralan":    Category.EDUCATION,

    # Shopping
    "shopping":    Category.SHOPPING,
    "clothes":     Category.SHOPPING,
    "clothing":    Category.SHOPPING,
    "shoes":       Category.SHOPPING,
    "mall":        Category.SHOPPING,
    "online":      Category.SHOPPING,
    "lazada":      Category.SHOPPING,
    "shopee":      Category.SHOPPING,

    # Utilities
    "utilities":   Category.UTILITIES,
    "electric":    Category.UTILITIES,
    "electricity": Category.UTILITIES,
    "water":       Category.UTILITIES,
    "internet":    Category.UTILITIES,
    "wifi":        Category.UTILITIES,
    "phone":       Category.UTILITIES,
    "bill":        Category.UTILITIES,
    "bills":       Category.UTILITIES,
    "meralco":     Category.UTILITIES,
    "kuryente":    Category.UTILITIES,

    # Income categories
    "salary":      Category.SALARY,
    "sweldo":      Category.SALARY,
    "paycheck":    Category.SALARY,
    "payroll":     Category.SALARY,
    "freelance":   Category.FREELANCE,
    "freelancing": Category.FREELANCE,
    "project":     Category.FREELANCE,
    "investment":  Category.INVESTMENT,
    "dividends":   Category.INVESTMENT,
    "interest":    Category.INVESTMENT,
    "savings":     Category.SAVINGS,
}

# Patterns for amount detection
AMOUNT_PATTERNS = [
    r'(?:php|₱|p)\s*(\d+(?:[,]\d{3})*(?:\.\d{1,2})?)',  # ₱200, PHP 1,000
    r'(\d+(?:[,]\d{3})*(?:\.\d{1,2})?)\s*(?:php|₱|p)\b',  # 200 PHP
    r'(\d+(?:[,]\d{3})*(?:\.\d{1,2})?)',                    # plain number
]


class VoiceParser:
    """
    Parses natural language transaction commands into structured data.

    Examples:
        "I spent 200 on food"       → {type: expense, amount: 200, category: food}
        "received 50000 salary"     → {type: income, amount: 50000, category: salary}
        "bought groceries for 500"  → {type: expense, amount: 500, category: food}
    """

    def parse(self, text: str) -> Dict:
        if not text or not text.strip():
            return self._error("Empty input")

        text_lower = text.lower().strip()

        tx_type  = self._detect_type(text_lower)
        amount   = self._extract_amount(text_lower)
        category = self._detect_category(text_lower, tx_type)

        if amount is None:
            return self._error(f"Could not find an amount in: '{text}'")

        description = self._clean_description(text)

        return {
            "success":     True,
            "type":        tx_type.value,
            "amount":      amount,
            "category":    category.value,
            "description": description,
            "raw":         text,
        }

    def _detect_type(self, text: str) -> TransactionType:
        for kw in INCOME_KEYWORDS:
            if kw in text:
                return TransactionType.INCOME
        for kw in EXPENSE_KEYWORDS:
            if kw in text:
                return TransactionType.EXPENSE
        # Default: if amount mentioned, guess expense
        return TransactionType.EXPENSE

    def _extract_amount(self, text: str) -> Optional[float]:
        # Remove commas for parsing
        text_clean = text.replace(",", "")
        for pattern in AMOUNT_PATTERNS:
            match = re.search(pattern, text_clean, re.IGNORECASE)
            if match:
                try:
                    return float(match.group(1))
                except (ValueError, IndexError):
                    continue
        return None

    def _detect_category(self, text: str, tx_type: TransactionType) -> Category:
        for keyword, cat in CATEGORY_MAP.items():
            if re.search(r'\b' + re.escape(keyword) + r'\b', text):
                return cat

        # Default by type
        if tx_type == TransactionType.INCOME:
            return Category.SALARY
        return Category.OTHER

    def _clean_description(self, text: str) -> str:
        return text.strip().capitalize()

    def _error(self, msg: str) -> Dict:
        return {
            "success": False,
            "error":   msg,
        }

    def validate_parse_result(self, result: Dict) -> bool:
        if not result.get("success"):
            return False
        if result.get("amount", 0) <= 0:
            return False
        return True


# ─── INTENT CLASSIFIER (for routing between modes) ────────────────────────────

QUESTION_KEYWORDS = [
    "what", "how much", "show", "tell me", "what is", "what's",
    "balance", "total", "summary", "status", "how many",
    "magkano", "ano", "gaano",
]

def classify_voice_intent(text: str) -> str:
    """
    Returns 'transaction' or 'assistant' intent.
    Used to route voice input to the correct engine.
    """
    text_lower = text.lower().strip()

    for kw in QUESTION_KEYWORDS:
        if text_lower.startswith(kw) or f" {kw} " in f" {text_lower} ":
            return "assistant"

    for kw in (EXPENSE_KEYWORDS + INCOME_KEYWORDS):
        if kw in text_lower:
            return "transaction"

    # Contains question mark → assistant
    if "?" in text:
        return "assistant"

    return "transaction"

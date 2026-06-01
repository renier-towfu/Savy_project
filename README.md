# 📱 PocketPilot — Offline Personal Finance App

> An offline AI financial assistant inside a mobile app that runs in Expo Go, powered by a Python intelligence engine.

---

## 🗂 Project Structure

```
PocketPilot/
├── backend/                    ← Python intelligence engine
│   ├── models/
│   │   └── schemas.py          ← Transaction, Budget, Goal, Insight models
│   ├── database/
│   │   ├── connection.py       ← SQLite connection + migration system
│   │   └── repositories.py     ← CRUD repositories for all entities
│   ├── engines/
│   │   └── logic_engines.py    ← Transaction, Budget, Goal business logic
│   ├── ai/
│   │   └── insights_engine.py  ← Rule-based AI insights + health score
│   ├── voice/
│   │   └── voice_parser.py     ← Natural language transaction parser
│   ├── assistant/
│   │   └── finance_assistant.py ← Q&A engine (intent → response)
│   ├── main.py                 ← Unified service layer + demo runner
│   └── requirements.txt        ← stdlib only, no pip installs needed
│
├── frontend/                   ← React Native (Expo Go)
│   ├── App.tsx                 ← Root component
│   ├── package.json
│   ├── app.json                ← Expo config
│   ├── tsconfig.json
│   └── src/
│       ├── navigation/
│       │   └── AppNavigator.tsx ← Tab + stack navigation
│       ├── screens/
│       │   ├── DashboardScreen.tsx
│       │   ├── AddTransactionScreen.tsx  ← Manual + voice input
│       │   ├── TransactionsScreen.tsx
│       │   ├── BudgetScreen.tsx
│       │   ├── GoalsScreen.tsx
│       │   ├── InsightsScreen.tsx
│       │   └── AssistantScreen.tsx
│       ├── store/
│       │   └── index.ts        ← Zustand stores (5 stores)
│       ├── services/
│       │   └── serviceAdapter.ts ← Offline JS bridge (AsyncStorage)
│       └── utils/
│           └── theme.ts        ← Colors, fonts, spacing
│
└── shared/
    └── types.ts                ← TypeScript type contracts
```

---

## 🚀 Quick Start

### Backend (Python)

```bash
cd PocketPilot
python -m backend.main
```

No pip installs required — uses Python stdlib only (sqlite3, dataclasses, uuid, re).

### Frontend (Expo Go)

```bash
cd PocketPilot/frontend
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone.

---

## 🧠 Architecture

### Offline-First Design

- **100% offline** — no APIs, no cloud, no ML models
- Frontend uses **AsyncStorage** for persistence (mirrors Python backend logic in JS)
- Python backend is a standalone intelligence engine (can be used independently or via a local bridge)

### Backend Engines

| Engine | Purpose |
|--------|---------|
| `TransactionEngine` | Income/expense totals, balance, savings rate, category breakdown |
| `BudgetEngine` | Utilization %, overspending detection, monthly tracking |
| `GoalEngine` | Progress calculation, completion forecasting |
| `AIInsightsEngine` | Rule-based health score (0–100), warnings, recommendations |
| `VoiceParser` | Regex NLP → structured transaction data |
| `FinanceAssistant` | Intent classification → Q&A response pipeline |

### AI Insights Rules

| Rule | Trigger | Action |
|------|---------|--------|
| Expenses > income | Any period | High severity warning |
| Savings rate < 10% | Monthly | Score penalty + recommendation |
| Category > 40% of expenses | Monthly | Dominance warning |
| Budget overspent | Monthly | Category-specific warning |
| Budget at 80–100% | Monthly | Near-limit warning |
| Health score < 50 | Monthly | Critical recommendation |
| Goal ≥ 80% complete | Anytime | Achievement notification |

### Health Score (0–100)

Starts at 100, penalties applied:
- `-5 to -40`: expenses exceed income (proportional)
- `-25`: savings rate < 5%
- `-15`: savings rate < 10%
- `-15`: single category > 60% of expenses
- `-8`: single category > 40% of expenses
- `-15`: 3+ budget categories overspent
- `-7`: 1 budget category overspent

### Voice Parser — Supported Phrases

**Transaction mode:**
```
"I spent 200 on food"
"Bought groceries for 500"
"Paid 15000 rent"
"Received 50000 salary"
"Earned 3000 freelance"
"Nagbayad ng 200 sa pagkain"   ← Filipino support
```

**Assistant mode (auto-routed):**
```
"What's my balance?"
"How much did I spend this month?"
"What's my top spending category?"
"Show budget status"
"Financial health score?"
"What are my goals?"
"Monthly summary"
```

---

## 📱 Screens

| Screen | Features |
|--------|---------|
| **Dashboard** | Balance card, health score, savings rate bar, quick actions, recent transactions |
| **Add Transaction** | Manual form (type/category/amount) + Voice input mode with example suggestions |
| **Transactions** | Full list, filter by income/expense, swipe-to-delete |
| **Budget** | Category budgets, utilization bars, over/near/ok badges |
| **Goals** | Progress rings, contribute savings, deadline tracking |
| **Insights** | AI-generated insight cards (color-coded by severity), health score |
| **Assistant** | Chat interface, suggested questions, intent-based Q&A |

---

## 🏗 Zustand Stores

```typescript
useTransactionStore  // transactions, summary, fetchAll, addTransaction, delete
useBudgetStore       // budgets, utilizations, addBudget, fetchUtilizations
useGoalStore         // goals, progress, addGoal, contributeToGoal
useAIStore           // insights, healthScore, generateInsights
useAssistantStore    // messages, sendMessage, processVoice, clearMessages
```

---

## 🔧 Running the Python Backend Tests

```bash
cd PocketPilot
python -m backend.main     # Runs demo with seed data + prints results
```

Expected output:
```
=== Dashboard ===
{ summary: { income: 50000, expenses: 20200, balance: 29800, savings_rate: 59.6 }, ... }

=== AI Insights ===
[SUMMARY] Monthly Summary — ...
[WARNING] High Housing Spending: ...
[ACHIEVEMENT] Excellent Savings Rate! ...

=== Voice: Transaction ===
Added expense: ₱350.00 for food

=== Voice: Assistant ===
Your current balance is ₱29,450.00 (positive). ...
```

---

## 📦 Dependencies

### Frontend
- `expo` ~51 (Expo Go compatible)
- `@react-navigation/native` + tabs + native-stack
- `@react-native-async-storage/async-storage`
- `zustand` ^4.5
- `uuid` ^9
- `react-native-get-random-values`

### Backend
- **Python stdlib only** — sqlite3, dataclasses, uuid, re, pathlib, datetime, enum, typing

---

## 🎯 Design Principles

1. **Backend-first** — all intelligence lives in Python, JS replicates the logic for offline use
2. **Offline-first** — AsyncStorage is the source of truth on device
3. **No ML** — deterministic rule-based AI only
4. **Expo Go compatible** — no custom native modules, no bare workflow
5. **Modular** — each engine is independently testable

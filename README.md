# PocketPilot

Offline-first personal finance tracker for Expo. The app has no backend runtime,
no cloud database, and no external API requirement for core features.

## Project Structure

```text
PocketPilot/
  frontend/
    app/
      screens/
      components/
      navigation/
    database/
      sqlite.ts
      transactions.service.ts
      budgets.service.ts
    features/
      voice/
      budget/
      analytics/
    utils/
      parser.ts
      categories.ts
      format.ts
      preferences.ts
      theme.ts
    assets/
    App.tsx
```

## Run

```bash
cd PocketPilot/frontend
npm install
npx expo start
```

## Offline Data Flow

Voice/Text input -> `utils/parser.ts` -> validated transaction object ->
`expo-sqlite` -> dashboard/history/budget/category UI.

SQLite is the only source of truth for transactions and budgets. AsyncStorage is
used only for the user's preferred input mode.

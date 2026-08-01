# Ledger — local finance tracker

Import bank statements (PDF or CSV), review rows, categorize into groups like Going Out, and see monthly totals.

## Stack (what you're learning)

- **Next.js** — React framework: pages in `src/app`, APIs in `src/app/api`
- **Prisma + SQLite** — database schema in `prisma/schema.prisma`, file DB at `prisma/dev.db`
- **Hybrid categorization** — rules first, optional AI, always editable

## Setup

```bash
cd finance-tracker
npm install
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Mental model

1. **Upload** → parse PDF/CSV into candidate rows  
2. **Review** → fix/drop rows, optionally set categories  
3. **Commit** → save transactions; apply rules (and AI if hybrid + API key)  
4. **Overview / Transactions** → totals by category for a month  
5. **Rules / Settings** → teach the app / switch to manual mode  

## Share with a friend

Each person runs their own copy. Data stays in their local `prisma/dev.db` — not shared.

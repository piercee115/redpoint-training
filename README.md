# Redpoint Training Hub

Interactive staff onboarding, SOP knowledge base, and AI training assistant built for climbing gym operations.

**Live instance:** [redpoint.bowieslab.xyz](https://redpoint.bowieslab.xyz)

## Features

- **Operational Knowledge Base:** Structured training modules covering Front Desk, Contracts, Calendar, Products, Tickets, and Customers.
- **Role-Based Authentication & Onboarding:** Powered by Better-Auth and SQLite (`better-sqlite3`), with invite tokens, approved staff email whitelisting, and password reset support.
- **Knowledge Checks & Certifications:** Module-level scenario quizzes and staff progress tracking.
- **AI SOP Copilot:** Context-aware assistant powered by Google Gemini (`@ai-sdk/google` & Vercel AI SDK) grounded in the gym's SOP documentation.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Auth & Storage:** Better-Auth, SQLite (`better-sqlite3`)
- **AI & Email:** `@ai-sdk/google`, Resend

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```

3. Seed initial staff accounts (optional):
   ```bash
   SEED_DEFAULT_PASSWORD="your-password" npx tsx scripts/seed-users.ts
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

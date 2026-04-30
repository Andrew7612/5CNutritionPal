# 5C NutritionPal

A macro-tracking web app for Claremont Colleges students. Browse dining hall menus across the 5Cs, log food items by serving size, and track daily calories and macros.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS
- **Backend:** Supabase (Auth + Postgres)
- **Ingestion:** Server-side parsers for Bon Appétit, Sodexo, and Pomona dining
- **Deployment:** Vercel (with Cron for scheduled ingestion)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migration in `supabase/migrations/001_initial_schema.sql` via the SQL editor
3. Run the seed in `supabase/seed.sql` to populate dining halls
4. Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials

### 3. Run the dev server

```bash
npm run dev
```

### 4. Trigger menu ingestion

```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Authorization: Bearer changeme" \
  -H "Content-Type: application/json" \
  -d '{"date": "2026-04-22"}'
```

## Project Structure

```
src/
  app/                    # Next.js pages and API routes
    (auth)/               # Login and signup
    (app)/                # Authenticated app shell
      dashboard/          # Daily totals + macro progress
      menu/               # Browse dining hall menus
      history/            # Previous-day logs
      settings/           # Goals and profile
    api/                  # REST endpoints
  components/             # React components
  lib/                    # Supabase clients, types, utilities
  ingestion/              # Menu scraping/parsing layer
    providers/            # Per-provider parsers
supabase/                 # Migrations and seed data
```

## Dining Data Sources

| College      | Hall           | Provider     | Nutrition Data |
|-------------|----------------|--------------|----------------|
| Pomona      | Frank          | Self-operated| Limited        |
| Pomona      | Frary          | Self-operated| Limited        |
| Pomona      | Oldenborg      | Self-operated| Limited        |
| Harvey Mudd | Hoch-Shanahan  | Sodexo       | Full macros    |
| CMC         | Collins        | Bon Appétit  | Partial (cal)  |
| Scripps     | Malott         | Bon Appétit  | Partial (cal)  |
| Pitzer      | McConnell      | Bon Appétit  | Partial (cal)  |

## Ingestion

Menu ingestion runs via `POST /api/ingest` (or `GET` for Vercel Cron). It:

1. Fetches all dining hall configs from the database
2. Dispatches to the appropriate provider parser
3. Upserts `menu_items`, `nutrition_facts`, and `menu_instances`

The Vercel Cron is configured to run at 6 AM, 10 AM, and 4 PM PT daily.

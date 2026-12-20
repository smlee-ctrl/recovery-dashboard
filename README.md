# Myo

Myo is a physical and mental performance platform for strength athletes. It combines wearable recovery, nervous-system estimates, training logs, sport psychology tools, and an AI coach.

This repository is the live Myo app. GitHub `main` had fallen behind the production Vercel deployment, so this branch starts from that live source and then adds the mindset and readiness work.

## What changed

- Recovery and readiness combines the old Recovery and CNS views, with Overview, Physical, Nervous system, and History.
- Mindset and performance adds daily mental check-ins, competition preparation, a mental training library, a performance journal, and cautious pattern insights.
- Performance readiness shows physical and mental readiness as two separate scores.
- Myo Coach now receives wearable measurements, training estimates, and user-reported psychological data, and is instructed not to diagnose.

## Run it

```bash
./build.sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Use sample data from the welcome card if you want every screen filled without an account.

## Apply the Supabase migration

The existing `rd_docs` store, auth, notes, calendar, and session-mode tables stay as they are.

1. Open the Supabase SQL editor for the Myo project.
2. Run `supabase/migrations/20261108000000_recovery_dashboard.sql` if that baseline is not already applied.
3. Run `supabase/migrations/20261220000000_mindset_performance.sql`.

The new migration is idempotent. It creates:

- `mental_checkins`
- `mental_exercise_completions`
- `performance_journal`
- `competition_routines`
- `competition_reminders`
- `psych_goals`
- `competition_prep`

Every table uses row level security tied to `auth.uid()`. If the migration has not been applied yet, the app keeps working and stores new mindset records on the device until the tables exist.

## Checks

```bash
npm run typecheck
npm run lint
npm test
./build.sh
```

This is a static app with JavaScript syntax checks rather than a TypeScript compile.

Estimates are not medical advice. Psychological tools are for sport performance, not diagnosis or treatment.

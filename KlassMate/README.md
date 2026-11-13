# KlassMate

KlassMate is a learner app for Zambian Form 1 Mathematics. Learners read sample notes, review a summary, answer a quiz, and track lesson progress. During the pilot, mobile money payments are confirmed by a person and access is activated manually in Supabase.

## Setup

1. Install Node.js 22.13 or newer and npm.
2. Create a Supabase project. In its API settings, copy the project URL and publishable key.
3. Copy .env.example to .env and set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. The .env file is ignored by Git.
4. Apply the new migration at supabase/migrations/20261112000000_learner_experience.sql to the Supabase project.
5. In the Supabase dashboard SQL Editor, run the migration file first, then run supabase/seed.sql to load the clearly marked sample Fractions topic.
6. Enable Email sign-in in the Supabase project's Authentication settings. Learners can create an account in the app; if email confirmation is enabled, they must confirm the address before signing in.
7. Install app dependencies with npm install.
8. Start the app with npx expo start.

The data layer is in src/lib/queries.ts. Routes live under src/app/. The database migration creates the learner tables, policies, progress view, and answer submission function; it assumes Supabase Auth's auth.users table is available.

After confirming a pilot payment, manually activate the learner in the Supabase SQL Editor using their Auth user ID:

```sql
insert into public.subscriptions (user_id, status, plan_name, active_until)
values ('<AUTH_USER_ID>', 'active', 'Pilot', null)
on conflict (user_id) do update set
  status = 'active',
  plan_name = 'Pilot',
  active_until = null,
  updated_at = now();
```

## Checks

- npx tsc --noEmit
- npx expo lint
- npm run test:unit

The quiz score and weak-question selection helpers have unit tests.

## Sample content

Every seeded topic, lesson title, note, summary, question, answer choice, and worked solution starts with [SAMPLE]. Replace these placeholders with reviewed Form 1 Mathematics content before a public launch.

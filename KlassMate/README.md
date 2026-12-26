# KlassMate

KlassMate is an Expo learner app for Zambia's curriculum. The Form 1 pilot covers Mathematics, Physics, Biology, Chemistry and Civic Education. All published Form 1 Mathematics content is free for registered learners. Physics, Biology, Chemistry and Civic Education each include a free first lesson and associated quiz; remaining content requires an active subscription. Completion, full-quiz results and missed-question retries are recorded separately.

See [Pilot review and learner test script](docs/PILOT-REVIEW.md) for the five Ministry sources, migration rollout order, historical-data handling, verification limits and moderated learner tasks.

## Local setup

1. Install Node.js 22 or newer and npm.
2. Use official Supabase project `uccycvuumjhfrxfnvyzo` for the official application. Read [MVP operations](docs/MVP-OPERATIONS.md) before hosted database work. Use a disposable local database for isolated development.
3. Copy .env.example to .env and set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. These are the app's public connection values; never put a service-role or secret key in the app environment.
4. For a new development database, apply every SQL file in supabase/migrations in timestamp order, then run supabase/seed.sql. For an existing database, follow the upgrade notes in docs/PILOT-REVIEW.md first. The app does not apply migrations itself.
5. In Supabase Authentication settings, enable email and password sign-in. KlassMate uses email as the sign-in credential; username and education level are saved as user metadata and the signup trigger creates the learner profile.
6. If email confirmation is enabled, configure email delivery and the allowed confirmation redirect for the app. With confirmation disabled, registration can create a session immediately. See [Supabase email and password authentication](https://supabase.com/docs/guides/auth/passwords) for provider setup.
7. The current app does not call the `username-login` Edge Function. If it is already deployed, leave it in place; older app versions that sign in by username may still depend on it. No function deployment or secret change is needed for email sign-in.

8. Install dependencies and start the app:

   ~~~sh
   npm install
   npx expo start
   ~~~

The root .env.example contains only the two public app variables. `supabase/functions/.env.example` documents the private rate-limit secret used by the retained username-login function; set it using Supabase secrets rather than copying it into the app's .env.

## Curriculum and learner data

The schema represents education level → subject → topic → lesson → lesson content/questions. The app pilot is Form 1; published subjects are discovered from content rows. Existing levels and records are preserved. The backend derives Form 1 Mathematics access automatically for current and future published lessons. The four freemium subjects expose only their earliest published lesson across curriculum order for free; their remaining lessons require existing active/unexpired subscription access. Drafts and other education levels remain protected.

Question answer keys are in a private schema and are not returned by ordinary question queries. The server-side submit_answer RPC checks an answer for a question assigned to the learner's active quiz. finish_quiz_attempt requires every assigned question to be answered, stores the result, and records lesson completion only for a completed regular quiz. Retrying missed questions creates a separate assessment attempt and does not duplicate lesson completion.

Completion and activity rows snapshot the grade/form, subject, and topic. Changing a learner's current level does not delete prior progress or quiz attempts.

After confirming pilot access, an administrator may activate a learner using the Auth user ID:

~~~sql
insert into public.subscriptions (user_id, status, plan_name, active_until)
values ('<AUTH_USER_ID>', 'active', 'Pilot', null)
on conflict (user_id) do update set
  status = 'active',
  plan_name = 'Pilot',
  active_until = null,
  updated_at = now();
~~~

No payment gateway is connected. The Account screen reports the subscription state and points learners to their KlassMate administrator.

## Checks

Run from this folder:

~~~sh
npx tsc --noEmit
npx expo lint
npm run test:unit
~~~

Run `npm run check` for generated-content consistency, typecheck, lint, unit tests and executable database regressions. `npm run test:database` exercises fresh installs, upgrades, all five quizzes, saved results, retries, privacy and seed idempotency using PostgreSQL through PGlite. `npx expo export --platform web --output-dir tmp/pilot-web` checks web bundling.

Supabase migrations and the Edge Function require separate Supabase tooling. Apply the migration and seed manually to a development project first; this repository's checks do not contact or modify a remote project.

## Sample content

The explicitly labelled [SAMPLE] Fractions unit is unpublished by migration. Its historical records remain intact; the fresh seed cannot republish it. The five opening lessons are original curriculum-aligned content, pending teacher review and moderated learner testing before release.

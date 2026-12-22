# Android pilot operations

## Current checkpoint

On 22 December 2026, authenticated Expo GraphQL confirmed this project's owner is `shaunmosss`. The account usage CLI reported Free plan, Android builds 1/15 used and Update users 0/1000 used for the current billing period. These are a snapshot, not a guarantee of future availability. HTTPS checks from curl and Node succeeded, but EAS GraphQL requests intermittently reset; channel creation did not succeed in the first attempt. No builds, paid upgrades or hosted database writes were initiated.

The app uses Expo SDK 58. The `preview` build profile produces a standalone internal APK, with `developmentClient: false`, the `preview` Expo environment and `pilot-preview` update channel. Pilot builds use `com.shaunmosss.KlassMate.pilot` and the `klassmate-pilot` scheme so installation can coexist with the existing application. Existing icons and splash assets are retained. Production configuration is unchanged.

The dynamic config requires a dedicated project reference and matching publishable credentials. It rejects both existing hosted project references. It does not establish that a new project is disposable: verify its name and ownership before migrations.

Verification on 22 December 2026: clean `npm ci` succeeded; `expo install --check` reported dependencies up to date; Expo Doctor passed 20/20; `npm run check` passed generated-content consistency, TypeScript, lint, 36 unit tests and five executable database tests. Android JavaScript/Hermes bundle export succeeded; this is not a signed APK or a device test. All eight migrations are exercised locally by the database suite. No hosted migrations, hosted learner authentication tests or physical Android tests were performed. ADB listed no connected devices. APK generation is blocked on a dedicated free test project and its preview environment configuration.

## Required account setup

1. In Supabase Dashboard, check the organization's billing plan and free project allowance. The CLI currently lists two active projects, `KlassMate` and `Klassmate Legacy`; neither is verified as a test database. Create **KlassMate-Pilot** only if it is free. Do not pause, delete or migrate either existing project. If no free allowance is available, stop for the owner's decision. Enter the database password only in the secure interface.
2. Share only the new project name/reference when handing back to the coding agent. Keep passwords and management/service-role tokens out of chat and Git.
3. In the new project's Auth settings, enable email/password signup. Keep email confirmation enabled; test learners must open the confirmation email before signing in. Allow redirect `klassmate-pilot://**`. Verify confirmation with the actual Android journey before distributing the pilot. The current app uses email/password auth; `username-login` is a retained phone-auth helper and is not required by the current screens. Do not deploy an unused helper or invent its secrets.
4. Configure the following in the EAS project's **preview** environment only: `APP_VARIANT=pilot`, `PILOT_SUPABASE_PROJECT_REF`, `EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co`, and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Use the project's `sb_publishable_...` key. These are client configuration, not database/admin credentials. Never put a service-role key in this environment. Keep production variables untouched.
5. Create GitHub environment **pilot-preview** in DevShaunMoss/KlassMate. Set its variables `PILOT_SUPABASE_PROJECT_REF`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the same values. Store an authorized Expo automation token as environment secret **EXPO_TOKEN**, using GitHub's secure settings UI. Limit environment deployment branches to `codex/form1-five-subject-pilot`; optionally require an owner review. No token is checked into this repository.

## Database rollout after target verification

Run commands from `KlassMate/` after confirming the new project reference independently in Dashboard. The existing ignored `.env` and Supabase link belong to an existing environment: back them up before replacing them. A backup already exists under ignored `tmp/android-pilot-backup/`.

```sh
supabase link --project-ref <verified-pilot-ref>
supabase migration list --linked
supabase db push --linked --dry-run
supabase db push --linked
```

There are eight versioned migrations at this checkpoint. Review their ordered list and the dry run before applying. On a fresh database the final migration invokes the installer; `supabase/seed.sql` can call it again safely. Never run the untracked production publication SQL helper. Never repair an unexpected ledger, reset a hosted database or disable RLS to pass tests. Read `PILOT-REVIEW.md` for upgrades and installer semantics.

Run `npm run check`. Then perform hosted tests with two disposable learners: confirm email, sign in, select Form 1, open each of Mathematics, Physics, Biology, Chemistry and Civic Education, read its published free opening lesson/objectives, answer its four questions including one deliberate error, verify feedback, retry, inspect scores/progress, sign out/in and reopen. Starting an attempt must not complete the lesson. Verify learner isolation and subject isolation. Automated PGlite tests do not substitute for this hosted test.

## Build and install

After EAS project ownership and current free build allowance are verified, pull preview variables securely into the process (or an ignored local environment file), set `APP_VARIANT=pilot`, and run:

```sh
npx eas-cli@28.5.0 build --platform android --profile preview
```

Retain any existing signing credentials; configure the separate pilot application's signing through EAS if needed. Do not accept a paid upgrade or buy credits. Monitor the build to completion and copy its installation-page/direct APK link. No APK link exists until a build completes.

On the Android phone, open that link, download the APK, allow installation from that browser when Android asks, and install **KlassMate Pilot**. Open its launcher icon. Metro, Expo Go and a running computer are unnecessary; the hosted learner service needs internet access. Reinstall future APKs with the same package/signing key to preserve local app data. Physical-device layout, keyboard and persistence checks remain required.

## Future preview updates

The root workflow `.github/workflows/pilot-preview-update.yml` is manual only. It installs dependencies, runs all checks, validates the pilot target and publishes an Android update to `pilot-preview` using the EAS **preview** environment. It does not build on commits, publish production updates or submit to Google Play. GitHub only exposes `workflow_dispatch` in the Actions UI when a workflow is present on the default branch; until this draft is merged through normal review, dispatching may be unavailable. Do not merge the PR just to enable it. Once available, choose **Publish pilot preview update → Run workflow → codex/form1-five-subject-pilot**. Maintain the environment secret through the secure UI.

Until GitHub dispatch is available, an authenticated maintainer can run from `KlassMate/` with the same pilot environment:

```sh
npx eas-cli@28.5.0 update --channel pilot-preview --platform android --environment preview --message "Describe the change"
```

The installed app checks for updates on launch, downloads a compatible update and normally uses it after a subsequent restart. Open with internet access, let the download finish, then close and reopen. No local server is needed. Fingerprint runtime policy prevents an incompatible native update from loading: native modules, Expo/React Native changes, permissions, native plugins, app identity or other native configuration changes require a new APK. JavaScript/assets compatible with the installed runtime can be delivered through Update. Database migrations remain a separate reviewed operation.

The `pilot-preview` channel and its matching branch were created successfully on the verified `@shaunmosss/KlassMate` project after retrying the connection. The GitHub environment/secret and first hosted update still need account-side setup and verification. Recheck free quotas before builds or publication.

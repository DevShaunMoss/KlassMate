function validateReleaseEnvironment(env = process.env) {
  if (env.EXPO_PUBLIC_SUPABASE_URL !== 'https://uccycvuumjhfrxfnvyzo.supabase.co' ||
      !env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_')) {
    throw new Error('Release requires the official KlassMate Supabase URL and a publishable key. Never use admin credentials.');
  }
}
module.exports = { validateReleaseEnvironment };
if (require.main === module) validateReleaseEnvironment();

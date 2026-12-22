// Keep pilot binaries and updates separate from the existing application.
module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== 'pilot') return config;

  const ref = process.env.PILOT_SUPABASE_PROJECT_REF;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!ref || !/^[a-z]{20}$/.test(ref) ||
      ['uccycvuumjhfrxfnvyzo', 'xmxrylvtuaulvnorganl'].includes(ref) ||
      url !== `https://${ref}.supabase.co` || !key?.startsWith('sb_publishable_')) {
    throw new Error('Pilot requires a verified dedicated Supabase project reference, matching URL and publishable key. Existing projects are blocked.');
  }

  return {
    ...config,
    name: 'KlassMate Pilot',
    scheme: 'klassmate-pilot',
    android: { ...config.android, package: 'com.shaunmosss.KlassMate.pilot' },
    updates: { url: 'https://u.expo.dev/42ae4415-7f36-47b8-b820-4f1d6c69fba4' },
    runtimeVersion: { policy: 'fingerprint' },
  };
};

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateReleaseEnvironment } = require('./validate-release-env.cjs');
const config = require('../app.json').expo;
test('official release retains identity and accepts only the official public backend', () => {
  assert.equal(config.name, 'KlassMate');
  assert.equal(config.android.package, 'com.shaunmosss.KlassMate');
  assert.equal(config.scheme, 'klassmate');
  assert.equal(config.extra.eas.projectId, '42ae4415-7f36-47b8-b820-4f1d6c69fba4');
  assert.equal(config.runtimeVersion.policy, 'fingerprint');
  assert.throws(() => validateReleaseEnvironment({}), /official KlassMate/);
  const env = { EXPO_PUBLIC_SUPABASE_URL: 'https://uccycvuumjhfrxfnvyzo.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' };
  assert.doesNotThrow(() => validateReleaseEnvironment(env));
  assert.throws(() => validateReleaseEnvironment({ ...env, EXPO_PUBLIC_SUPABASE_URL: 'https://xmxrylvtuaulvnorganl.supabase.co' }), /official KlassMate/);
  assert.throws(() => validateReleaseEnvironment({ ...env, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'service_role' }), /official KlassMate/);
});

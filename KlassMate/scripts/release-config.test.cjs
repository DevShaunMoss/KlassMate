const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateReleaseEnvironment } = require('./validate-release-env.cjs');
const config = require('../app.json').expo;
const official = { EXPO_PUBLIC_SUPABASE_URL: 'https://uccycvuumjhfrxfnvyzo.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' };
test('official release retains identity and accepts only the official public backend', () => {
  assert.equal(config.name, 'KlassMate');
  assert.equal(config.android.package, 'com.shaunmosss.KlassMate');
  assert.equal(config.scheme, 'klassmate');
  assert.equal(config.extra.eas.projectId, '42ae4415-7f36-47b8-b820-4f1d6c69fba4');
  assert.equal(config.runtimeVersion.policy, 'fingerprint');
  assert.throws(() => validateReleaseEnvironment({}), /official KlassMate/);
  assert.doesNotThrow(() => validateReleaseEnvironment(official));
  assert.throws(() => validateReleaseEnvironment({ ...official, EXPO_PUBLIC_SUPABASE_URL: 'https://xmxrylvtuaulvnorganl.supabase.co' }), /official KlassMate/);
  assert.throws(() => validateReleaseEnvironment({ ...official, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'service_role' }), /official KlassMate/);
});
test('acceptance APK retains official backend and signing source while keeping its reviewed bundle fixed', () => {
  const profile = require('../eas.json').build.acceptance;
  assert.equal(profile.distribution, 'internal');
  assert.equal(profile.developmentClient, false);
  assert.equal(profile.android.buildType, 'apk');
  assert.equal(profile.credentialsSource, 'remote');
  assert.equal(profile.channel, 'acceptance');
  assert.equal(profile.environment, 'preview');
  assert.equal(profile.env.EXPO_NO_DOTENV, '1');
  const saved = { ...process.env };
  try {
    Object.assign(process.env, official, { KLASSMATE_BUILD_TARGET: 'acceptance' });
    const result = require('../app.config.js')({ config });
    assert.equal(result.updates.enabled, false);
    assert.equal(result.android.package, config.android.package);
    assert.equal(result.extra.eas.projectId, config.extra.eas.projectId);
    assert.equal(result.extra.acceptanceTest, true);
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    assert.equal(require('../app.config.js')({ config }).updates.enabled, false,
      'EAS must resolve config before loading hosted variables; post-install validates them');
    assert.equal(require('../package.json').scripts['eas-build-post-install'], 'node scripts/validate-release-env.cjs');
    delete process.env.KLASSMATE_BUILD_TARGET;
    delete process.env.EAS_BUILD_PROFILE;
    assert.deepEqual(require('../app.config.js')({ config }), config);
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
  }
});

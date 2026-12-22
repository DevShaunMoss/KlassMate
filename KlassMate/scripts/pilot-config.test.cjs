const { test } = require('node:test');
const assert = require('node:assert/strict');
const configure = require('../app.config.js');
const config = require('../app.json').expo;

test('pilot configuration isolates backend, binary and update runtime', () => {
  const original = { ...process.env };
  try {
    delete process.env.APP_VARIANT;
    assert.equal(configure({ config }), config);
    process.env.APP_VARIANT = 'pilot';
    delete process.env.PILOT_SUPABASE_PROJECT_REF;
    assert.throws(() => configure({ config }), /dedicated Supabase/);
    for (const ref of ['uccycvuumjhfrxfnvyzo', 'xmxrylvtuaulvnorganl']) {
      process.env.PILOT_SUPABASE_PROJECT_REF = ref;
      process.env.EXPO_PUBLIC_SUPABASE_URL = `https://${ref}.supabase.co`;
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
      assert.throws(() => configure({ config }), /dedicated Supabase/);
    }
    process.env.PILOT_SUPABASE_PROJECT_REF = 'abcdefghijklmnopqrst';
    assert.throws(() => configure({ config }), /dedicated Supabase/);
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://abcdefghijklmnopqrst.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'service-role-key';
    assert.throws(() => configure({ config }), /dedicated Supabase/);
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
    const pilot = configure({ config });
    assert.equal(pilot.android.package, 'com.shaunmosss.KlassMate.pilot');
    assert.equal(pilot.runtimeVersion.policy, 'fingerprint');
    assert.equal(pilot.updates.url, 'https://u.expo.dev/42ae4415-7f36-47b8-b820-4f1d6c69fba4');
    assert.deepEqual(pilot.plugins, config.plugins);
    assert.equal(config.android.package, 'com.shaunmosss.KlassMate');
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
    Object.assign(process.env, original);
  }
});

const expoConfig = require('eslint-config-expo/flat');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  { ignores: ['supabase/functions/**', 'tmp/**'] },
  expoConfig,
]);

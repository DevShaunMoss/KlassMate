const { validateReleaseEnvironment } = require('./scripts/validate-release-env.cjs');

module.exports = ({ config }) => {
  const acceptance = process.env.EAS_BUILD_PROFILE === 'acceptance' || process.env.KLASSMATE_BUILD_TARGET === 'acceptance';
  if (!acceptance) return config;
  validateReleaseEnvironment(process.env);
  return {
    ...config,
    // Keep the acceptance build fixed while its approved UI is being reviewed.
    updates: { ...config.updates, enabled: false },
    extra: {
      ...config.extra,
      acceptanceTest: true,
    },
  };
};

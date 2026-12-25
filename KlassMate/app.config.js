module.exports = ({ config }) => {
  const acceptance = process.env.EAS_BUILD_PROFILE === 'acceptance' || process.env.KLASSMATE_BUILD_TARGET === 'acceptance';
  if (!acceptance) return config;
  // EAS resolves this config before fetching its hosted environment. The
  // eas-build-post-install hook validates the official backend after that step.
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

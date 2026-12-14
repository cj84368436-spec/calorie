// 로컬 또는 EAS 빌드 환경에서 WidgetKit 서명 팀을 지정한다.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: webExport() ? "/1/calorie" : undefined },
  ios: {
    ...config.ios,
    ...(process.env.APPLE_TEAM_ID
      ? { appleTeamId: process.env.APPLE_TEAM_ID }
      : {}),
  },
});

// GitHub Pages prefixes would create invalid Android resource names like 1_calorie_*.png.
function webExport() {
  return process.env.npm_lifecycle_event === "export:web" ||
    process.argv.includes("--web") || process.argv.includes("--platform=web") ||
    process.argv.some((arg, i) => arg === "--platform" && process.argv[i + 1] === "web");
}

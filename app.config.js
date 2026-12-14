// 로컬 또는 EAS 빌드 환경에서 WidgetKit 서명 팀을 지정한다.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: "/1/calorie" },
  ios: {
    ...config.ios,
    ...(process.env.APPLE_TEAM_ID
      ? { appleTeamId: process.env.APPLE_TEAM_ID }
      : {}),
  },
});

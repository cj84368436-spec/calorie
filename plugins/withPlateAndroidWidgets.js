// 세 가지 홈 위젯을 런처 선택기에 등록한다.
const withWidgets = require("react-native-android-widget/app.plugin").default;
module.exports = (config) =>
  withWidgets(config, {
    widgets: [
      ["PlateSmall", "오늘의 접시", 2, 2],
      ["PlateMedium", "오늘의 접시 · 중형 Pro", 4, 2],
      ["PlateLarge", "오늘의 접시 · 대형 Pro", 4, 4],
    ].map(([name, label, width, height]) => ({
      name,
      label,
      description: "접시의 소각 진행 상황을 확인하세요.",
      minWidth: width === 2 ? "110dp" : "250dp",
      minHeight: height === 2 ? "110dp" : "250dp",
      targetCellWidth: width,
      targetCellHeight: height,
      resizeMode: "none",
      updatePeriodMillis: 1800000,
    })),
  });

// CanvasKit과 직접 진입용 셸을 웹 번들과 같은 하위 경로에 배포한다.
const { copyFileSync, mkdirSync } = require("node:fs");
copyFileSync(require.resolve("canvaskit-wasm/bin/full/canvaskit.wasm"), "dist/canvaskit.wasm");
for (const route of ["onboarding", "add", "paywall", "receipt", "settings", "showcase", "licenses"]) {
  mkdirSync("dist/" + route, { recursive: true });
  copyFileSync("dist/index.html", "dist/" + route + "/index.html");
}

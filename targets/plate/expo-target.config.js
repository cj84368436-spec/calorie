// 본 앱의 앱 그룹을 공유하는 WidgetKit 확장이다.
const fs = require("node:fs");
const path = require("node:path");
const deliveryMenus = require("../../src/data/deliveryFoods.json");
const files = fs.readdirSync(path.join(__dirname, "../../assets/foods"));
module.exports = {
  type: "widget",
  name: "PlateWidget",
  displayName: "오늘의 접시",
  bundleIdentifier: ".widget",
  deploymentTarget: "17.0",
  entitlements: {
    "com.apple.security.application-groups": ["group.app.calorie.plate"],
  },
  images: Object.fromEntries([
    ...deliveryMenus.map(({ id, iconId }) => [
      id,
      "../../assets/foods/" + iconId + ".png",
    ]),
    ...files
      .filter((file) => file.endsWith(".png"))
      .map((file) => [
        path.basename(file, ".png"),
        "../../assets/foods/" + file,
      ]),
  ]),
  frameworks: ["WidgetKit", "SwiftUI"],
};

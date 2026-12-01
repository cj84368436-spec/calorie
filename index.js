// 안드로이드 런처의 백그라운드 작업을 앱 진입 시 등록한다.
if (require("react-native").Platform.OS === "android") {
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  registerWidgetTaskHandler(require("./src/widgets/android").widgetTask);
}
require("expo-router/entry");

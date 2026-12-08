// 안드로이드 런처의 백그라운드 작업을 앱 진입 시 등록한다.
const { Platform } = require("react-native");

if (Platform.OS === "android") {
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  registerWidgetTaskHandler(require("./src/widgets/android").widgetTask);
}

// 웹 미리보기는 스키아(CanvasKit)를 먼저 불러온 뒤 앱을 연다.
// 불러오지 못해도 앱은 열고, 소각 무대는 2D 화면으로 대신 보여 준다.
function startWeb() {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    require("expo-router/entry");
  };
  try {
    const { LoadSkiaWeb } = require("@shopify/react-native-skia/lib/module/web");
    LoadSkiaWeb().then(start, start);
  } catch {
    start();
  }
}

if (Platform.OS === "web") startWeb();
else require("expo-router/entry");

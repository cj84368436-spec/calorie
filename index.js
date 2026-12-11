// 안드로이드 런처의 백그라운드 작업을 앱 진입 시 등록한다.
const { Platform } = require("react-native");

if (Platform.OS === "android") {
  const { registerWidgetTaskHandler } = require("react-native-android-widget");
  registerWidgetTaskHandler(require("./src/widgets/android").widgetTask);
}

// 웹 미리보기는 스키아(CanvasKit)를 먼저 불러온 뒤 앱을 연다.
// 불러오지 못해도 앱은 열고, 소각 무대는 2D 화면으로 대신 보여 준다.
// 캔버스킷 파일은 하위 경로(/1/calorie/ 같은)에서도 찾도록 번들이 놓인 자리를 기준으로 부른다.
function webBundleBase() {
  try {
    const scripts = Array.from(document.scripts || []);
    for (const script of scripts) {
      const found = /^(.*)\/_expo\/static\/js\/web\/[^/]+\.js(?:\?.*)?$/.exec(
        script.src || "",
      );
      if (found) return found[1];
    }
  } catch {}
  return "";
}

function startWeb() {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    require("expo-router/entry");
  };
  try {
    const { LoadSkiaWeb } = require("@shopify/react-native-skia/lib/module/web");
    const base = webBundleBase();
    LoadSkiaWeb({ locateFile: (file) => `${base}/${file}` }).then(start, (error) => {
      console.warn("[skia] CanvasKit을 불러오지 못해 2D 화면으로 연다", error);
      start();
    });
  } catch {
    start();
  }
}

if (Platform.OS === "web") startWeb();
else require("expo-router/entry");

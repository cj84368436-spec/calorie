// 화면 포커스, 앱 상태와 OS 모션 설정을 구독해 무대 수명을 제한한다.
import { useCallback, useState, useEffect } from "react";
import { AccessibilityInfo, AppState } from "react-native";
import { useFocusEffect } from "expo-router";
export function useStageVisible() {
  const [focused, focus] = useState(false),
    [active, setActive] = useState(
      (AppState.currentState ?? "active") === "active",
    );
  const [quiet, setQuiet] = useState(false);
  useFocusEffect(
    useCallback(() => {
      focus(true);
      return () => focus(false);
    }, []),
  );
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setQuiet);
    const motion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setQuiet,
    );
    const app = AppState.addEventListener("change", (v) =>
      setActive(v === "active"),
    );
    return () => {
      motion.remove();
      app.remove();
    };
  }, []);
  return { visible: active && focused, quiet };
}

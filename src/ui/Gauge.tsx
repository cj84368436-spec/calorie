// 태우기 진행률을 게이지에 보간한다.
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { color, size } from "./theme";
export function Gauge({
  percent,
  duration = 300,
}: {
  percent: number;
  duration?: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(percent, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
    return () => cancelAnimation(p);
  }, [p, percent, duration]);
  const style = useAnimatedStyle(() => ({ width: `${p.value}%` as const }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="태우기 진행률"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
      style={{
        height: size.gauge,
        borderRadius: size.gauge,
        backgroundColor: color.track,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={[
          {
            height: size.gauge,
            backgroundColor: color.accent,
            borderRadius: size.gauge,
          },
          style,
        ]}
      />
    </View>
  );
}

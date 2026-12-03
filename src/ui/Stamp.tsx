// 완료 도장을 시간축에 맞춰 눌러 찍고 두 번 가볍게 흔든다.
import { Text } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { color, space, styles as s } from "./theme";
export function Stamp({
  elapsed,
  reduced,
}: {
  elapsed: SharedValue<number>;
  reduced: boolean;
}) {
  const motion = useAnimatedStyle(() => {
    const t = elapsed.value;
    const p = Math.min(1, Math.max(0, reduced ? t / 300 : (t - 350) / 180));
    return {
      opacity: p,
      transform: [
        { scale: reduced ? 1 : 1 + 0.6 * (1 - p) },
        { rotate: "-6deg" },
        {
          translateX:
            !reduced && t > 550 && t < 790
              ? 2 * Math.sin(((t - 550) * Math.PI) / 60)
              : 0,
        },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          alignSelf: "center",
          top: "43%",
          borderWidth: 3,
          borderColor: color.success,
          backgroundColor: color.paper,
          borderRadius: space.xs,
          paddingHorizontal: space.md,
          paddingVertical: space.xs,
        },
        motion,
      ]}
    >
      <Text style={[s.title, { color: color.success }]}>태우기 완료</Text>
    </Animated.View>
  );
}

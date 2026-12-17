// 완료 도장을 시간축에 맞춰 눌러 찍고 두 번 가볍게 흔든다.
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { color, space, styles as s } from "./theme";
export function Stamp({
  elapsed,
  reduced,
  amount,
}: {
  elapsed: SharedValue<number>;
  reduced: boolean;
  amount?: string;
}) {
  const motion = useAnimatedStyle(() => {
    const t = elapsed.value;
    const p = Math.min(1, Math.max(0, reduced ? 1 : (t - 350) / 180));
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
          top: "36%",
          alignItems: "center",
          borderWidth: 3,
          borderColor: color.success,
          backgroundColor: color.paper,
          borderRadius: 16,
          paddingHorizontal: space.md,
          paddingVertical: space.sm,
        },
        motion,
      ]}
    >
      {[-1, 1].map(side => <View key={side} pointerEvents="none" style={{
        position:"absolute", top:6, ...(side < 0 ? {left:-34} : {right:-34}),
        transform:[{rotate:side < 0 ? "-14deg" : "14deg"}],
      }}>
        <Text accessible={false} style={{color:color.success,fontSize:24}}>✦</Text>
        <Text accessible={false} style={{color:color.accent,fontSize:15,textAlign:"center"}}>✦</Text>
      </View>)}
      <Text style={[s.title, { color: color.success }]}>태우기 완료</Text>
      {amount && <Text style={[s.buttonText,{color:color.success,marginTop:2}]}>{amount} 소각</Text>}
    </Animated.View>
  );
}

// 음식 마스코트 일러스트를 원본 배경색이 이어지는 둥근 배지로 보여준다.
import { Image, View, type StyleProp, type ViewStyle } from "react-native";

const mascots = {
  burger: {
    source: require("../../assets/mascots/burger.png") as number,
    bg: "#71BBDF",
  },
  pizza: {
    source: require("../../assets/mascots/pizza.png") as number,
    bg: "#FDE7C4",
  },
  chicken: {
    source: require("../../assets/mascots/chicken.png") as number,
    bg: "#F3A558",
  },
};
export type MascotName = keyof typeof mascots;

export function Mascot({
  name,
  size = 72,
  style,
}: {
  name: MascotName;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const item = mascots[name];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size * 0.38,
          overflow: "hidden",
          backgroundColor: item.bg,
        },
        style,
      ]}
    >
      <Image
        source={item.source}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        style={{ width: "100%", height: "100%" }}
      />
    </View>
  );
}

// 음식 이미지와 열량을 그리드의 선택 가능한 카드로 표시한다.
import { Image, Pressable, Text } from "react-native";
import type { Food } from "../data/foods";
import { color, size, space, styles as s } from "./theme";
export function FoodCard({
  food,
  width,
  onPress,
}: {
  food: Food;
  width: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={food.name + " " + food.kcal + " kcal"}
      onPress={onPress}
      style={({ pressed }) => ({
        width,
        height: size.cardH,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? color.pale : color.surface,
        borderRadius: size.radius,
        borderWidth: 1,
        borderColor: color.line,
        gap: space.tiny,
      })}
    >
      <Image
        source={food.icon}
        resizeMode="contain"
        style={{ width: 64, height: 51 }}
      />
      <Text numberOfLines={1} adjustsFontSizeToFit style={s.buttonText}>
        {food.name}
      </Text>
      <Text style={s.small}>{food.kcal} kcal</Text>
    </Pressable>
  );
}

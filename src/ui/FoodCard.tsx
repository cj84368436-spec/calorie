// 음식 이미지와 열량을 그리드의 선택 가능한 카드로 표시한다.
import { Image, Pressable, Text } from "react-native";
import { foodCalorieLabel, type DisplayFood } from "../data/foods";
import { color, size, space, styles as s } from "./theme";
export function FoodCard({
  food,
  width,
  onPress,
  favorite = false,
}: {
  food: DisplayFood;
  favorite?: boolean;
  width: number;
  onPress: () => void;
}) {
  const calories = foodCalorieLabel(food);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        food.name,
        food.unit,
        calories,
        favorite ? "즐겨찾기" : "",
      ]
        .filter(Boolean)
        .join(", ")}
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
      {favorite && (
        <Text
          style={{
            position: "absolute",
            top: 4,
            right: 8,
            color: color.accent,
          }}
        >
          ★
        </Text>
      )}
      <Image
        source={food.icon}
        resizeMode="contain"
        style={{ width: 64, height: 51 }}
      />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[
          s.buttonText,
          {
            alignSelf: "stretch",
            textAlign: "center",
            paddingHorizontal: space.tiny,
          },
        ]}
      >
        {food.name}
      </Text>
      {!!food.unit && (
        <Text style={s.small} numberOfLines={1} adjustsFontSizeToFit>
          {food.unit}
        </Text>
      )}
      <Text style={s.small} numberOfLines={1} adjustsFontSizeToFit>
        {calories}
      </Text>
    </Pressable>
  );
}

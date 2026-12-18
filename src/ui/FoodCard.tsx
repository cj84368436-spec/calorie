// 음식 이미지와 열량을 그리드의 선택 가능한 카드로 표시한다.
import { Image, Pressable, Text, View } from "react-native";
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
  // 밝은 그릇에는 색이 있는 받침을, 굵은 외곽선에는 여백을 더 둔다.
  const lightDish = food.id === "rose_tteokbokki";
  const boldOutline = food.id === "bulgogi_burger" || food.id === "chicken_fried";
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
        transform: [{ scale: pressed ? 0.93 : 1 }],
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
      <View style={{
        width: 76, height: 76, borderRadius: 38,
        backgroundColor: lightDish ? "#FFDBC1" : color.surface,
        borderBottomWidth: 4, borderColor: lightDish ? "#ECB695" : color.line,
        alignItems: "center", justifyContent: "center",
      }}>
        <Image
          source={food.icon}
          resizeMode="contain"
          style={{ width: boldOutline ? 52 : 58, height: lightDish ? 60 : 54 }}
        />
      </View>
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
      <Text style={s.small} numberOfLines={1} adjustsFontSizeToFit>
        {food.unit ? food.unit + " · " : ""}{calories}
      </Text>
    </Pressable>
  );
}

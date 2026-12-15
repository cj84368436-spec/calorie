// WebGL을 쓸 수 없는 브라우저에서도 접시와 남은 양을 평면 그림으로 보여 준다.
import { Image, Text, View } from "react-native";
import type { DisplayFood } from "../data/foods";
import { color, size, space, styles as s } from "../ui/theme";

export function Stage2D({
  food,
  progress: p,
  width: w,
  height: h,
  label,
  notice,
}: {
  food?: DisplayFood;
  progress: number;
  width: number;
  height: number;
  label: string;
  notice?: string;
}) {
  const plateW = w * 0.86,
    plateH = h * 0.26,
    foodW = w * 0.6,
    foodH = h * 0.5;
  const left = 1 - Math.min(1, Math.max(0, p));
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        width: w,
        height: h,
        borderRadius: size.radius,
        backgroundColor: color.stage,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: "flex-end",
        paddingBottom: h * 0.1,
      }}
    >
      <View
        style={{
          position: "absolute",
          bottom: h * 0.05,
          width: plateW,
          height: plateH,
          borderRadius: plateH / 2,
          backgroundColor: color.rim,
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: h * 0.06,
          width: plateW * 0.9,
          height: plateH * 0.82,
          borderRadius: plateH / 2,
          backgroundColor: color.plate,
        }}
      />
      {food && (
        <Image
          source={food.icon}
          resizeMode="contain"
          style={{
            width: foodW,
            height: foodH,
            marginBottom: plateH * 0.35,
            opacity: left === 0 ? 0 : 1,
            transform: [{ translateY: (1-left)*foodH*0.24 }, { scale: 0.52 + 0.48 * left }],
          }}
        />
      )}
      {!food && <Text style={[s.tag, { marginBottom: h * 0.3 }]}>접시에 음식을 담아보세요</Text>}
      {food && (
        <View style={{ position: "absolute", left: space.md, top: space.md }}>
          <Text style={s.head}>{food.name}</Text>
          {food.kcal === null && <Text style={s.muted}>칼로리 확인 필요</Text>}
        </View>
      )}
      <View style={{ position: "absolute", right: space.md, top: space.md }}>
        <Text style={s.tag}>{Math.round(p * 100)}%</Text>
      </View>
      {!!notice && (
        <Text
          style={[
            s.small,
            {
              position: "absolute",
              left: space.md,
              right: space.md,
              bottom: space.xs,
            },
          ]}
        >
          {notice}
        </Text>
      )}
      {p >= 1 && (
        <View
          style={{
            position: "absolute",
            top: "40%",
            borderWidth: 3,
            borderColor: color.success,
            backgroundColor: color.paper,
            borderRadius: space.xs,
            paddingHorizontal: space.md,
            paddingVertical: space.xs,
            transform: [{ rotate: "-6deg" }],
          }}
        >
          <Text style={[s.title, { color: color.success }]}>태우기 완료</Text>
        </View>
      )}
    </View>
  );
}

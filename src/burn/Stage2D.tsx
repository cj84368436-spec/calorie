// WebGL을 쓸 수 없는 브라우저에서도 접시와 남은 양을 평면 그림으로 보여 준다.
import { traceOpacity, type portion } from "./portion";
import { burnDisplay } from "../data/burnDisplay";
import { Image, Text, View } from "react-native";
import type { DisplayFood } from "../data/foods";
import { color, size, space, styles as s } from "../ui/theme";

export function Stage2D({
  food,
  progress: p,
  width: w,
  height: h,
  label,
  serving,
  finale = true,
}: {
  food?: DisplayFood;
  progress: number;
  width: number;
  height: number;
  label: string;
  serving?: ReturnType<typeof portion>;
  finale?: boolean;
}) {
  const plateW = w * 0.86,
    plateH = h * 0.26,
    foodW = w * 0.78,
    foodH = Math.min(h * 0.62, h * 0.81 - (serving ? 68 : 28));
  const left = 1 - Math.min(1, Math.max(0, p));
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        width: w,
        height: h,
        borderRadius: size.radius,
        backgroundColor: p >= 1 && finale ? "#DEF5E7" : color.stage,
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
        <View style={{width:foodW, height:foodH,marginBottom:plateH * 0.35}}>
          {left > 0 && left < 1 && <Image source={food.icon} resizeMode="contain"
            style={{position:"absolute",width:foodW,height:foodH,opacity:traceOpacity(p),tintColor:"#B54F0F"}} />}
          <View style={{position:"absolute",bottom:0,height:foodH * left,alignItems:"center",width:foodW}}>
            <Image source={food.icon} resizeMode="contain" style={{width:foodW * left,height:foodH * left}} />
          </View>
        </View>
      )}
      {!food && <Text style={[s.tag, { marginBottom: h * 0.3 }]}>접시에 음식을 담아보세요</Text>}
      {p >= 1 && finale && (
        <View
          style={{
            position: "absolute",
            top: "36%",
            alignItems:"center",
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
          {serving && <Text style={[s.buttonText,{color:color.success}]}>{burnDisplay(serving.original).kcalLabel} 소각</Text>}
        </View>
      )}
    </View>
  );
}

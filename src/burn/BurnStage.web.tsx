// Browser rendering keeps the physical bottom-up cut without WebGL or battery APIs.
import { useId } from "react";
import { Text, View } from "react-native";
import { Asset } from "expo-asset";
import Svg, { ClipPath, Defs, Ellipse, Image as SvgImage, Polygon, Polyline } from "react-native-svg";
import type { DisplayFood } from "../data/foods";
import type { FlameState } from "../health/cadence";
import { color, size, styles as s } from "../ui/theme";
import { burnEdge, clampBurn } from "./burnProgress";

type Props = {
  food?: DisplayFood;
  behind?: DisplayFood[];
  progress: number;
  state: FlameState;
  width: number;
  height: number;
  reduced: boolean;
  duration?: number;
  label: string;
  entry?: "drop" | "rise";
  finale?: boolean;
  initialProgress?: number;
};

function imageInfo(food: DisplayFood) {
  return Asset.fromModule(food.icon);
}

export function BurnStage({
  food, behind = [], progress, state, width: w, height: h, label, finale = true,
}: Props) {
  const maskId = `food-burn-${useId().replace(/[^a-z0-9_-]/gi, "")}`;
  const fraction = clampBurn(progress);
  const done = fraction === 1;
  const image = food ? imageInfo(food) : undefined;
  const ratio = image?.width && image.height ? image.width / image.height : 1;
  const fw = Math.min(w * size.foodWidthRatio, h * size.foodHeightRatio * ratio);
  const fh = fw / ratio;
  const x = (w - fw) / 2;
  const bottom = Math.min(h * .86, h * .53 + fh / 2);
  const y = bottom - fh;
  const edge = burnEdge(fw, fh, fraction);
  const line = edge.map(([px, py]) => `${x + px},${y + py}`).join(" ");
  const silhouette = `${x},${y} ${x + fw},${y} ${edge.slice().reverse().map(([px, py]) => `${x + px},${y + py}`).join(" ")}`;
  const ember = state === "blue" ? color.blue : color.accent;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ width: w, height: h, overflow: "hidden", borderRadius: size.radius, backgroundColor: color.stage }}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <ClipPath id={maskId}><Polygon points={silhouette} /></ClipPath>
        </Defs>
        <Ellipse cx={w / 2} cy={bottom + h * .04} rx={w * .4} ry={h * .11} fill={color.shadow} opacity={.42} />
        <Ellipse cx={w / 2} cy={bottom - h * .025} rx={w * .44} ry={h * .145} fill={color.rim} />
        <Ellipse cx={w / 2} cy={bottom - h * .04} rx={w * .44} ry={h * .145} fill={color.plate} stroke={color.rim} strokeWidth={2} />
        <Ellipse cx={w / 2} cy={bottom - h * .05} rx={w * .37} ry={h * .095} fill="none" stroke={color.rim} strokeWidth={1.5} />
        {behind.slice(0, 2).reverse().map((item, i) => (
          <SvgImage key={i} href={imageInfo(item)?.uri} x={w * (i ? .33 : .06)} y={h * .23}
            width={w * .60} height={h * .44} preserveAspectRatio="xMidYMid meet" />
        ))}
        {!done && image && (
          <SvgImage href={image.uri} x={x} y={y} width={fw} height={fh}
            preserveAspectRatio="xMidYMid meet" clipPath={`url(#${maskId})`} />
        )}
        {!done && image && fraction > 0 && (
          <Polyline points={line} fill="none" stroke={ember} strokeWidth={1} opacity={.78}
            strokeDasharray="1 4" />
        )}
      </Svg>
      {done && finale && (
        <View style={{ position:"absolute", alignSelf:"center", top:"35%", borderWidth:3, borderRadius:8,
          borderColor:color.success, backgroundColor:color.paper, paddingHorizontal:10, paddingVertical:4,
          transform:[{ rotate:"-10deg" }] }}>
          <Text style={[s.head, { color:color.success }]}>태우기 완료</Text>
        </View>
      )}
      {!food && <Text style={[s.tag, { position:"absolute", top:"35%", alignSelf:"center" }]}>접시에 음식을 담아보세요</Text>}
    </View>
  );
}

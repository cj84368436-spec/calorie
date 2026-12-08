// Browser rendering keeps the bottom-up burn without WebGL or battery APIs.
import { useEffect, useId, useRef, useState } from "react";
import { Text, View } from "react-native";
import { Asset } from "expo-asset";
import Svg, { ClipPath, Defs, Ellipse, G, Image as SvgImage, LinearGradient, Mask, Path, Stop } from "react-native-svg";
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

function BurnScene({
  food, behind = [], progress, state, width: w, height: h, label, reduced, duration = 360, initialProgress = progress, finale = true,
}: Props) {
  const maskId = `food-burn-${useId().replace(/[^a-z0-9_-]/gi, "")}`;
  const target = clampBurn(progress);
  const [frame, setFrame] = useState(() => clampBurn(initialProgress));
  const shown = useRef(frame);
  useEffect(() => {
    if (reduced || shown.current === target || duration <= 0) {
      shown.current = target;
      setFrame(target);
      return;
    }
    const origin = shown.current;
    const start = performance.now();
    let raf: number;
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      shown.current = t === 1 ? target : origin + (target - origin) * (1 - (1 - t) ** 3);
      setFrame(shown.current);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration, reduced, target]);
  const fraction = reduced ? target : frame;
  const done = fraction === 1;
  const image = food ? imageInfo(food) : undefined;
  const ratio = image?.width && image.height ? image.width / image.height : 1;
  const fw = Math.min(w * size.foodWidthRatio, h * size.foodHeightRatio * ratio);
  const fh = fw / ratio;
  const x = (w - fw) / 2;
  const bottom = Math.min(h * .86, h * .53 + fh / 2);
  const y = bottom - fh;
  const edge = burnEdge(fw, fh, fraction);
  const point = ([px, py]: readonly [number, number]) => `${x + px},${y + py}`;
  // A continuous spline avoids the triangular notches of the old polygon.
  const curve = edge.slice(1).map((p, i) => {
    const q = edge[i];
    return `Q${point(q)} ${point([(q[0] + p[0]) / 2, (q[1] + p[1]) / 2])}`;
  }).join(" ") + ` L${point(edge[edge.length - 1])}`;
  const seam = `M${point(edge[0])} ${curve}`;
  const silhouette = `${seam} V${y} H${x} Z`;
  const blue = state === "blue";
  const ember = blue ? "#428ee0" : "#e47929";
  const hasCombustion = !!image && fraction > 0 && !done;
  const intensity = Math.min(1, fraction * 18, (1 - fraction) * 9);
  const flameSize = Math.min(fw * .15, fh * .28, 82);
  const art = { href: image?.uri, x, y, width: fw, height: fh, preserveAspectRatio: "xMidYMid meet" };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ width: w, height: h, overflow: "hidden", borderRadius: size.radius, backgroundColor: color.stage }}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <Defs>
          <ClipPath id={maskId}><Path d={silhouette} /></ClipPath>
          {hasCombustion && <Mask id={`${maskId}-alpha`} maskType="alpha"
            x={x} y={y} width={fw} height={fh} maskUnits="userSpaceOnUse">
            <SvgImage {...art} />
          </Mask>}
          <LinearGradient id={`${maskId}-fire`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={blue ? "#def3ff" : "#ffe7a4"} stopOpacity={.25} />
            <Stop offset="38%" stopColor={blue ? "#9fe3ff" : "#ffd067"} />
            <Stop offset="75%" stopColor={ember} />
            <Stop offset="100%" stopColor={blue ? "#4788d4" : "#cd521e"} stopOpacity={.18} />
          </LinearGradient>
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
          <SvgImage {...art} clipPath={fraction > 0 ? `url(#${maskId})` : undefined} />
        )}
        {hasCombustion && (
          <>
            <G mask={`url(#${maskId}-alpha)`} clipPath={`url(#${maskId})`}>
              <Path d={seam} fill="none" stroke={color.char}
                strokeWidth={Math.max(4, fh * .048)} opacity={.69 * intensity} />
              <Path d={seam} fill="none" stroke={ember}
                strokeWidth={Math.max(1.6, fh * .014)} opacity={.91 * intensity} />
            </G>
            {[{ at: .26, scale: .76 }, { at: .49, scale: 1 }, { at: .70, scale: .65 }].map(({ at, scale }, i) => {
              const [px, py] = edge[Math.round(at * (edge.length - 1))];
              const f = flameSize * scale;
              return (
                <G key={at} transform={`translate(${x + px} ${y + py + f * .16}) scale(${f})`} opacity={.92 * intensity}>
                  <G id={`${maskId}-tongue-${i}`}>
                    <Path d="M-.45 .05 C-.52 -.17 -.29 -.31 -.29 -.55 C-.16 -.49 -.12 -.40 -.11 -.32 C.00 -.44 .12 -.64 .08 -.90 C.36 -.77 .30 -.51 .28 -.37 C.39 -.42 .42 -.32 .43 -.25 C.51 -.08 .39 .10 .16 .16 C-.07 .23 -.34 .17 -.45 .05Z"
                      fill={`url(#${maskId}-fire)`} />
                    <Path d="M-.19 .07 C-.24 -.07 -.04 -.14 .04 -.38 C.20 -.26 .06 -.18 .21 -.11 C.29 .02 .13 .15 -.02 .14Z"
                      fill={blue ? "#e1f6ff" : "#ffe6a1"} opacity={.85} />
                  </G>
                </G>
              );
            })}
          </>
        )}
      </Svg>
      {hasCombustion && !reduced && (
        <style>{`
          @keyframes ${maskId}-flicker {
            0%, 100% { transform: skewX(-7deg) scaleY(.88); }
            45% { transform: skewX(8deg) scaleY(1.08); }
            70% { transform: skewX(-3deg) scaleY(.97); }
          }
          @media (prefers-reduced-motion: no-preference) {
            #${maskId}-tongue-0, #${maskId}-tongue-1, #${maskId}-tongue-2 {
              transform-box: fill-box; transform-origin: center bottom;
              animation: ${maskId}-flicker .98s ease-in-out infinite;
            }
            #${maskId}-tongue-1 { animation-delay: -.44s; animation-duration: .84s; }
            #${maskId}-tongue-2 { animation-delay: -.72s; animation-duration: 1.15s; }
          }
        `}</style>
      )}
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

export function BurnStage(props: Props) {
  return <BurnScene key={props.food?.id ?? "empty"} {...props} />;
}

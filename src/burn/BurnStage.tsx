// 모든 음식에 같은 접시, 소각 마스크, 불꽃과 완료 시간축을 적용한다.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import {
  Canvas,
  Group,
  Image as SkImage,
  ImageShader,
  Oval,
  Rect,
  Shader,
  useImage,
  LinearGradient,
  vec,
} from "@shopify/react-native-skia";
import Animated, {
  Easing,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withTiming,
  withSequence,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useLowPowerMode } from "expo-battery";
import type { DisplayFood } from "../data/foods";
import type { FlameState } from "../health/cadence";
import { color, size, space, styles as s } from "../ui/theme";
import { Stamp } from "../ui/Stamp";
import { mask } from "./burnMask";
import { Flame } from "./flame";
import { Particles } from "./particles";
import { clampBurn } from "./burnProgress";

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
function UnderFood({
  food,
  x,
  y,
  w,
  h,
}: {
  food: DisplayFood;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  const im = useImage(food.icon);
  return <SkImage image={im} x={x} y={y} width={w} height={h} fit="contain" />;
}
function VisibleFlame(props: React.ComponentProps<typeof Flame>) {
  const active = props.kind === props.state;
  const [linger, setLinger] = useState(active);
  useEffect(() => {
    if (active) {
      setLinger(true);
      return;
    }
    const id = setTimeout(() => setLinger(false), 260);
    return () => clearTimeout(id);
  }, [active]);
  return active || linger ? <Flame {...props} /> : null;
}
export function BurnStage({
  food,
  behind = [],
  progress: rawProgress,
  state,
  width: w,
  height: h,
  reduced,
  duration = 300,
  label,
  entry,
  finale = true,
  initialProgress = rawProgress,
}: Props) {
  const progress = clampBurn(rawProgress);
  const initial = clampBurn(initialProgress);
  const img = useImage(food?.icon ?? null);
  const low = useLowPowerMode();
  const p = useSharedValue(initial);
  const clock = useSharedValue(0);
  const elapsed = useSharedValue(initial >= 1 ? 1500 : -1);
  const last = useSharedValue(0);
  const slowFrames = useSharedValue(0);
  const entryTime = useSharedValue(entry && !reduced ? 0 : 300);
  const done = progress >= 1;
  useEffect(() => {
    if (done && elapsed.value < 0 && !reduced) {
      p.value = withSequence(
        withTiming(0.95, { duration: 60 }),
        withTiming(0.987, { duration: 140, easing: Easing.in(Easing.quad) }),
        withTiming(1, { duration: 90 }),
      );
    } else {
      p.value = withTiming(progress, {
        duration: reduced ? 0 : duration,
        easing: Easing.out(Easing.cubic),
      });
    }
    if (done && elapsed.value < 0) elapsed.value = 0;
    if (!done) elapsed.value = -1;
  }, [progress, reduced, duration, done, elapsed, p]);
  const ticker = useFrameCallback((frame) => {
    const dt = frame.timestamp - last.value;
    if ((frame.timeSincePreviousFrame ?? 16) > 24)
      slowFrames.value = Math.min(60, slowFrames.value + 1);
    else slowFrames.value = Math.max(0, slowFrames.value - 0.1);
    if ((low || slowFrames.value > 18) && dt < 32) return;
    last.value = frame.timestamp;
    const step = Math.min(dt, 64);
    if (!reduced && !done) clock.value += step;
    if (elapsed.value >= 0 && elapsed.value < 1500)
      elapsed.value = Math.min(1500, elapsed.value + step);
    if (entryTime.value < 300)
      entryTime.value = Math.min(300, entryTime.value + step);
  });
  useEffect(() => {
    ticker.setActive(!!food && (!reduced || done));
    if (!done) return;
    const stop = setTimeout(() => {
      elapsed.value = 1500;
      ticker.setActive(false);
    }, 1520);
    return () => clearTimeout(stop);
  }, [done, food, reduced, ticker, elapsed]);
  const ratio = img ? img.width() / img.height() : 1;
  const fw = Math.min(
      w * size.foodWidthRatio,
      h * size.foodHeightRatio * ratio,
    ),
    fh = fw / ratio;
  const bottom = Math.min(h * 0.86, h * 0.53 + fh / 2),
    x = (w - fw) / 2,
    y = bottom - fh;
  const uniforms = useDerivedValue(() => ({ bottom, h: fh, p: p.value }));
  const transform = useDerivedValue(() => {
    const t = elapsed.value;
    const scale =
      reduced || t < 180
        ? 1
        : t < 210
          ? 1 + (0.06 * (t - 180)) / 30
          : Math.max(0.85, 1.06 - (0.21 * (t - 210)) / 80);
    return [
      {
        translateY:
          (entry === "rise" ? 26 : -26) * (1 - entryTime.value / 300) ** 2,
      },
      { scale },
    ];
  });
  const foodAlpha = useDerivedValue(() =>
    elapsed.value < 200 ? 1 : Math.max(0, 1 - (elapsed.value - 200) / 90),
  );
  const blue = useSharedValue(state === "blue" ? 1 : 0);
  useEffect(() => {
    blue.value = withTiming(state === "blue" ? 1 : 0, { duration: 250 });
  }, [state, blue]);
  const shade = useAnimatedStyle(() => ({ opacity: blue.value * 0.26 }));
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        height: h,
        width: w,
        overflow: "hidden",
        borderRadius: size.radius,
        backgroundColor: color.stage,
      }}
    >
      <Animated.View
        style={[
          { position: "absolute", inset: 0, backgroundColor: color.dark },
          shade,
        ]}
      />
      <Canvas style={{ flex: 1 }}>
        <Oval
          x={w * 0.1}
          y={bottom - h * 0.09}
          width={w * 0.8}
          height={h * 0.24}
          color={color.shadow}
          opacity={0.42}
        />
        <Oval
          x={w * 0.06}
          y={bottom - h * 0.17}
          width={w * 0.88}
          height={h * 0.29}
          color={color.rim}
        />
        <Oval
          x={w * 0.06}
          y={bottom - h * 0.19}
          width={w * 0.88}
          height={h * 0.29}
        >
          <LinearGradient
            start={vec(0, bottom - h * 0.18)}
            end={vec(0, bottom + h * 0.1)}
            colors={[color.surface, color.plate, color.rim]}
          />
        </Oval>
        <Oval
          x={w * 0.13}
          y={bottom - h * 0.146}
          width={w * 0.74}
          height={h * 0.192}
          style="stroke"
          strokeWidth={1.5}
          color={color.rim}
        />
        {behind
          .slice(0, 2)
          .reverse()
          .map((f, i) => (
            <UnderFood
              key={i}
              food={f}
              x={w * (i === 0 ? 0.06 : 0.33)}
              y={h * 0.23}
              w={w * 0.6}
              h={h * 0.44}
            />
          ))}
        <Group origin={vec(w / 2, bottom)} transform={transform}>
          {img && (
            <Group opacity={foodAlpha}>
              <Rect x={x} y={y} width={fw} height={fh}>
                <Shader source={mask} uniforms={uniforms}>
                  <ImageShader
                    image={img}
                    rect={{ x, y, width: fw, height: fh }}
                    fit="fill"
                    tx="clamp"
                    ty="clamp"
                  />
                </Shader>
              </Rect>
            </Group>
          )}
          {img &&
            food &&
            (["idle", "slow", "fast", "blue"] as const).map((kind) => (
              <VisibleFlame
                key={kind}
                kind={kind}
                state={state}
                p={p}
                clock={clock}
                bottom={bottom}
                h={fh}
                cx={w / 2}
                w={fw}
                canvasW={w}
                canvasH={h}
              />
            ))}
        </Group>
        {done && !reduced && (
          <Particles
            elapsed={elapsed}
            cx={w / 2}
            cy={bottom - fh * 0.7}
            count={low ? 6 : 16}
          />
        )}
      </Canvas>
      {done && finale && <Stamp elapsed={elapsed} reduced={reduced} />}
      {!food && (
        <Text
          style={[
            s.tag,
            { position: "absolute", top: "35%", alignSelf: "center" },
          ]}
        >
          접시에 음식을 담아보세요
        </Text>
      )}
      {food && (
        <View style={{ position: "absolute", left: space.md, top: space.md }}>
          <Text style={s.head}>{food.name}</Text>
          {food.kcal === null && <Text style={s.muted}>칼로리 확인 필요</Text>}
          {state === "blue" && <Text style={s.buttonText}>강불</Text>}
        </View>
      )}
    </View>
  );
}

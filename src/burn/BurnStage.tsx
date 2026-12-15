// 모든 음식에 같은 접시, 소각 마스크, 불꽃과 완료 시간축을 적용한다.
import { useEffect, useRef, useState } from "react";
import { Platform, Text, View } from "react-native";
import {
  Canvas,
  Group,
  Image as SkImage,
  ImageShader,
  Oval,
  Rect,
  RoundedRect,
  Shader,
  Skia,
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

// 웹에는 저전력 모드 API가 없어 항상 false로 둔다.
const useLowPower = Platform.OS === "web" ? () => false : useLowPowerMode;
import type { DisplayFood } from "../data/foods";
import type { FlameState } from "../health/cadence";
import { color, size, space, styles as s } from "../ui/theme";
import { Stamp } from "../ui/Stamp";
import { maskEffect } from "./burnMask";
import { burnPlacement } from "./plate";
import { Flame } from "./flame";
import { Particles } from "./particles";
import { Stage2D } from "./Stage2D";
import { skiaReady, webglAvailable } from "./webgl";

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
  ignite?: boolean;
};
function UnderFood({
  food,
  x,
  y,
  size: s,
}: {
  food: DisplayFood;
  x: number;
  y: number;
  size: number;
}) {
  const im = useImage(food.icon);
  return (
    <Group opacity={0.75}>
      <RoundedRect
        x={x}
        y={y}
        width={s}
        height={s}
        r={s * 0.3}
        color={color.surface}
      />
      {im && (
        <SkImage
          image={im}
          x={x + s * 0.14}
          y={y + s * 0.14}
          width={s * 0.72}
          height={s * 0.72}
          fit="contain"
        />
      )}
    </Group>
  );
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
// 스키아 캔버스를 만들 수 없는 브라우저에서는 흰 화면 대신 평면 그림을 쓴다.
// 스키아 갈고리(useImage 등)는 캔버스킷이 없으면 던지므로, 쓸 수 있을 때만 아래 무대를 연다.
export function BurnStage(props: Props) {
  const flat = Platform.OS === "web" && (!webglAvailable() || !skiaReady());
  if (flat)
    return (
      <Stage2D
        food={props.food}
        progress={props.progress}
        width={props.width}
        height={props.height}
        label={props.label}
        notice="이 브라우저에서는 조각 효과를 켤 수 없어 간단한 화면으로 보여드려요"
      />
    );
  return <SkiaStage {...props} />;
}

function SkiaStage({
  food,
  behind = [],
  progress,
  state,
  width: w,
  height: h,
  reduced,
  duration = 300,
  label,
  entry,
  finale = true,
  initialProgress = progress,
  ignite,
}: Props) {
  const img = useImage(food?.icon ?? null);
  const low = useLowPower();
  const done = progress >= 1;
  // 방금 담은 음식이 이미 걸음으로 다 타 버린 날에도 타는 과정을 한 번 보여 준다.
  const igniteRef = useRef(false);
  const [igniting, setIgniting] = useState(false);
  const p = useSharedValue(ignite ? 0 : initialProgress);
  const clock = useSharedValue(0);
  const heat = useSharedValue(0);
  const previousProgress = useRef(initialProgress);
  useEffect(() => {
    const advances = progress > previousProgress.current;
    previousProgress.current = progress;
    if (reduced || (!advances && !igniting)) {
      if (reduced || progress === 0) heat.value = 0;
      return;
    }
    heat.value = withSequence(
      withTiming(1, { duration: 115 }),
      withTiming(0, { duration: igniting ? 1185 : 780 }),
    );
  }, [progress, igniting, reduced, heat]);
  const elapsed = useSharedValue(
    initialProgress >= 1 && !ignite ? 1500 : -1,
  );
  const last = useSharedValue(0);
  const slowFrames = useSharedValue(0);
  const entryTime = useSharedValue(entry && !reduced ? 0 : 300);
  useEffect(() => {
    if (igniteRef.current || !ignite || !done || reduced) return;
    igniteRef.current = true;
    p.value = 0;
    elapsed.value = -1;
    setIgniting(true);
  }, [ignite, done, reduced, elapsed, p]);
  useEffect(() => {
    if (!igniting) return;
    p.value = withTiming(1, {
      duration: 1100,
      easing: Easing.inOut(Easing.quad),
    });
    const id = setTimeout(() => {
      elapsed.value = 0;
      igniteRef.current = false;
      setIgniting(false);
    }, 1100);
    return () => clearTimeout(id);
  }, [igniting, elapsed, p]);
  useEffect(() => {
    if (igniteRef.current && done) return;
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
    if (!reduced && (!done || igniting)) clock.value += step;
    if (elapsed.value >= 0 && elapsed.value < 1500)
      elapsed.value = Math.min(1500, elapsed.value + step);
    if (entryTime.value < 300)
      entryTime.value = Math.min(300, entryTime.value + step);
  });
  useEffect(() => {
    ticker.setActive(!!food && (!reduced || done));
    if (!done) return;
    const stop = setTimeout(
      () => {
        elapsed.value = 1500;
        ticker.setActive(false);
      },
      igniting ? 1100 + 1520 : 1520,
    );
    return () => clearTimeout(stop);
  }, [done, food, reduced, ticker, elapsed, igniting]);
  const ratio = img ? img.width() / img.height() : 1;
  const fw = Math.min(
      w * size.foodWidthRatio,
      h * size.foodHeightRatio * ratio,
    ),
    fh = fw / ratio;
  const bottom = Math.min(h * 0.86, h * 0.53 + fh / 2),
    x = (w - fw) / 2,
    y = bottom - fh;
  const transform = useDerivedValue(() => {
    const t = elapsed.value;
    const pulse =
      reduced || t < 180
        ? 1
        : t < 210
          ? 1 + (0.06 * (t - 180)) / 30
          : Math.max(0.85, 1.06 - (0.21 * (t - 210)) / 80);
    // 타는 동안 남은 음식이 접시 쪽으로 줄면서 잘린 경계가 접시 면에 붙어 있게 한다.
    // 모션을 줄여도 잘린 음식의 밑면은 접시 위에 고정한다.
    const placement = burnPlacement(p.value, fh);
    return [
      {
        translateY:
          (entry === "rise" ? 26 : -26) * (1 - entryTime.value / 300) ** 2 +
          placement.translateY,
      },
      { scale: pulse * placement.scale },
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
  const uniforms = useDerivedValue(() => ({
    bottom,
    h: fh,
    p: p.value,
    heat: heat.value,
    blue: blue.value,
    time: reduced ? 0 : clock.value / 1000,
  }));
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
        {behind.slice(0, 2).map((f, i) => {
          const thumb = Math.min(52, Math.max(34, h * 0.15));
          return (
            <UnderFood
              key={i}
              food={f}
              x={w - space.md - thumb - i * (thumb + 6)}
              y={space.md + 26}
              size={thumb}
            />
          );
        })}
        {food && !done && <Oval x={w * 0.25} y={bottom - h * 0.015}
          width={w * 0.5} height={h * 0.07} color="#713407" opacity={0.12} />}
        <Group origin={vec(w / 2, bottom)} transform={transform}>
          {img && (
            <Group opacity={foodAlpha}>
              <Rect x={x} y={y} width={fw} height={fh}>
                <Shader source={maskEffect()} uniforms={uniforms}>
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
                state={igniting ? "fast" : state}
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

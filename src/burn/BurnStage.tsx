// 모든 음식에 같은 접시, 소각 마스크, 불꽃과 완료 시간축을 적용한다.
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import {
  Canvas,
  Group,
  Image as SkImage,
  ImageShader,
  Oval,
  Rect,
  ColorMatrix,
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
import { color, size, styles as s } from "../ui/theme";
import { Stamp } from "../ui/Stamp";
import { maskEffect } from "./burnMask";
import { finishDuration, traceOpacity, type portion } from "./portion";
import { burnDisplay } from "../data/burnDisplay";
import { burnPlacement } from "./plate";
import { Flame } from "./flame";
import { Particles } from "./particles";
import { Stage2D } from "./Stage2D";
import { skiaReady, webglAvailable } from "./webgl";

type Props = {
  food?: DisplayFood;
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
  serving?: ReturnType<typeof portion>;
};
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
  const { serving, food, progress, state } = props;
  const [original, setOriginal] = useState(false);
  const comparable = !!serving && !!food && food.kcal !== null && progress > 0;
  const before = comparable && original;
  useEffect(() => {
    if (!original) return;
    // 새 활동 기록은 그대로 반영하며, 비교 화면은 잠시 뒤 자동으로 닫는다.
    const timer = setTimeout(() => setOriginal(false), 4000);
    return () => clearTimeout(timer);
  }, [original]);
  useEffect(() => setOriginal(false), [progress, food?.id]);
  const amount = serving && burnDisplay(before ? serving.original : serving.left).kcalLabel;
  const caption = !food ? "" : food.kcal === null ? "칼로리 확인 필요"
    : !serving ? "" : before ? "처음 담은 양 · " + amount
    : progress >= 1 ? "소각 완료" : progress > 0 ? amount + " 남음" : amount;
  return (
    <View style={{width:props.width,height:props.height}}>
      {flat ? (
        <Stage2D {...props} progress={before ? 0 : progress}
          label={before ? food.name + " 처음 담은 양" : props.label} />
      ) : <SkiaStage {...props} before={before} />}
      {food && <View pointerEvents="box-none" style={{
        position:"absolute", top:12, left:16, right:12, flexDirection:"row",
        alignItems:"flex-start", justifyContent:"space-between", gap:8,
      }}>
        <View pointerEvents="none" style={{flexShrink:1}}>
          <Text style={s.head} numberOfLines={1}>{food.name}</Text>
          {!!caption && <Text style={[s.buttonText,{fontSize:14,marginTop:3}]}>
            {state === "blue" && !before ? "강불 · " : ""}{caption}
          </Text>}
        </View>
        {comparable && <Pressable
          accessibilityRole="button"
          accessibilityLabel={before ? "현재 양 보기" : "처음 양 보기"}
          accessibilityState={{selected:before}}
          onPress={() => setOriginal(value => !value)}
          style={({pressed}) => ({minHeight:44,paddingHorizontal:14,borderRadius:22,
            justifyContent:"center",backgroundColor:before ? color.ink : color.paper,opacity:pressed ? 0.76 : 1})}>
          <Text style={[s.buttonText,{color:before ? color.surface : color.ink}]}>
            {before ? "현재 양 보기" : "처음 양 보기"}
          </Text>
        </Pressable>}
      </View>}
    </View>
  );
}

function SkiaStage({
  before,
  serving,
  food,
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
}: Props & { before: boolean }) {
  const img = useImage(food?.icon ?? null);
  const low = useLowPower();
  const done = progress >= 1;
  // 방금 담은 음식이 이미 걸음으로 다 타 버린 날에도 타는 과정을 한 번 보여 준다.
  const start = useRef(ignite && !reduced ? 0 : initialProgress).current;
  const [igniting, setIgniting] = useState(false);
  const p = useSharedValue(start);
  const compare = useSharedValue(0);
  useEffect(() => {
    compare.value = withTiming(before ? 1 : 0, {
      duration: reduced ? 0 : before ? 310 : 620, easing: Easing.inOut(Easing.cubic),
    });
  }, [before, reduced, compare]);
  const shown = useDerivedValue(() => p.value * (1 - compare.value));
  const trace = useDerivedValue(() => traceOpacity(shown.value));
  const shadow = useDerivedValue(() => (1 - shown.value) * 0.15);
  const clock = useSharedValue(0);
  const heat = useSharedValue(0);
  const elapsed = useSharedValue(start >= 1 ? 1500 : -1);
  const last = useSharedValue(0);
  const slowFrames = useSharedValue(0);
  const entryTime = useSharedValue(entry && !reduced ? 0 : 300);
  useEffect(() => {
    // 실제 표시 중인 양에서 이어서 태운다. 정정·취소 시에는 타이머와 불씨도 함께 취소한다.
    const from = p.value;
    const advances = !reduced && progress > from;
    const finish = advances && done ? finishDuration(from) : 0;
    heat.value = advances ? withSequence(
      withTiming(1, { duration: 115 }),
      withTiming(0, { duration: Math.max(780, finish) }),
    ) : 0;
    p.value = reduced ? progress : withTiming(progress, {
      duration: finish || duration,
      easing: finish ? Easing.inOut(Easing.quad) : Easing.out(Easing.cubic),
    });
    setIgniting(finish > 0);
    if (!finish) {
      elapsed.value = done ? 1500 : -1;
      return;
    }
    elapsed.value = -1;
    const timer = setTimeout(() => {
      elapsed.value = 0;
      setIgniting(false);
    }, finish);
    return () => clearTimeout(timer);
  }, [progress, reduced, duration, done, elapsed, p, heat]);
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
    ticker.setActive(!!food && !reduced);
    if (!done) return;
    const stop = setTimeout(
      () => {
        elapsed.value = 1500;
        ticker.setActive(false);
      },
      igniting ? 2620 : 1520,
    );
    return () => clearTimeout(stop);
  }, [done, food, reduced, ticker, elapsed, igniting]);
  const ratio = img ? img.width() / img.height() : 1;
  const fw = Math.min(
      w * size.foodWidthRatio,
      (serving ? h * 0.86 - 68 : h * size.foodHeightRatio) * ratio,
    ),
    fh = fw / ratio;
  const bottom = serving ? h * 0.86 : Math.min(h * 0.86, h * 0.53 + fh / 2),
    x = (w - fw) / 2,
    y = bottom - fh;
  const transform = useDerivedValue(() => {
    // 타는 동안 남은 음식이 접시 쪽으로 줄면서 잘린 경계가 접시 면에 붙어 있게 한다.
    // 모션을 줄여도 잘린 음식의 밑면은 접시 위에 고정한다.
    const placement = burnPlacement(shown.value, fh);
    return [
      {
        translateY:
          (entry === "rise" ? 26 : -26) * (1 - entryTime.value / 300) ** 2 +
          placement.translateY,
      },
      { scale: placement.scale },
    ];
  });
  const blue = useSharedValue(state === "blue" ? 1 : 0);
  useEffect(() => {
    blue.value = withTiming(state === "blue" ? 1 : 0, { duration: 250 });
  }, [state, blue]);
  const shade = useAnimatedStyle(() => ({ opacity: blue.value * 0.26 }));
  const uniforms = useDerivedValue(() => ({
    bottom,
    h: fh,
    p: shown.value,
    heat: heat.value,
    blue: blue.value,
    time: reduced ? 0 : clock.value / 1000,
  }));
  return (
    <View
      accessible
      accessibilityLabel={before ? food?.name + " 처음 담은 양" : label}
      style={{
        height: h,
        width: w,
        overflow: "hidden",
        borderRadius: size.radius,
        backgroundColor: done && !before && finale ? "#DEF5E7" : color.stage,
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
        {food && <Oval x={w * 0.25} y={bottom - h * 0.015}
          width={w * 0.5} height={h * 0.07} color="#713407" opacity={shadow} />}
        {img && serving && <Group opacity={trace}>
          <SkImage image={img} x={x} y={y} width={fw} height={fh} fit="fill">
            <ColorMatrix matrix={[
              0, 0, 0, 0, 0.71,
              0, 0, 0, 0, 0.31,
              0, 0, 0, 0, 0.06,
              0, 0, 0, 1, 0,
            ]} />
          </SkImage>
        </Group>}
        <Group origin={vec(w / 2, bottom)} transform={transform}>
          {img && (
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
          )}
          {img &&
            food &&
            (["idle", "slow", "fast", "blue"] as const).map((kind) => (
              <VisibleFlame
                key={kind}
                kind={kind}
                state={before ? "done" : igniting ? "fast" : state}
                p={shown}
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
        {done && !before && !reduced && (
          <Particles
            elapsed={elapsed}
            cx={w / 2}
            cy={bottom - fh * 0.7}
            count={low ? 6 : 16}
          />
        )}
      </Canvas>
      {done && !before && finale && <Stamp elapsed={elapsed} reduced={reduced}
        amount={serving ? burnDisplay(serving.original).kcalLabel : undefined} />}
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
    </View>
  );
}

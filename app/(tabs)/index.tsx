// 오늘의 접시, 전체 소각 게이지와 운동 기록을 한 화면에서 조작한다.
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Redirect, router } from "expo-router";
import {
  Flame as FlameIcon,
  Footprints,
  Layers,
  Settings2,
  Activity,
  ChartNoAxesColumnIncreasing,
  Dumbbell,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useAudioPlayer } from "expo-audio";
import { BurnStage } from "../../src/burn/BurnStage";
import { remainingMinutes, remainingSteps } from "../../src/data/calc";
import { foodById } from "../../src/data/foods";
import { durations, labels, type Workout } from "../../src/data/met";
import { totalKcal, quotaReached, type DayLog } from "../../src/data/rollover";
import { usePro } from "../../src/store/usePro";
import { flameState } from "../../src/health/cadence";
import { choose, discard, inject, workout } from "../../src/store/useDayLog";
import { usePlate, progress } from "../../src/store/usePlate";
import { Button, Page, Sheet } from "../../src/ui/Controls";
import { Mascot } from "../../src/ui/Mascot";
import { Gauge } from "../../src/ui/Gauge";
import { Tag } from "../../src/ui/Tag";
import { useStageVisible } from "../../src/ui/useStageVisible";
import { color, size, space, styles as s } from "../../src/ui/theme";
import { demoBadge } from "../../src/legal/notices";

const icons = {
  walk: Footprints,
  run: Activity,
  stairs: ChartNoAxesColumnIncreasing,
  strength: Dumbbell,
};
export default function Main() {
  const { book, day, items, pending, top } = usePlate();
  const access = usePro();
  const limited = !access.pro && quotaReached(book);
  const { width, height } = useWindowDimensions(),
    { visible, quiet } = useStageVisible();
  const [viewportHeight, setViewportHeight] = useState(0);
  const [summaryHeight, setSummaryHeight] = useState(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const [list, open] = useState(false),
    [type, select] = useState<Workout>(),
    [now, setNow] = useState(Date.now);
  const [shown, show] = useState(top?.uid),
    [entering, enter] = useState<"drop" | "rise">();
  const current =
    items.find((i) => i.uid === (day.completionUid ?? shown)) ?? top;
  const total = totalKcal(day),
    left = Math.max(0, total - day.burnKcal),
    kg = book.settings.weight;
  const steps = remainingSteps(left, kg),
    walk = remainingMinutes(left, "walk", kg);
  const pct = day.percent >= 100 ? 100 : Math.min(99, Math.round(day.percent)),
    reduced = quiet || book.settings.reduceMotion;
  const last = day.workouts[day.workouts.length - 1]?.at ?? 0;
  const lastVisible = useRef<DayLog | undefined>(undefined);
  const previousItem = lastVisible.current?.items.find(
    (i) => i.uid === current?.uid,
  );
  const startProgress =
    lastVisible.current?.date === day.date && current
      ? previousItem
        ? progress(previousItem)
        : 0
      : undefined;
  useEffect(() => {
    if (visible) lastVisible.current = day;
  }, [visible, day]);
  const previousDate = useRef(day.date);
  const [dateNotice, newDateNotice] = useState(false);
  useEffect(() => {
    if (day.date === previousDate.current) return;
    previousDate.current = day.date;
    newDateNotice(true);
    const id = setTimeout(() => newDateNotice(false), 4000);
    return () => clearTimeout(id);
  }, [day.date]);
  const state = flameState(
    day.percent,
    day.cadence,
    day.changedAt,
    last,
    Math.max(now, last),
    day.blueAt,
  );
  const completion = day.completionUid;
  const [stampShown, setStampShown] = useState<string>();
  useEffect(() => {
    setStampShown(undefined);
    if (!visible || !completion) return;
    const delay = setTimeout(
      () => setStampShown(completion),
      reduced ? 300 : 900,
    );
    return () => clearTimeout(delay);
  }, [completion, visible, reduced]);
  const showResult = !!completion && stampShown === completion;
  const todayCards = book.showcase.filter((card) => card.date === day.date);
  const sound = useAudioPlayer(require("../../assets/sizzle.wav"));
  const lastFlame = useRef(state);
  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [visible]);
  useEffect(() => {
    if (visible && state === "blue" && lastFlame.current !== "blue") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (book.settings.sound) {
        void sound.seekTo(0).then(() => sound.play());
      }
    }
    lastFlame.current = state;
  }, [visible, state, sound, book.settings.sound]);
  useEffect(() => {
    if (
      !top ||
      top.uid === shown ||
      (current?.burned === current?.kcal && !pending.length)
    )
      return;
    const delay = current && progress(current) >= 1 && !reduced ? 400 : 0;
    const id = setTimeout(() => {
      enter(delay ? "rise" : "drop");
      show(top.uid);
    }, delay);
    return () => clearTimeout(id);
  }, [
    current?.uid,
    current?.burned,
    current?.kcal,
    top?.uid,
    shown,
    pending.length,
    reduced,
  ]);
  if (!book.settings.onboarded) return <Redirect href="/onboarding" />;
  const stageW = width - 2 * space.md,
    targetHeight = height * size.stageRatio;
  const stageH =
    viewportHeight && summaryHeight
      ? Math.min(
          targetHeight,
          Math.max(size.tap, viewportHeight - summaryHeight - space.sm),
        )
      : targetHeight;
  const currentFood = current ? foodById(current.foodId) : undefined;
  const others = pending
    .filter((i) => i.uid !== current?.uid)
    .slice(0, 2)
    .map((i) => foodById(i.foodId));
  const label =
    (currentFood?.name ?? "빈 접시") +
    ", " +
    pct +
    "퍼센트 소각, " +
    steps +
    "보 남음";
  return (
    <Page>
      <View style={s.bar}>
        <View style={s.row}>
          <FlameIcon size={22} color={color.accent} />
          <Text style={s.head}>칼로리</Text>
          <Text style={s.muted}>
            오늘 · {Number(day.date.slice(5, 7))}월 {Number(day.date.slice(8))}
            일
          </Text>
        </View>
        <View style={s.row}>
          {book.settings.demo && (
            <Button label="데모 걸음" onPress={() => setDemoOpen(true)} />
          )}
          <Pressable
            accessibilityLabel="설정"
            style={s.icon}
            onPress={() => router.push("/settings")}
          >
            <Settings2 color={color.ink} size={23} />
          </Pressable>
        </View>
      </View>
      {book.settings.demo && (
        <View
          accessibilityRole="alert"
          style={[
            s.body,
            {
              flexDirection: "row",
              alignItems: "center",
              gap: space.xs,
              backgroundColor: color.pale,
              paddingVertical: space.xs,
              borderTopWidth: 1,
              borderBottomWidth: 1,
              borderColor: color.line,
            },
          ]}
        >
          <Text style={s.tag}>{demoBadge}</Text>
          <Text style={s.small}>실제 기록에 저장되지 않아요</Text>
        </View>
      )}
      <ScrollView
        style={{ flex: 1 }}
        onLayout={({ nativeEvent }) =>
          setViewportHeight(nativeEvent.layout.height)
        }
        contentContainerStyle={[s.body, { paddingBottom: space.sm }]}
      >
        <View>
          {visible ? (
            <BurnStage
              key={current?.uid ?? "empty"}
              food={currentFood}
              behind={others}
              progress={current ? progress(current) : 0}
              state={current && progress(current) >= 1 ? "done" : state}
              width={stageW}
              height={stageH}
              reduced={reduced}
              initialProgress={startProgress}
              entry={
                entering ??
                (current && Date.now() - current.addedAt < 1200
                  ? "drop"
                  : undefined)
              }
              finale={!!completion}
              label={label}
            />
          ) : (
            <View style={{ height: stageH }} />
          )}
          <Pressable
            style={[
              s.row,
              {
                position: "absolute",
                right: space.sm,
                bottom: space.sm,
                backgroundColor: color.paper,
                paddingHorizontal: space.sm,
                minHeight: size.tap,
                borderRadius: size.radius,
              },
            ]}
            accessibilityLabel="접시 목록"
            onPress={() => open(true)}
          >
            <Layers size={16} color={color.accent} />
            <Text style={s.buttonText}>
              {pending.length > 3
                ? "+" + (pending.length - 3) + "개 더"
                : "접시 " + pending.length}
            </Text>
          </Pressable>
        </View>
        <View
          onLayout={({ nativeEvent }) =>
            setSummaryHeight(nativeEvent.layout.height)
          }
          style={{ gap: space.xs }}
        >
          <View style={s.spread}>
            <Text style={s.tag}>
              {steps.toLocaleString()}보 남음 · 산책 {walk}분
            </Text>
            <Tag text={pct + "%"} />
          </View>
          <Gauge percent={pct} duration={reduced || !visible ? 0 : 300} />
          <View style={s.spread}>
            <Text style={s.small}>
              {Math.round(total)}kcal 중 {Math.round(day.burnKcal)}kcal 태우는
              중
            </Text>
            <Text style={s.small}>체중 {kg}kg 기준</Text>
          </View>
          <View
            style={[
              s.row,
              {
                backgroundColor: color.surface,
                borderColor: color.line,
                borderWidth: 1,
                borderRadius: size.radius,
                gap: 0,
                paddingVertical: space.xs,
              },
            ]}
          >
            {(["walk", "run", "stairs", "strength"] as const).map((t) => {
              const Icon = icons[t];
              return (
                <View
                  key={t}
                  style={{
                    width: "25%",
                    alignItems: "center",
                    gap: space.tiny,
                  }}
                >
                  <Icon size={19} color={color.accent} />
                  <Text style={s.small}>{labels[t]}</Text>
                  <Text style={s.tag}>{remainingMinutes(left, t, kg)}분</Text>
                </View>
              );
            })}
          </View>
        </View>
        {showResult && (
          <Text accessibilityLiveRegion="polite" style={s.head}>
            오늘 {todayCards.length}번째 소각 · 총{" "}
            {Math.round(
              todayCards.reduce((n, c) => n + c.kcal, 0),
            ).toLocaleString()}{" "}
            kcal
          </Text>
        )}
        {showResult && (
          <Button
            label="소각 영수증"
            onPress={() =>
              router.push(
                access.receipt || access.pro ? "/receipt" : "/paywall",
              )
            }
          />
        )}
        {limited && (
          <Text style={s.muted}>
            남은 걸음은 Pro에서 이어서 소각할 수 있어요.
          </Text>
        )}
        {limited && pending.length > 0 && (
          <Button
            label="오늘 무료 소각 완료 · Pro로 계속"
            onPress={() => router.push("/paywall")}
          />
        )}
        {dateNotice && <Text style={s.muted}>날 바뀌었다</Text>}
        {total > 0 && total <= 10 && (
          <Text style={s.muted}>이건 안 태워도 됨</Text>
        )}
        {total > 10 && day.burnKcal === 0 && (
          <Text style={s.muted}>오늘 아직 안 움직였네</Text>
        )}
        {current?.days ? (
          <Text style={s.muted}>
            {current.days >= 3
              ? "이제 그만 놓아주자"
              : current.days === 2
                ? "이틀째 남아 있음"
                : "밤새 조금 탔어"}
          </Text>
        ) : null}
        {day.percent === 100 && day.burnKcal > total && (
          <Text style={s.muted}>
            보너스 {remainingSteps(day.burnKcal - total, kg).toLocaleString()}보
          </Text>
        )}
      </ScrollView>
      <View style={[s.body, { paddingVertical: space.xs }]}>
        <View style={s.row}>
          {(["run", "strength", "stairs", "walk"] as const).map((t) => (
            <Button
              key={t}
              wide
              label={labels[t]}
              onPress={() => workout(t, book.lastMinutes[t])}
              onLongPress={() => select(t)}
            />
          ))}
        </View>
        <View style={s.row}>
          <Button
            wide
            primary={showResult}
            label={showResult ? "진열장에 넣기" : "소각 진열장"}
            onPress={() => router.push("/showcase")}
          />
          <Button
            wide
            primary={!showResult}
            label={showResult ? "하나 더" : "＋ 음식 담기"}
            onPress={() =>
              router.push(limited && showResult ? "/paywall" : "/add")
            }
          />
        </View>
      </View>
      <Sheet
        open={demoOpen}
        close={() => setDemoOpen(false)}
        title="오늘 누적 걸음"
      >
        <Text style={s.muted}>
          현재 {day.steps.toLocaleString()}보 · 산책 기준
        </Text>
        <Button
          label="5,000보 주입"
          primary
          onPress={() => {
            setDemoOpen(false);
            inject(5000, 100);
          }}
        />
        <Button
          label="1,000보 더 걷기"
          onPress={() => {
            setDemoOpen(false);
            inject(day.steps + 1000, 100);
          }}
        />
        <Button
          label="0보로 초기화"
          onPress={() => {
            setDemoOpen(false);
            inject(0, 100);
          }}
        />
      </Sheet>
      <Sheet open={list} title="접시 목록" close={() => open(false)}>
        {items.length === 0 && (
          <Text style={s.muted}>아직 담은 음식이 없어.</Text>
        )}
        {items.map((i) => (
          <View key={i.uid} style={s.block}>
            <View style={s.spread}>
              <Text style={s.buttonText}>
                {foodById(i.foodId).name} × {i.qty}
              </Text>
              <Text style={s.muted}>{Math.round(progress(i) * 100)}%</Text>
            </View>
            {i.burned < i.kcal && (
              <Button
                label="먼저 태우기"
                onPress={() => {
                  choose(i.uid);
                  open(false);
                }}
              />
            )}
            {i.days >= 3 && i.burned < i.kcal && (
              <Button label="버리기" onPress={() => discard(i.uid)} />
            )}
          </View>
        ))}
      </Sheet>
      <Sheet
        title={type ? labels[type] + " 시간" : ""}
        open={!!type}
        close={() => select(undefined)}
      >
        {type && (
          <>
            <View style={[s.row, { gap: space.sm }]}>
              <Mascot name="chicken" size={54} />
              <Text style={s.muted}>몇 분 할래?</Text>
            </View>
            {durations[type].map((min) => (
              <Button
                key={min}
                label={min + "분"}
                onPress={() => {
                  workout(type, min);
                  select(undefined);
                }}
              />
            ))}
          </>
        )}
      </Sheet>
    </Page>
  );
}

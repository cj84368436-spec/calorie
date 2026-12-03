// 오늘의 접시, 전체 소각 게이지와 운동 기록을 한 화면에서 조작한다.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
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
import { totalKcal, type DayLog } from "../../src/data/rollover";
import { completionStreak } from "../../src/data/completionStreak";
import { getHealthStatus, type HealthStatus } from "../../src/health";
import { healthConnection } from "../../src/health/connection";
import { flameState } from "../../src/health/cadence";
import {
  choose,
  discard,
  inject,
  setSettings,
  undoWorkout,
  workout,
} from "../../src/store/useDayLog";
import { usePlate, progress } from "../../src/store/usePlate";
import { Button, Page, Sheet } from "../../src/ui/Controls";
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
const widgetHelp = Platform.select({
  ios: {
    title: "잠금화면에 오늘 접시 띄우기",
    text: "잠금화면을 길게 눌러 ‘사용자화’를 탭해요. ‘잠금화면’에서 ‘위젯 추가’를 탭하고 ‘오늘의 접시’를 골라요.",
  },
  android: {
    title: "홈 화면에 오늘 접시 띄우기",
    text: "홈 화면의 빈 곳을 길게 눌러 ‘위젯’을 열어요. ‘오늘의 접시’를 찾아 홈 화면에 추가해요.",
  },
});

type UndoEntry = { id: string; label: string; expiresAt: number };

export default function Main() {
  const { book, day, items, pending, top } = usePlate();
  const { width, height } = useWindowDimensions(),
    { visible, quiet } = useStageVisible();
  const [healthStatus, setHealthStatus] = useState<HealthStatus>();
  useEffect(() => {
    if (!visible || !book.settings.healthEnabled || book.settings.demo) return;
    let current = true;
    void getHealthStatus().then((status) => {
      if (current) setHealthStatus(status);
    });
    return () => {
      current = false;
    };
  }, [visible, book.settings.healthEnabled, book.settings.demo]);
  const streak = useMemo(
    () => completionStreak(book.showcase, day.date),
    [book.showcase, day.date],
  );
  const [viewportHeight, setViewportHeight] = useState(0);
  const [summaryHeight, setSummaryHeight] = useState(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [undo, setUndo] = useState<UndoEntry>();
  const widgetOpened = useRef(false);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(
      () => setUndo(undefined),
      undo.expiresAt - Date.now(),
    );
    return () => clearTimeout(timer);
  }, [undo]);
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
  const stepsToday = Math.max(day.steps, day.manualSteps ?? 0);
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
    Math.max(now, last, day.changedAt, day.blueAt ?? 0),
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
  const todayCards = useMemo(
    () => book.showcase.filter((card) => card.date === day.date),
    [book.showcase, day.date],
  );
  const completedToday = todayCards.some((card) => card.at !== null);
  const widgetEligible =
    !!widgetHelp &&
    visible &&
    (!completion || showResult) &&
    completedToday &&
    book.settings.onboarded &&
    !book.settings.demo &&
    !book.settings.widgetPromptSeen &&
    !undo &&
    !type &&
    !list &&
    !demoOpen;
  useEffect(() => {
    if (!widgetEligible || widgetOpened.current) return;
    widgetOpened.current = true;
    setWidgetOpen(true);
    setSettings({ widgetPromptSeen: true });
  }, [widgetEligible]);
  const sound = useAudioPlayer(require("../../assets/sizzle.wav"));
  const lastFlame = useRef(state);
  useEffect(() => {
    if (!visible) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, [visible]);
  useEffect(() => {
    if (!visible || last + 1000 <= Date.now()) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      last + 1000 - Date.now(),
    );
    return () => clearTimeout(timer);
  }, [visible, last]);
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
  const unknownCalories = pending.some(
    (item) => foodById(item.foodId).kcal === null,
  );
  const remaining = unknownCalories
    ? "칼로리 확인 필요"
    : total === 0
      ? "빈 접시"
      : pct === 100
        ? "다 태웠어요"
        : `${steps.toLocaleString()}보 남음`;
  const needsHealth =
    !book.settings.demo &&
    !healthConnection(!!book.settings.healthEnabled, healthStatus, day)
      .connected;
  const hint = needsHealth
    ? "건강 앱을 연결하거나 걸음을 입력해 봐요"
    : dateNotice
      ? "새로운 날이 시작됐어요"
      : current?.days && pending.length
        ? current.days >= 3
          ? "오래 남은 음식은 접시 목록에서 비울 수 있어요"
          : "이전에 남은 음식부터 태워요"
        : total > 0 && pct < 100 && !unknownCalories
          ? `산책 약 ${walk}분 · 체중 ${kg}kg 기준`
          : undefined;
  const label = `${currentFood?.name ?? "접시"}, ${pct}퍼센트 태우기, ${remaining}`;
  return (
    <Page>
      <View style={s.bar}>
        <View style={s.row}>
          <FlameIcon size={22} color={color.accent} />
          <Text style={s.head}>칼로리</Text>
          <Text style={s.muted}>
            {Number(day.date.slice(5, 7))}월 {Number(day.date.slice(8))}일
          </Text>
          {!book.settings.demo && (
            <Text style={s.buttonText}>연속 {streak}일</Text>
          )}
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
      <View style={{ flex: 1 }}>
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
            <View style={[s.spread, { gap: space.xs }]}>
              <Text
                accessibilityRole="header"
                style={[s.primaryValue, { flex: 1 }]}
              >
                {remaining}
              </Text>
              <Tag text={pct + "%"} />
            </View>
            <Gauge percent={pct} duration={reduced || !visible ? 0 : 300} />
            <View style={[s.spread, { gap: space.xs, flexWrap: "wrap" }]}>
              <Text style={s.small}>
                {Math.round(Math.min(total, day.burnKcal)).toLocaleString()} /{" "}
                {Math.round(total).toLocaleString()} kcal 태웠어요
              </Text>
            </View>
            {hint &&
              (needsHealth ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityHint="설정 열기"
                  onPress={() => router.push("/settings")}
                  style={{ minHeight: size.tap, justifyContent: "center" }}
                >
                  <Text style={[s.muted, { textDecorationLine: "underline" }]}>
                    {hint}
                  </Text>
                </Pressable>
              ) : (
                <Text style={s.muted}>{hint}</Text>
              ))}
          </View>
          {showResult && (
            <>
              <Text accessibilityLiveRegion="polite" style={s.head}>
                오늘 {todayCards.length}번째 태우기 · 총{" "}
                {Math.round(
                  todayCards.reduce((sum, card) => sum + card.kcal, 0),
                ).toLocaleString()}{" "}
                kcal
              </Text>
              <Button
                label="태우기 영수증"
                onPress={() => router.push("/receipt")}
              />
            </>
          )}
        </ScrollView>
        {undo && visible && (
          <View
            style={[
              s.spread,
              {
                position: "absolute",
                bottom: space.xs,
                left: space.md,
                right: space.md,
                zIndex: 1,
                backgroundColor: color.ink,
                borderRadius: size.radius,
                paddingHorizontal: space.sm,
                gap: space.xs,
              },
            ]}
          >
            <Text accessibilityLiveRegion="polite" style={[s.text, s.white]}>
              {undo.label} 기록했어요
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (Date.now() < undo.expiresAt) undoWorkout(undo.id);
                setUndo(undefined);
              }}
              style={{
                minHeight: size.tap,
                justifyContent: "center",
                paddingHorizontal: space.sm,
              }}
            >
              <Text style={[s.buttonText, s.white]}>되돌리기</Text>
            </Pressable>
          </View>
        )}
      </View>
      <View style={[s.body, { paddingVertical: space.xs }]}>
        <View style={s.row}>
          {(["walk", "run", "stairs", "strength"] as const).map((t) => {
            const Icon = icons[t];
            const minutes = book.lastMinutes[t];
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityLabel={`${labels[t]} · ${minutes}분`}
                onPress={() => select(t)}
                style={({ pressed }) => [
                  s.button,
                  {
                    flex: 1,
                    paddingHorizontal: space.tiny,
                    paddingVertical: space.tiny,
                  },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Icon size={18} color={color.accent} />
                <Text
                  style={[s.buttonText, { fontSize: 13, textAlign: "center" }]}
                >
                  {labels[t]} · {minutes}분
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={s.row}>
          <Button
            wide
            primary={showResult}
            label="진열장 보기"
            onPress={() => router.push("/showcase")}
          />
          <Button
            wide
            primary={!showResult}
            label={showResult ? "하나 더" : "＋ 음식 담기"}
            onPress={() => router.push("/add")}
          />
        </View>
      </View>
      <Sheet
        reducedMotion={reduced}
        open={demoOpen}
        close={() => setDemoOpen(false)}
        title="오늘 누적 걸음"
      >
        <Text style={s.muted}>
          현재 {stepsToday.toLocaleString()}보 · 산책 기준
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
            inject(stepsToday + 1000, 100);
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
      <Sheet
        reducedMotion={reduced}
        open={list}
        title="접시 목록"
        close={() => open(false)}
      >
        {items.length === 0 && (
          <Text style={s.muted}>아직 담은 음식이 없어요.</Text>
        )}
        {items.map((i) => (
          <View key={i.uid} style={s.block}>
            <View style={s.spread}>
              <Text style={s.buttonText}>
                {foodById(i.foodId).name} × {i.qty}
              </Text>
              <Text style={s.muted}>
                {foodById(i.foodId).kcal === null
                  ? "칼로리 확인 필요"
                  : Math.round(progress(i) * 100) + "%"}
              </Text>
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
              <Button label="접시에서 빼기" onPress={() => discard(i.uid)} />
            )}
          </View>
        ))}
      </Sheet>
      <Sheet
        reducedMotion={reduced}
        title={type ? labels[type] + " 시간" : ""}
        open={!!type}
        close={() => select(undefined)}
      >
        {type && (
          <>
            <Text style={s.muted}>운동한 시간을 골라요</Text>
            {durations[type].map((min) => (
              <Button
                key={min}
                label={min + "분"}
                primary={book.lastMinutes[type] === min}
                onPress={() => {
                  const id = workout(type, min);
                  select(undefined);
                  if (id) {
                    setUndo({
                      id,
                      label: `${labels[type]} ${min}분`,
                      expiresAt: Date.now() + 3000,
                    });
                  }
                }}
              />
            ))}
          </>
        )}
      </Sheet>
      {widgetHelp && (
        <Sheet
          reducedMotion={reduced}
          title={widgetHelp.title}
          open={widgetOpen && visible}
          close={() => setWidgetOpen(false)}
        >
          <Text style={s.text}>{widgetHelp.text}</Text>
          <Button label="확인" primary onPress={() => setWidgetOpen(false)} />
        </Sheet>
      )}
    </Page>
  );
}

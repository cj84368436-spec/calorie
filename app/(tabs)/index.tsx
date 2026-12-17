// 오늘의 접시, 전체 소각 게이지와 운동 기록을 한 화면에서 조작한다.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Redirect, router } from "expo-router";
import { Flame as FlameIcon, Layers, Settings2 } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useAudioPlayer } from "expo-audio";
import { portion } from "../../src/burn/portion";
import { BurnStage } from "../../src/burn/BurnStage";
import {
  nextWalk,
  remainingMinutes,
  remainingSteps,
} from "../../src/data/calc";
import { burnDisplay } from "../../src/data/burnDisplay";
import { foodById } from "../../src/data/foods";
import { previousPlate } from "../../src/data/rollover";
import { plateHeadline, plateState } from "../../src/data/plateState";
import { durations, labels, type Workout } from "../../src/data/met";
import { totalKcal, type DayLog } from "../../src/data/rollover";
import { completionStreak } from "../../src/data/completionStreak";
import { getHealthStatus, type HealthStatus } from "../../src/health";
import { healthConnection } from "../../src/health/connection";
import { flameState } from "../../src/health/cadence";
import {
  inject,
  setSettings,
  repeatPreviousPlate,
  setManualSteps,
  undoEntry,
  useUndo,
  workout,
} from "../../src/store/useDayLog";
import { usePlate, progress } from "../../src/store/usePlate";
import { Button, Page, Sheet } from "../../src/ui/Controls";
import { TodayPlateSheet } from "../../src/ui/TodayPlateSheet";
import { widgetHelp, WidgetGuide } from "../../src/ui/WidgetGuide";
import { ManualSteps } from "../../src/ui/ManualSteps";
import { UndoBar } from "../../src/ui/UndoBar";
import { Gauge } from "../../src/ui/Gauge";
import { ActivityStory } from "../../src/ui/ActivityStory";
import { Tag } from "../../src/ui/Tag";
import { useStageVisible } from "../../src/ui/useStageVisible";
import { color, size, space, styles as s } from "../../src/ui/theme";
import { demoBadge } from "../../src/legal/notices";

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
  const recent = useMemo(
    () => previousPlate(book.days, day.date),
    [book.days, day.date],
  );
  const [story, setStory] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const undo = useUndo();
  const widgetOpened = useRef(false);
  const [list, open] = useState(false),
    [type, select] = useState<Workout>(),
    [now, setNow] = useState(Date.now);
  const [shown, show] = useState(top?.uid),
    [entering, enter] = useState<"drop" | "rise">();
  // 도장이 찍히는 3초 동안만 방금 태운 음식을 붙잡아 두고, 그 뒤에는 다음 접시로 넘긴다.
  const [resultSettled, settle] = useState(false);
  useEffect(() => {
    settle(false);
    if (!day.completionUid) return;
    const timer = setTimeout(
      () => settle(true),
      quiet || book.settings.reduceMotion ? 1600 : 3600,
    );
    return () => clearTimeout(timer);
  }, [day.completionUid, quiet, book.settings.reduceMotion]);
  const pinned = resultSettled ? undefined : day.completionUid;
  const current = items.find((i) => i.uid === (pinned ?? shown)) ?? top;
  const total = totalKcal(day),
    burnedKcal = Math.min(total, day.burnKcal),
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
  // 본문과 진열장이 같은 계산을 쓰도록 오늘 접시 상태를 한 번만 구한다.
  const plate = plateState(day, book.showcase);
  const completedToday = plate.cards > 0 &&
    book.showcase.some((card) => card.date === day.date && card.at !== null);
  const widgetEligible =
    !!widgetHelp &&
    visible &&
    (!completion || showResult) &&
    completedToday &&
    book.settings.onboarded &&
    !book.settings.demo &&
    !book.settings.widgetPromptSeen &&
    !undo &&
    !activityOpen &&
    !story && !stepsOpen &&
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
      if (!reduced) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(()=>undefined);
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
  const lastPercent = useRef(pct);
  useEffect(() => {
    if (visible && !reduced && pct > lastPercent.current && pct < 100 && state !== "blue") {
      void Haptics.selectionAsync?.().catch(() => undefined);
    }
    lastPercent.current = pct;
  }, [visible, reduced, pct, state]);
  if (!book.settings.onboarded) return <Redirect href="/onboarding" />;
  const stageW = Math.min(width, 600) - 2 * space.md,
    targetHeight = height * (items.length > 1 ? 0.36 : 0.43);
  // 무대는 남은 높이에 맞추되, 너무 납작해지지 않게 최소 높이를 둔다.
  const stageH =
    viewportHeight && summaryHeight
      ? Math.min(
          targetHeight,
          Math.max(200, viewportHeight - summaryHeight - space.sm),
        )
      : targetHeight;
  const currentFood = current ? foodById(current.foodId) : undefined;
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
  const burned = burnDisplay(burnedKcal);
  const completedBurn = burnDisplay(plate.cardKcal);
  const needsHealth =
    !book.settings.demo &&
    !book.settings.hasEnteredSteps &&
    !healthConnection(!!book.settings.healthEnabled, healthStatus, day)
      .connected;
  const goal = nextWalk(total, burnedKcal, kg);
  const hint = needsHealth
    ? "오늘 걸음을 직접 입력하거나 설정에서 건강 앱을 연결해요"
    : dateNotice
      ? "새로운 날이 시작됐어요"
      : current?.days && pending.length
        ? current.days === 1
          ? "밤새 조금 탔어요"
          : current.days === 2
            ? "이틀째 접시를 지키고 있어요"
            : "오래 남은 음식은 접시 목록에서 비울 수 있어요"
        : total > 0 && total <= 10 && !unknownCalories
          ? "이건 안 태워도 돼요"
          : total > 0 && pct < 100 && !unknownCalories
            ? goal && goal.percent > pct
              ? `약 ${goal.steps}보 더 걸으면 ${goal.percent}% · ${kg}kg 기준`
              : `산책 약 ${walk}분 · 체중 ${kg}kg 기준`
            : undefined;
  const serving = current ? portion(current) : undefined;
  const label = currentFood && serving
    ? `${currentFood.name} ${serving.percent}퍼센트 소각, 오늘 접시 전체 ${pct}퍼센트, ${remaining}`
    : remaining;
  return (
    <Page>
      <View style={{flex:1,width:"100%",maxWidth:600,alignSelf:"center"}}>
      <View style={s.bar}>
        <View style={s.row}>
          <FlameIcon size={22} color={color.accent} />
          <Text style={s.head}>칼로리</Text>
          <Text style={s.muted}>
            {Number(day.date.slice(5, 7))}월 {Number(day.date.slice(8))}일
          </Text>
          {!book.settings.demo && streak >= 1 && (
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
                duration={reduced ? 0 : 780}
                progress={current ? progress(current) : 0}
                state={current && progress(current) >= 1 ? "done" : state}
                width={stageW}
                height={stageH}
                reduced={reduced}
                initialProgress={startProgress}
                serving={serving}
                entry={
                  entering ??
                  (current && Date.now() - current.addedAt < 1200
                    ? "drop"
                    : undefined)
                }
                ignite={!!current && Date.now() - current.addedAt < 2500}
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
                  : "접시 " + items.length}
              </Text>
            </Pressable>
          </View>
          <View
            onLayout={({ nativeEvent }) =>
              setSummaryHeight(nativeEvent.layout.height)
            }
            style={{ gap: space.xs, padding: 16, backgroundColor: color.surface, borderRadius: 24 }}
          >
            <View style={[s.spread, { gap: space.xs }]}>
              <Text
                accessibilityRole="header"
                style={[s.primaryValue, { flex: 1 }]}
              >
                {remaining}
              </Text>
              <Tag complete={pct === 100} text={(items.length > 1 ? "전체 " : "") + pct + "%"} />
            </View>
            <Gauge percent={pct} duration={reduced || !visible ? 0 : 560} />
            <View style={s.spread}>
              <Text style={[s.buttonText,{color:color.accent}]}>
                {burned.kcalLabel} / {Math.round(total).toLocaleString("ko-KR")} kcal
              </Text>
              <Text style={s.muted}>{stepsToday.toLocaleString("ko-KR")}보</Text>
            </View>
            {items.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={{gap:8}}>
              {items.map(item => {
                const done = item.burned >= item.kcal;
                const percent = done ? 100 : portion(item).percent;
                return <Pressable key={item.uid} accessibilityRole="button" onPress={()=>open(true)}
                  style={[s.row,{padding:8,minHeight:48,borderRadius:12,backgroundColor:done?"#ECF7ED":color.paper}]}>
                  <Image accessible={false} source={foodById(item.foodId).icon} resizeMode="contain" style={{width:38,height:38}} />
                  <View>
                  <Text style={s.buttonText}>{foodById(item.foodId).name}</Text>
                  <Text style={[s.small,{color:done ? color.success : color.accent}]}>
                    {done ? "완료" : percent ? percent+"% 소각" : top?.uid===item.uid ? "소각 중" : "대기"}
                  </Text>
                  </View>
                </Pressable>;
              })}
            </ScrollView>}
            {burned.hasBurn && <Text accessibilityLiveRegion="polite" style={s.small}>
              {plateHeadline(plate)} · 활동량 기준 추정
            </Text>}
            <Pressable accessibilityRole="button" onPress={()=>setStory(true)}
              style={[s.spread,{minHeight:44, borderTopWidth:1,borderColor:color.line}]}>
              <Text style={s.buttonText}>내가 움직인 만큼</Text>
              <Text style={[s.buttonText,{color:color.accent}]}>7일 · 30일 보기 ›</Text>
            </Pressable>
            {hint && <Text style={s.muted}>{hint}</Text>}
          </View>
        </ScrollView>
        {visible && <UndoBar floating />}
      </View>
      <View style={[s.body, { paddingVertical: space.xs }]}>
        {showResult && (
          <View style={[s.row, { gap: space.xs }]}>
            <Text
              accessibilityLiveRegion="polite"
              style={[
                s.head,
                {
                  flex: 1,
                  minWidth: 0,
                  flexShrink: 1,
                  fontSize: 16,
                  lineHeight: 21,
                },
              ]}
            >
              오늘 {plate.cards}개 완료
              {completedBurn.hasBurn ? ` · 총 ${completedBurn.kcalLabel}` : ""}
            </Text>
            <View style={{ flexShrink: 0 }}>
              <Button primary label="영수증" onPress={() => router.push("/receipt")} />
            </View>
          </View>
        )}
        <View style={s.row}>
          <Button
            wide
            primary={!showResult}
            label={total > 0 && !showResult ? "걸음 입력" : "＋ 음식 담기"}
            onPress={() => total > 0 && !showResult ? setStepsOpen(true) : router.push("/add")}
          />
          {recent.length > 0 && (
            <Button
              wide
              label="지난번과 같게 담기"
              onPress={() => repeatPreviousPlate()}
            />
          )}
        </View>
        <View style={s.row}>
          <Button
            wide
            label={total > 0 && !showResult ? "＋ 음식 담기" : "걸음 입력"}
            onPress={() => total > 0 && !showResult ? router.push("/add") : setStepsOpen(true)}
          />
          <Button
            wide
            label="활동 추가"
            onPress={() => setActivityOpen(true)}
          />
          <Button
            wide
            label="진열장"
            onPress={() => router.push("/showcase")}
          />
        </View>
      </View>
      </View>
      <Sheet open={story} close={()=>setStory(false)} title="내가 움직인 만큼" reducedMotion={reduced}>
        {story && <ActivityStory book={book} onPro={()=>{setStory(false);router.push("/paywall");}}/>}
      </Sheet>
      <Sheet
        reducedMotion={reduced}
        avoidKeyboard
        open={stepsOpen}
        title="오늘의 걸음"
        close={() => setStepsOpen(false)}
      >
        {stepsOpen && (
          <ManualSteps
            key={day.date}
            saved={day.manualSteps}
            onSubmit={(steps) => {
              setManualSteps(steps);
              setStepsOpen(false);
            }}
          />
        )}
      </Sheet>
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
      {list && (
        <TodayPlateSheet reducedMotion={reduced} close={() => open(false)} />
      )}
      <Sheet
        reducedMotion={reduced}
        title={type ? labels[type] + " 시간" : "활동 추가"}
        open={activityOpen}
        close={() => {
          setActivityOpen(false);
          select(undefined);
        }}
      >
        {!type ? (
          (["walk", "run", "stairs", "strength"] as const).map((activity) => (
            <Button
              key={activity}
              label={`${labels[activity]} · ${book.lastMinutes[activity]}분`}
              onPress={() => select(activity)}
            />
          ))
        ) : (
          <>
            <Text style={s.muted}>운동한 시간을 골라요</Text>
            {durations[type].map((min) => (
              <Button
                key={min}
                label={min + "분"}
                primary={book.lastMinutes[type] === min}
                onPress={() => {
                  workout(type, min);
                  setActivityOpen(false);
                  select(undefined);
                }}
              />
            ))}
          </>
        )}
      </Sheet>
      <WidgetGuide
        reducedMotion={reduced}
        open={widgetOpen && visible}
        close={() => setWidgetOpen(false)}
      />
    </Page>
  );
}

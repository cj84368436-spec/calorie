// 간식을 접시에 올려 미리 본 뒤 사용자가 고른 활동 기록으로 첫 접시를 시작한다.
import { useRef, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { starterFoods, type Food } from "../src/data/foods";
import { addFood, setSettings, useDayLog } from "../src/store/useDayLog";
import { BurnStage } from "../src/burn/BurnStage";
import { FoodGrid } from "../src/ui/FoodGrid";
import { Button, Page } from "../src/ui/Controls";
import { Mascot } from "../src/ui/Mascot";
import { Gauge } from "../src/ui/Gauge";
import { ManualSteps } from "../src/ui/ManualSteps";
import { connectHealth, healthConnection } from "../src/ui/healthConnection";
import { activityKcal } from "../src/health/activity";
import type { HealthStatus } from "../src/health";
import { safetyNotice } from "../src/legal/notices";
import { useStageVisible } from "../src/ui/useStageVisible";
import { space, styles as s } from "../src/ui/theme";

export default function Onboarding() {
  const [food, setFood] = useState<Food>();
  const [phase, setPhase] = useState<"example" | "requesting" | "activity">(
    "example",
  );
  const [status, setStatus] = useState<HealthStatus>();
  const requesting = useRef(false);
  const book = useDayLog();
  const day = book.days[book.date];
  const { width, height } = useWindowDimensions();
  const { visible, quiet } = useStageVisible();
  const reduced = quiet || book.settings.reduceMotion;
  const steps = Math.max(day.steps, day.manualSteps ?? 0);
  const example = phase !== "activity";
  const progress = example
    ? 0.4
    : food
      ? Math.min(1, activityKcal(day, book.settings.weight) / food.kcal)
      : 0;
  const connection = healthConnection(
    !!book.settings.healthEnabled,
    status,
    day,
  );

  const offerManualSteps = !status || !connection.connected || steps === 0;

  async function requestConnection() {
    if (requesting.current) return;
    requesting.current = true;
    setPhase("requesting");
    try {
      setStatus(await connectHealth());
    } catch {
      setStatus("unavailable");
    } finally {
      requesting.current = false;
      setPhase("activity");
    }
  }

  function finish(manualSteps?: number) {
    if (food) addFood(food, 1, { manualSteps });
    else setSettings({ onboarded: true });
    router.replace("/");
  }

  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.head}>칼로리</Text>
        {!food ? (
          <Button label="나중에 하기" onPress={() => finish()} />
        ) : (
          phase !== "requesting" && (
            <Button
              label="음식 다시 고르기"
              onPress={() => {
                setFood(undefined);
                setPhase("example");
                setStatus(undefined);
              }}
            />
          )
        )}
      </View>
      {!food ? (
        <>
          <View style={[s.body, s.row, { paddingVertical: space.lg }]}>
            <View style={{ flex: 1, gap: space.tiny }}>
              <Text style={s.title}>첫 접시에 뭘 담을까요?</Text>
              <Text style={s.muted}>
                첫 도장에 도전해 볼까요? 간식을 골라 접시에 올려 봐요.
              </Text>
            </View>
            <Mascot name="burger" size={84} />
          </View>
          <FoodGrid data={starterFoods} pick={setFood} />
          <View style={[s.body, { paddingBottom: space.lg }]}>
            <Text style={s.small}>{safetyNotice}</Text>
          </View>
        </>
      ) : (
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.body, { paddingVertical: space.lg }]}
        >
          <Text style={s.title}>
            {example ? "첫 접시 미리보기" : "오늘의 첫 접시"}
          </Text>
          {visible && (
            <BurnStage
              key={example ? "example" : "today"}
              food={food}
              progress={progress}
              initialProgress={0}
              entry={example ? "drop" : undefined}
              finale={false}
              state={progress >= 1 ? "done" : progress > 0 ? "slow" : "idle"}
              reduced={reduced}
              width={width - 2 * space.md}
              height={Math.min(height * 0.34, 260)}
              label={food.name + (example ? " 예시 접시" : " 오늘의 접시")}
            />
          )}
          <Gauge
            key={example ? "example-gauge" : "today-gauge"}
            percent={progress * 100}
            duration={visible && !reduced ? 300 : 0}
          />
          {example ? (
            <>
              <Text style={s.tag}>{food.name} · 예시 진행률 40%</Text>
              <Text style={s.muted}>
                활동량에 따라 접시가 이렇게 변해요. 이 예시는 기록에 저장되지
                않아요.
              </Text>
              {phase === "requesting" ? (
                <Text accessibilityLiveRegion="polite" style={s.text}>
                  건강 기록을 확인하고 있어요.
                </Text>
              ) : (
                <>
                  <Button
                    primary
                    label="건강 앱 연결"
                    onPress={() => void requestConnection()}
                  />
                  <Button
                    label="걸음 직접 입력"
                    onPress={() => setPhase("activity")}
                  />
                </>
              )}
            </>
          ) : (
            <>
              <Text style={s.tag}>
                {food.name} · 활동량 기준 추정 {Math.floor(progress * 100)}%
              </Text>
              {status && <Text style={s.muted}>{connection.message}</Text>}
              {offerManualSteps && (
                <ManualSteps
                  key={day.date}
                  saved={day.manualSteps}
                  onSubmit={finish}
                  submitLabel="입력한 걸음으로 첫 접시 시작하기"
                />
              )}
              <Button
                primary={!offerManualSteps}
                label={`현재 ${steps.toLocaleString("ko-KR")}보로 첫 접시 시작하기`}
                onPress={() => finish()}
              />
              {steps === 0 && (
                <Text style={s.small}>
                  걸음은 나중에 홈에서도 입력할 수 있어요.
                </Text>
              )}
            </>
          )}
          <Text style={s.small}>{safetyNotice}</Text>
        </ScrollView>
      )}
    </Page>
  );
}

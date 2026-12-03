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
  const [status, setStatus] = useState<HealthStatus>();
  const [requestError, setRequestError] = useState(false);
  const requesting = useRef(false);
  const book = useDayLog();
  const day = book.days[book.date];
  const { width, height } = useWindowDimensions();
  const { visible, quiet } = useStageVisible();
  const steps = Math.max(day.steps, day.manualSteps ?? 0);
  const burned = food
    ? Math.min(food.kcal, activityKcal(day, book.settings.weight))
    : 0;
  const progress = food && food.kcal > 0 ? burned / food.kcal : 0;
  const connection = healthConnection(!!book.settings.healthEnabled, status, day);
  const reduced = quiet || book.settings.reduceMotion;
  const pending = !!food && !status && !requestError;
  const canEnterSteps =
    requestError || !connection.connected || (status === "unknown" && !day.steps);

  async function pick(choice: Food) {
    setFood(choice);
    if (requesting.current || status || requestError) return;
    requesting.current = true;
    try {
      setStatus(await connectHealth());
    } catch {
      setRequestError(true);
    } finally {
      requesting.current = false;
    }
  }

  function finish() {
    if (food) addFood(food, 1, true);
    else setSettings({ onboarded: true });
    router.replace("/");
  }

  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.head}>칼로리</Text>
        {food ? (
          <Button label="음식 다시 고르기" onPress={() => setFood(undefined)} />
        ) : (
          <Button label="나중에 하기" onPress={finish} />
        )}
      </View>
      {!food ? (
        <>
          <View style={[s.body, s.row, { paddingVertical: space.lg }]}>
            <View style={{ flex: 1, gap: space.tiny }}>
              <Text style={s.title}>오늘 뭐 먹었어요?</Text>
              <Text style={s.muted}>
                오늘 먹은 음식 하나를 골라 주세요. 오늘 활동을 가져오기 위해 건강
                기록 권한을 요청해요.
              </Text>
            </View>
            <Mascot name="burger" size={84} />
          </View>
          <FoodGrid data={starterFoods} pick={(choice) => void pick(choice)} />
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
            {pending ? "건강 기록 연결" : "오늘의 첫 태우기"}
          </Text>
          {pending ? (
            <Text accessibilityLiveRegion="polite" style={s.muted}>
              건강 기록을 확인하고 있어요.
            </Text>
          ) : (
            <>
              <Text style={s.muted}>
                {requestError
                  ? "건강 기록에 연결하지 못했어요."
                  : connection.message}
              </Text>
              {visible && (
                <BurnStage
                  food={food}
                  progress={progress}
                  initialProgress={0}
                  state={progress === 1 ? "done" : progress > 0 ? "slow" : "idle"}
                  reduced={reduced}
                  width={width - 2 * space.md}
                  height={Math.min(height * 0.34, 260)}
                  label={`${food.name} 태우기 진행률`}
                />
              )}
              <Gauge
                percent={progress * 100}
                duration={visible && !reduced ? 300 : 0}
              />
              <Text style={s.tag}>
                {food.name} · {Math.floor(progress * 100)}% 태웠어요
              </Text>
              <Text accessibilityLiveRegion="polite" style={s.text}>
                오늘 {steps.toLocaleString("ko-KR")}보 · {Math.round(burned).toLocaleString("ko-KR")} kcal
              </Text>
              {canEnterSteps && (
                <ManualSteps key={day.date} saved={day.manualSteps} />
              )}
              <Button primary label="오늘의 접시 시작하기" onPress={finish} />
              <Text style={s.small}>{safetyNotice}</Text>
            </>
          )}
        </ScrollView>
      )}
    </Page>
  );
}

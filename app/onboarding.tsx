// 배달 메뉴를 접시에 올려 미리 본 뒤 사용자가 고른 활동 기록으로 첫 접시를 시작한다.
import { Flame } from "lucide-react-native";
import { useRef, useState } from "react";
import { ScrollView, Text, TextInput, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { starterFoods, type Food } from "../src/data/foods";
import { addFood, setSettings, useDayLog } from "../src/store/useDayLog";import { BurnStage } from "../src/burn/BurnStage";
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
import { color, space, styles as s } from "../src/ui/theme";

export default function Onboarding() {
  const [food, setFood] = useState<Food>();
  const [weightDraft, setWeightDraft] = useState("");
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
  // 체중은 소각 칼로리 환산 기준이라 직접 입력하게 두고, 비우면 지금 값(기본 65kg)을 쓴다.
  const weightText = weightDraft.trim();
  const weight = weightText === "" ? book.settings.weight : Number(weightText);
  const weightValid =
    Number.isFinite(weight) && weight >= 30 && weight <= 200;
  function saveWeight() {
    if (!weightValid || weight === book.settings.weight) return;
    setSettings({ weight });
  }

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
    saveWeight();
    if (food) addFood(food, 1, { manualSteps });
    else setSettings({ onboarded: true });
    router.replace("/");
  }

  return (
    <Page>
      <View style={s.bar}>
        <View style={s.row}><Flame color={color.accent} size={24} /><Text style={s.head}>칼로리</Text></View>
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
          <View style={[s.body, s.row, { marginHorizontal: 16, paddingVertical: 16, marginBottom: 8, backgroundColor: "#FFE4AC", borderRadius: 24 }]}>
            <View style={{ flex: 1, gap: space.tiny }}>
              <Text style={s.title}>한 걸음씩,{"\n"}접시를 비워요</Text>
              <Text style={s.muted}>
                걸어서 태울 음식을 골라요.
              </Text>
            </View>
            <Mascot name="pizza" size={104} />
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
          contentContainerStyle={[s.body, { paddingVertical: space.sm }]}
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
              height={Math.min(height * 0.22, 176)}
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
                걸을수록 음식이 줄어요. 예시는 저장되지 않아요.
              </Text>
            </>
          ) : (
            <>
              <Text style={s.tag}>
                {food.name} · 활동량 기준 추정 {Math.floor(progress * 100)}%
              </Text>
              {status && <Text style={s.muted}>{connection.message}</Text>}
            </>
          )}
          {phase === "requesting" && (
            <Text accessibilityLiveRegion="polite" style={s.text}>
              건강 기록을 확인하고 있어요.
            </Text>
          )}
          {phase !== "requesting" && (
            <View style={s.block}>
              <Text style={s.buttonText}>내 체중 (kg)</Text>
              <View style={s.row}>
                <Button
                  label="체중 −1"
                  onPress={() =>
                    setWeightDraft(String(Math.max(30, Math.round(weight) - 1)))
                  }
                />
                <TextInput
                  accessibilityLabel="체중 kg"
                  keyboardType="decimal-pad"
                  value={weightDraft}
                  placeholder={String(book.settings.weight)}
                  onChangeText={setWeightDraft}
                  style={[s.input, { flex: 1, minWidth: 0, textAlign: "center" }]}
                />
                <Button
                  label="체중 +1"
                  onPress={() =>
                    setWeightDraft(String(Math.min(200, Math.round(weight) + 1)))
                  }
                />
              </View>
              <Text style={weightValid ? s.small : [s.small, { color: color.accent }]}>
                {weightValid
                  ? `${weight}kg 기준으로 계산해요. 설정에서 바꿀 수 있어요.`
                  : "30~200kg 사이로 입력해 주세요."}
              </Text>
            </View>
          )}
          {offerManualSteps && (
            <ManualSteps
              key={day.date}
              saved={day.manualSteps}
              onConnect={phase === "example" ? requestConnection : undefined}
              onSubmit={finish}
              submitLabel="입력한 걸음으로 첫 접시 시작하기"
            />
          )}
          {phase !== "requesting" && (
            <Button
              primary={!offerManualSteps}
              label={`현재 ${steps.toLocaleString("ko-KR")}보로 첫 접시 시작하기`}
              onPress={() => finish()}
            />
          )}
          {steps === 0 && (
            <Text style={s.small}>
              걸음은 나중에 홈에서도 입력할 수 있어요.
            </Text>
          )}
          <Text style={s.small}>{safetyNotice}</Text>
        </ScrollView>
      )}
    </Page>
  );
}

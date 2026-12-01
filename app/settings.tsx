// 로컬 체중과 연출 설정, 목업의 누적 걸음 주입을 제공한다.
import { useState } from "react";
import { Alert, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import {
  useDayLog,
  inject,
  setSettings,
  setDemo,
  pollSteps,
  eraseRecords,
} from "../src/store/useDayLog";
import { setBillingMock, openBillingLegalLink } from "../src/billing";
import { demoSteps } from "../src/store/demo";
import { demoBadge, demoDetail, safetyNotice } from "../src/legal/notices";
import { usePro } from "../src/store/usePro";
import { requestHealthPermission } from "../src/health";
import { NotificationSettings } from "../src/ui/NotificationSettings";
import { Button, Page } from "../src/ui/Controls";
import { color, space, styles as s } from "../src/ui/theme";
function Toggle({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <View style={s.spread}>
      <Text style={s.text}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={set}
        trackColor={{ true: color.accent }}
      />
    </View>
  );
}
export default function Settings() {
  const billing = usePro();
  const [healthMessage, setHealthMessage] = useState("");
  const [requesting, setRequesting] = useState(false);
  async function connectHealth() {
    if (requesting) return;
    setRequesting(true);
    try {
      const status = await requestHealthPermission();
      const enabled = status === "ready" || status === "unknown";
      setSettings({ healthEnabled: enabled });
      setHealthMessage(
        enabled ? "" : "건강 기록을 읽을 수 없어. 수동 입력을 사용할 수 있어.",
      );
      if (enabled) await pollSteps();
    } catch {
      setHealthMessage("건강 기록에 연결하지 못했어. 잠시 후 다시 시도해 줘.");
    } finally {
      setRequesting(false);
    }
  }
  const book = useDayLog(),
    prefs = book.settings,
    day = book.days[book.date];
  const [kg, weight] = useState(String(prefs.weight)),
    [steps, count] = useState(String(day.steps)),
    [cadence, pace] = useState(String(day.cadence || 100));
  function apply(n: number) {
    const c = Number(cadence);
    if (!Number.isSafeInteger(n) || n < 0 || !Number.isFinite(c) || c < 0) {
      Alert.alert("0 이상의 숫자를 입력해 줘");
      return;
    }
    count(String(n));
    inject(n, c);
  }
  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>설정</Text>
        <Button label="완료" onPress={() => router.back()} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.body, { paddingVertical: space.md }]}
      >
        {!prefs.demo && (
          <>
            <View style={s.block}>
              <Text style={s.head}>건강 데이터</Text>
              <Text style={s.muted}>
                {healthMessage ||
                  (prefs.healthEnabled
                    ? day.healthMinutes?.length || day.healthWorkouts?.length
                      ? "걸음·오른 층수·운동 기록 연동 중"
                      : "읽을 수 있는 건강 기록이 아직 없어."
                    : "수동 입력 중")}
              </Text>
              <Button
                label={
                  requesting
                    ? "확인 중"
                    : prefs.healthEnabled
                      ? "권한 다시 확인"
                      : "건강 기록 연결"
                }
                onPress={() => void connectHealth()}
              />
              {prefs.healthEnabled && (
                <Button
                  label="연동 끄기"
                  onPress={() => {
                    setSettings({ healthEnabled: false });
                    setHealthMessage("");
                  }}
                />
              )}
              <Button
                label="건강 데이터 개인정보 안내"
                onPress={() => {
                  void openBillingLegalLink("privacy").then((ok) => {
                    if (!ok) Alert.alert("개인정보 처리방침 링크를 열지 못했어");
                  });
                }}
              />
            </View>
            <NotificationSettings />
            <View style={s.block}>
              <Button
                label={
                  billing.pro
                    ? "Pro 구독 및 구매 관리"
                    : "Pro 혜택 및 구매 복원"
                }
                onPress={() => router.push("/paywall")}
              />
              {__DEV__ && (
                <Toggle
                  label="결제 목업"
                  value={billing.mode === "mock"}
                  set={(enabled) => {
                    void setBillingMock(enabled).catch(() =>
                      Alert.alert("결제 모드를 전환하지 못했어"),
                    );
                  }}
                />
              )}
            </View>
          </>
        )}
        <View style={s.block}>
          <Text style={s.head}>체중</Text>
          <Text style={s.muted}>운동 환산 기준 · 현재 {prefs.weight} kg</Text>
          <TextInput
            accessibilityLabel="체중 kg"
            keyboardType="decimal-pad"
            value={kg}
            onChangeText={weight}
            style={s.input}
          />
          <Button
            label="체중 적용"
            onPress={() => {
              const v = Number(kg);
              if (v > 0 && Number.isFinite(v)) setSettings({ weight: v });
              else Alert.alert("체중을 확인해 줘");
            }}
          />
        </View>
        <View style={s.block}>
          <Toggle
            label="애니메이션 줄이기"
            value={prefs.reduceMotion}
            set={(v) => setSettings({ reduceMotion: v })}
          />
          <Toggle
            label="강불 효과음"
            value={prefs.sound}
            set={(v) => setSettings({ sound: v })}
          />
        </View>
        <View style={s.block}>
          <Toggle
            label="데모 모드"
            value={prefs.demo}
            set={(v) => {
              setDemo(v);
              count(String(v ? demoSteps : day.steps));
            }}
          />
          {prefs.demo && (
            <>
              <Text style={s.tag}>{demoBadge}</Text>
              <Text style={s.muted}>{demoDetail}</Text>
              <Text style={s.muted}>
                오늘 누적 걸음 · 현재 {day.steps.toLocaleString()}보
              </Text>
              <TextInput
                accessibilityLabel="오늘 누적 걸음"
                style={s.input}
                keyboardType="number-pad"
                value={steps}
                onChangeText={count}
              />
              <Text style={s.muted}>새로 늘어난 구간의 분당 걸음</Text>
              <TextInput
                accessibilityLabel="분당 걸음"
                style={s.input}
                keyboardType="number-pad"
                value={cadence}
                onChangeText={pace}
              />
              <View style={s.row}>
                <Button wide label="5,000보 주입" onPress={() => apply(5000)} />
                <Button
                  wide
                  primary
                  label="입력값 적용"
                  onPress={() => apply(Number(steps))}
                />
              </View>
            </>
          )}
        </View>
        {!prefs.demo && (
          <Button
            label="내 기록 지우기"
            onPress={() =>
              Alert.alert(
                "내 기록을 지울까?",
                "이 기기의 접시와 운동 기록, 설정을 모두 지워.",
                [
                  { text: "취소", style: "cancel" },
                  {
                    text: "지우기",
                    style: "destructive",
                    onPress: () => {
                      eraseRecords();
                      router.replace("/onboarding");
                    },
                  },
                ],
              )
            }
          />
        )}
        <View style={s.block}>
          <Text style={s.head}>약관과 방침</Text>
          <Button
            label="이용약관"
            onPress={() => {
              void openBillingLegalLink("terms").then((ok) => {
                if (!ok) Alert.alert("이용약관 링크를 열지 못했어");
              });
            }}
          />
          <Button
            label="개인정보 처리방침"
            onPress={() => {
              void openBillingLegalLink("privacy").then((ok) => {
                if (!ok) Alert.alert("개인정보 처리방침 링크를 열지 못했어");
              });
            }}
          />
          <Button
            label="오픈소스 라이선스"
            onPress={() => router.push("/licenses")}
          />
        </View>
        <View style={[s.block, { backgroundColor: color.paper }]}>
          <Text style={s.small}>{safetyNotice}</Text>
        </View>
      </ScrollView>
    </Page>
  );
}

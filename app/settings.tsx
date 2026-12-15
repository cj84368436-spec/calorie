// 건강 연결, 수동 걸음, 알림과 앱 환경설정을 관리한다.
import { measure } from "../src/qaMetrics";
import { useCallback, useRef, useState } from "react";
import {
  Alert,
  AppState,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  useDayLog,
  inject,
  setSettings,
  setDemo,
  eraseRecords,
} from "../src/store/useDayLog";
import { setBillingMock, openBillingLegalLink } from "../src/billing";
import { demoSteps } from "../src/store/demo";
import { demoBadge, demoDetail, safetyNotice } from "../src/legal/notices";
import { usePro } from "../src/store/usePro";
import { getHealthStatus, type HealthStatus } from "../src/health";
import { connectHealth, healthConnection } from "../src/ui/healthConnection";
import { WidgetGuide, widgetHelp } from "../src/ui/WidgetGuide";
import { ManualSteps } from "../src/ui/ManualSteps";
import { NotificationSettings } from "../src/ui/NotificationSettings";
import { Button, Page, Sheet } from "../src/ui/Controls";
import { Toggle } from "../src/ui/Toggle";
import { color, space, styles as s } from "../src/ui/theme";
function SettingToggle({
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
      <Text style={[s.text, { flex: 1 }]}>{label}</Text>
      <Toggle label={label} value={value} set={set} />
    </View>
  );
}
export default function Settings() {
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [eraseOpen, setEraseOpen] = useState(false);
  const billing = usePro();
  const book = useDayLog();
  const prefs = book.settings;
  const day = book.days[book.date];
  const [healthStatus, setHealthStatus] = useState<HealthStatus>();
  const [requestError, setRequestError] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const checkingPermission = useRef(false);
  const statusRequest = useRef(0);
  const connection = healthConnection(!!prefs.healthEnabled, healthStatus, day);

  useFocusEffect(
    useCallback(() => {
      if (!prefs.healthEnabled || prefs.demo) return;
      let current = true;
      function refresh() {
        if (checkingPermission.current) return;
        const request = ++statusRequest.current;
        void getHealthStatus().then((status) => {
          if (current && request === statusRequest.current) setHealthStatus(status);
        });
      }
      refresh();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => {
        current = false;
        subscription.remove();
      };
    }, [prefs.healthEnabled, prefs.demo]),
  );

  async function requestConnection() {
    if (checkingPermission.current) return;
    checkingPermission.current = true;
    statusRequest.current++;
    setRequesting(true);
    setRequestError(false);
    try {
      setHealthStatus(await connectHealth());
    } catch {
      setRequestError(true);
    } finally {
      checkingPermission.current = false;
      setRequesting(false);
    }
  }

  const [weightNotice, setWeightNotice] = useState("");
  const [kg, weight] = useState(String(prefs.weight)),
    [steps, count] = useState(String(day.steps)),
    [cadence, pace] = useState(String(day.cadence || 100));
  function apply(n: number) {
    const c = Number(cadence);
    if (!Number.isSafeInteger(n) || n < 0 || !Number.isFinite(c) || c < 0) {
      Alert.alert("0 이상의 숫자를 입력해 주세요");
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
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.body, { paddingVertical: space.md }]}
      >
        {!prefs.demo && (
          <>
            <View style={s.block}>
              <Text style={[s.head, { color: color.accent }]}>건강 데이터</Text>
              <Text style={s.muted}>
                {requestError
                  ? "건강 기록에 연결하지 못했어요."
                  : connection.message}
              </Text>
              <Button
                label={
                  requesting
                    ? "확인 중"
                    : prefs.healthEnabled
                      ? "권한 다시 확인"
                      : "건강 기록 연결"
                }
                onPress={() => void requestConnection()}
              />
              {prefs.healthEnabled && (
                <Button
                  label="연결 끄기"
                  onPress={() => {
                    if (checkingPermission.current) return;
                    statusRequest.current++;
                    setSettings({ healthEnabled: false });
                    setHealthStatus(undefined);
                    setRequestError(false);
                  }}
                />
              )}
              <Button
                label="건강 데이터 개인정보 안내"
                onPress={() => {
                  void openBillingLegalLink("privacy").then((ok) => {
                    if (!ok) Alert.alert("개인정보 처리방침 링크를 열지 못했어요");
                  });
                }}
              />
            </View>
            {(!connection.connected ||
              healthStatus === "unknown" ||
              requestError ||
              day.manualSteps !== undefined) && (
              <ManualSteps key={day.date} saved={day.manualSteps} />
            )}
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
                <SettingToggle
                  label="결제 목업"
                  value={billing.mode === "mock"}
                  set={(enabled) => {
                    void setBillingMock(enabled).catch(() =>
                      Alert.alert("결제 모드를 전환하지 못했어요"),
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
              if (Number.isFinite(v) && v >= 30 && v <= 200) {
                setSettings({ weight: v });
                setWeightNotice(`체중을 ${v}kg으로 적용했어요`);
              } else {
                setWeightNotice("30~200kg 사이의 숫자로 입력해 주세요");
              }
            }}
          />
          {weightNotice !== "" && (
            <Text accessibilityLiveRegion="polite" style={s.small}>
              {weightNotice}
            </Text>
          )}
        </View>
        <View style={s.block}>
          {widgetHelp && <Button label="위젯 추가 방법" onPress={() => setWidgetOpen(true)} />}
          <SettingToggle
            label="애니메이션 줄이기"
            value={prefs.reduceMotion}
            set={(v) => setSettings({ reduceMotion: v })}
          />
          <SettingToggle
            label="강불 효과음"
            value={prefs.sound}
            set={(v) => setSettings({ sound: v })}
          />
        </View>
        {__DEV__ && (
          <View style={s.block}>
            <SettingToggle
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
                  <Button
                    wide
                    label="5,000보 주입"
                    onPress={() => apply(5000)}
                  />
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
        )}
        {!prefs.demo && (
          <Button
            label="내 기록 지우기"
            onPress={() => setEraseOpen(true)}
          />
        )}
        <View style={s.block}>
          <Text style={s.head}>약관과 방침</Text>
          <Button
            label="이용약관"
            onPress={() => {
              void openBillingLegalLink("terms").then((ok) => {
                if (!ok) Alert.alert("이용약관 링크를 열지 못했어요");
              });
            }}
          />
          <Button
            label="개인정보 처리방침"
            onPress={() => {
              void openBillingLegalLink("privacy").then((ok) => {
                if (!ok) Alert.alert("개인정보 처리방침 링크를 열지 못했어요");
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
      <Sheet
        open={eraseOpen}
        close={() => setEraseOpen(false)}
        title="내 기록을 지울까요?"
        reducedMotion={prefs.reduceMotion}
      >
        <Text style={s.muted}>
          이 기기의 접시와 운동 기록, 설정을 모두 지워요. 되돌릴 수 없어요.
        </Text>
        <Button
          primary
          label="지우기"
          onPress={() => {
            setEraseOpen(false);
            eraseRecords();
            measure("reset");
            router.replace("/onboarding");
          }}
        />
        <Button label="취소" onPress={() => setEraseOpen(false)} />
      </Sheet>
      <WidgetGuide open={widgetOpen} close={() => setWidgetOpen(false)} reducedMotion={prefs.reduceMotion} />
    </Page>
  );
}

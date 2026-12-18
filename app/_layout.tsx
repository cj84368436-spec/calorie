// 기록을 복원한 후 라우터를 열고 포그라운드에서 날짜와 건강 기록을 갱신한다.
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Text, View } from "react-native";
import { measure } from "../src/qaMetrics";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { restore, pollSteps, refreshSurfaces } from "../src/store/useDayLog";
import { DamagedBook, flushSave } from "../src/store/storage";
import { refreshBilling } from "../src/billing";
import { Button } from "../src/ui/Controls";
import { color, space, styles as s } from "../src/ui/theme";
/**
 * 화면을 그리다 오류가 나도 흰 화면으로 죽지 않게 안내와 다시 열기를 보여 준다.
 * (예: WebGL을 만들 수 없는 브라우저에서 소각 무대를 그릴 때)
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const detail = String(error?.message ?? error ?? "");
  return (
    <View
      style={[
        s.page,
        {
          padding: space.lg,
          alignItems: "center",
          justifyContent: "center",
          gap: space.sm,
        },
      ]}
    >
      <Text style={s.head}>화면을 그리지 못했어요</Text>
      <Text style={[s.text, { textAlign: "center" }]}>
        이 브라우저에서 조각 효과를 켤 수 없어요. 다시 열거나, 앱에서 이용해 주세요.
      </Text>
      {!!detail && (
        <Text style={[s.small, { textAlign: "center" }]} numberOfLines={3}>
          {detail}
        </Text>
      )}
      <Button label="다시 열기" onPress={() => retry()} />
    </View>
  );
}

export default function Layout() {
  const [ready, setReady] = useState(false),
    [failed, fail] = useState<Error>(),
    [attempt, retry] = useState(0);
  useEffect(() => {
    measure("open");
    const visits = AppState.addEventListener("change",state=>{if(state==="active") measure("open");});
    restore()
      .then(() => setReady(true))
      .catch((error) => fail(error instanceof Error ? error : new Error()));
    return ()=>visits.remove();
  }, [attempt]);
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    let boundary: ReturnType<typeof setTimeout> | undefined;
    function scheduleBoundary() {
      const now = new Date();
      const next = new Date(now);
      next.setHours(now.getHours() < 6 ? 6 : 24, 0, 0, 0);
      boundary = setTimeout(() => {
        void pollSteps();
        scheduleBoundary();
      }, next.getTime() - now.getTime());
    }
    function update(state: string) {
      clearInterval(timer);
      clearTimeout(boundary);
      if (state === "active") {
        void refreshBilling();
        refreshSurfaces();
        void pollSteps(true);
        scheduleBoundary();
        timer = setInterval(() => void pollSteps(), 60000);
      } else {
        flushSave();
      }
    }
    update(AppState.currentState ?? "active");
    const sub = AppState.addEventListener("change", (v) => {
      update(v);
    });
    return () => {
      clearInterval(timer);
      clearTimeout(boundary);
      sub.remove();
    };
  }, [ready]);
  if (!ready)
    return (
      <View
        style={[s.page, { alignItems: "center", justifyContent: "center" }]}
      >
        {failed ? (
          <>
            <Text style={s.text}>{failed instanceof DamagedBook ? failed.message : "기록을 열 수 없어요. 저장 공간을 확인해 주세요."}</Text>
            {failed instanceof DamagedBook && (
              <Button label="백업을 남기고 새로 시작" onPress={() => {
                void failed.startFresh().then(() => {
                  fail(undefined);
                  retry(attempt + 1);
                }).catch(fail);
              }} />
            )}
            <Button
              label="다시 열기"
              onPress={() => {
                fail(undefined);
                retry(attempt + 1);
              }}
            />
          </>
        ) : (
          <ActivityIndicator color={color.accent} />
        )}
      </View>
    );
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.paper },
        }}
      />
    </>
  );
}

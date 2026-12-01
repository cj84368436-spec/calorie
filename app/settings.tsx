// 로컬 체중과 연출 설정, 목업의 누적 걸음 주입을 제공한다.
import { useState } from "react";
import { Alert, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import {
  useDayLog,
  inject,
  setSettings,
  eraseRecords,
} from "../src/store/useDayLog";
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
            set={(v) => setSettings({ demo: v })}
          />
          {prefs.demo && (
            <>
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
      </ScrollView>
    </Page>
  );
}

// 온보딩·홈·설정에서 오늘의 누적 걸음을 입력하고 검증한다.
import { useState } from "react";
import { Keyboard, Text, TextInput, View } from "react-native";
import { setManualSteps } from "../store/useDayLog";
import { Button } from "./Controls";
import { styles as s } from "./theme";

export function ManualSteps({
  saved,
  onSubmit = setManualSteps,
  onConnect,
  submitLabel = "걸음 수 저장",
}: {
  saved?: number;
  onSubmit?: (steps: number) => void;
  onConnect?: () => void;
  submitLabel?: string;
}) {
  const [draft, setDraft] = useState(saved === undefined ? "" : String(saved));
  const [error, setError] = useState(false);

  function apply() {
    const value = Number(draft);
    if (!/^\d+$/.test(draft.trim()) || !Number.isSafeInteger(value)) {
      setError(true);
      return;
    }

    setDraft(String(value));
    setError(false);
    Keyboard.dismiss();
    onSubmit(value);
  }

  return (
    <View style={s.block}>
      <Text style={s.head}>
        {onConnect ? "오늘의 걸음" : "걸음 수 직접 입력"}
      </Text>
      <Text style={s.muted}>
        {onConnect
          ? "오늘 걸은 만큼 입력하거나 앱을 연결하세요."
          : "오늘 걸은 전체 걸음 수를 입력해 주세요."}
        {saved !== undefined &&
          ` 현재 ${saved.toLocaleString("ko-KR")}보를 저장했어요.`}
      </Text>
      <View style={onConnect && s.row}>
        {onConnect && <Button wide label="건강 앱 연결" onPress={onConnect} />}
        <TextInput
          accessibilityLabel="오늘 걸음 수"
          keyboardType="number-pad"
          value={draft}
          onChangeText={(value) => {
            setDraft(value);
            setError(false);
          }}
          placeholder={onConnect ? "걸음 직접 입력" : "0"}
          style={[s.input, { fontSize: 18, fontWeight: "700", textAlign: "center" }, onConnect && { flex: 1, minWidth: 0 }]}
        />
      </View>
      {error && (
        <Text accessibilityRole="alert" style={s.text}>
          0 이상인 정수를 입력해 주세요.
        </Text>
      )}
      <Button primary label={submitLabel} onPress={apply} />
    </View>
  );
}

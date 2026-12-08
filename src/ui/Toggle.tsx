// 켬/끔이 한눈에 읽히는 스위치. 웹 기본 스위치는 트랙이 배경에 묻혀 보이지 않아 직접 그린다.
import { Pressable, View } from "react-native";
import { color } from "./theme";

const trackW = 46;
const trackH = 28;
const pad = 2;
const thumb = trackH - pad * 2;

export function Toggle({
  label,
  value,
  set,
  disabled,
}: {
  label: string;
  value: boolean;
  set: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => set(!value)}
      hitSlop={8}
      style={{
        width: trackW,
        height: trackH,
        borderRadius: trackH / 2,
        padding: pad,
        justifyContent: "center",
        backgroundColor: value ? color.accent : "#E2D3C1",
        borderWidth: 1,
        borderColor: value ? color.accent : "#CFBCA7",
        opacity: disabled ? 0.5 : 1,
        alignItems: value ? "flex-end" : "flex-start",
      }}
    >
      <View
        style={{
          width: thumb,
          height: thumb,
          borderRadius: thumb / 2,
          backgroundColor: "#FFFBF5",
          borderWidth: 1,
          borderColor: value ? "#FFFBF5" : "#D8C8B6",
        }}
      />
    </Pressable>
  );
}

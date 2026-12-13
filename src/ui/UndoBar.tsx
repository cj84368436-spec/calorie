// 담거나 뺀 기록을 되돌릴 수 있는 5초짜리 안내 줄.
import { Pressable, Text, View } from "react-native";
import { undoEntry, useUndo } from "../store/useDayLog";
import { color, size, space, styles as s } from "./theme";

export function UndoBar({ floating }: { floating?: boolean }) {
  const undo = useUndo();
  if (!undo) return null;
  return (
    <View
      style={[
        s.spread,
        {
          backgroundColor: color.ink,
          borderRadius: size.radius,
          paddingHorizontal: space.sm,
          gap: space.xs,
        },
        floating && {
          position: "absolute",
          bottom: space.xs,
          left: space.md,
          right: space.md,
          zIndex: 1,
        },
      ]}
    >
      <Text
        numberOfLines={2}
        accessibilityLiveRegion="polite"
        style={[s.text, s.white, { flex: 1 }]}
      >
        {undo.label}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => undoEntry()}
        style={{
          minHeight: size.tap,
          justifyContent: "center",
          paddingHorizontal: space.sm,
        }}
      >
        <Text style={[s.buttonText, s.white]}>되돌리기</Text>
      </Pressable>
    </View>
  );
}

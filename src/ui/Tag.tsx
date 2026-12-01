// 퍼센트와 상태를 둥근 텍스트 태그로 표시한다.
import { Text } from "react-native";
import { color, space, styles as s } from "./theme";
export function Tag({ text }: { text: string }) {
  return (
    <Text
      style={[
        s.tag,
        {
          color: color.accent,
          backgroundColor: color.pale,
          paddingHorizontal: space.sm,
          paddingVertical: space.tiny,
          borderRadius: space.sm,
          overflow: "hidden",
        },
      ]}
    >
      {text}
    </Text>
  );
}

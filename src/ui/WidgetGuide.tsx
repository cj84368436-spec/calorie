import { Platform, Text } from "react-native";
import { Button, Sheet } from "./Controls";
import { styles as s } from "./theme";

export const widgetHelp = Platform.select({
  ios: {
    title: "잠금화면에 오늘 접시 띄우기",
    text: "잠금화면을 길게 눌러 ‘사용자화’를 탭해요. ‘잠금화면’에서 ‘위젯 추가’를 탭하고 ‘오늘의 접시’를 골라요.",
  },
  android: {
    title: "홈 화면에 오늘 접시 띄우기",
    text: "홈 화면의 빈 곳을 길게 눌러 ‘위젯’을 열어요. ‘오늘의 접시’를 찾아 홈 화면에 추가해요.",
  },
});

export function WidgetGuide({
  open,
  close,
  reducedMotion,
}: {
  open: boolean;
  close: () => void;
  reducedMotion: boolean;
}) {
  if (!widgetHelp) return null;
  return (
    <Sheet
      title={widgetHelp.title}
      open={open}
      close={close}
      reducedMotion={reducedMotion}
    >
      <Text style={s.text}>{widgetHelp.text}</Text>
      <Button label="확인" primary onPress={close} />
    </Sheet>
  );
}

import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { measure } from "../qaMetrics";
import { setSettings } from "../store/useDayLog";
import { usePro } from "../store/usePro";
import { Button, Sheet } from "./Controls";
import { WidgetPreview } from "./WidgetPreview";
import { widgetHelp } from "./WidgetGuide";
import { color, styles as s } from "./theme";

// 완료를 가리지 않는다. 미리보기를 닫거나 직접 건너뛴 경우에만 안내를 소비한다.
export function FirstWidget({ reduced }: { reduced: boolean }) {
  const [open, setOpen] = useState(false);
  const { pro } = usePro();
  function dismiss() {
    setOpen(false);
    setSettings({ widgetPromptSeen: true });
  }
  return <>
    <View style={[s.row, { backgroundColor: color.pale, borderRadius: 16, gap: 0 }]}>
      <Pressable accessibilityRole="button" onPress={() => { measure("preview"); setOpen(true); }}
        style={{ flex: 1, paddingLeft: 12, minHeight: 48, justifyContent: "center" }}>
        <Text style={[s.buttonText, { color: color.accent }]}>내 접시로 위젯 미리보기 ›</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="위젯 추천 그만 보기"
        onPress={dismiss} style={s.icon}>
        <Text style={{ fontSize: 22, color: color.ink }}>×</Text>
      </Pressable>
    </View>
    {open && <Sheet title="홈 화면에 내 접시 놓기" reducedMotion={reduced} open close={dismiss}>
      <WidgetPreview compare />
      <Text style={s.text}>소형 위젯은 무료예요. 중형과 대형은 Pro에 포함돼요.</Text>
      {widgetHelp && <Text style={s.muted}>{widgetHelp.text}</Text>}
      {!pro && <Button primary label="Pro 혜택과 구독료 보기" onPress={() => {
        dismiss();
        router.push("/paywall");
      }}/>}
      <Button primary={pro} label="접시로 돌아가기" onPress={dismiss} />
    </Sheet>}
  </>;
}

// 알림을 켜는 동작에서만 운영체제의 권한을 요청한다.
import { useEffect, useRef, useState } from "react";
import { Alert, Switch, Text, View } from "react-native";
import { requestNotificationPermission } from "../notifications/local";
import {
  defaultNotificationPreferences,
  type NotificationKind,
} from "../notifications/plan";
import { setSettings, useDayLog } from "../store/useDayLog";
import { color, styles as s } from "./theme";

const labels: ReadonlyArray<{ kind: NotificationKind; label: string }> = [
  { kind: "carry", label: "어제 접시에서 옮긴 음식 · 오전 8:30" },
  { kind: "outstanding", label: "태울 칼로리 · 오후 7:00" },
  { kind: "complete", label: "태우기 완료 · 하루 한 번" },
];

export function NotificationSettings() {
  const { settings } = useDayLog();
  const prefs = settings.notifications ?? defaultNotificationPreferences;
  const requesting = useRef(false);
  const [pending, setPending] = useState(false);
  const current = useRef(settings);
  const mounted = useRef(true);
  current.current = settings;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function toggle(kind: NotificationKind, enabled: boolean) {
    if (requesting.current) return;
    if (!enabled) {
      setSettings({ notifications: { ...prefs, [kind]: false } });
      return;
    }
    requesting.current = true;
    setPending(true);
    const before = current.current;
    try {
      const granted = await requestNotificationPermission();
      if (!mounted.current || current.current !== before) return;
      if (granted) {
        setSettings({
          notifications: {
            ...(current.current.notifications ??
              defaultNotificationPreferences),
            [kind]: true,
          },
        });
      } else {
        Alert.alert(
          "알림이 꺼져 있어요",
          "기기 설정에서 칼로리 알림을 허용해 주세요.",
        );
      }
    } catch {
      if (mounted.current)
        Alert.alert("알림을 켜지 못했어요", "잠시 후 다시 시도해 주세요.");
    } finally {
      requesting.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <View style={s.block}>
      <Text style={s.head}>알림</Text>
      {labels.map(({ kind, label }) => (
        <View key={kind} style={s.spread}>
          <Text style={[s.text, { flex: 1 }]}>{label}</Text>
          <Switch
            accessibilityLabel={label}
            value={prefs[kind]}
            disabled={pending}
            onValueChange={(enabled) => void toggle(kind, enabled)}
            trackColor={{ true: color.accent }}
          />
        </View>
      ))}
    </View>
  );
}

export default NotificationSettings;

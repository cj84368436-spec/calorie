// 터치 버튼, 안전 영역과 닫을 수 있는 하단 시트를 제공한다.
import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { color, space, styles as s } from "./theme";
export function Page({ children }: { children: ReactNode }) {
  return <SafeAreaView style={s.page}>{children}</SafeAreaView>;
}
export function Button({
  label,
  onPress,
  primary,
  selected,
  wide,
  onLongPress,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  selected?: boolean;
  wide?: boolean;
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        s.button,
        primary && s.primary,
        selected && { borderColor: color.accent, borderWidth: 2 },
        wide && { flex: 1, minWidth: 0, paddingHorizontal: space.xs },
        pressed && { opacity: 0.86, transform: [{ scale: 0.97 }] },
      ]}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={[
          s.buttonText,
          { textAlign: "center" },
          primary && s.white,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Sheet({
  title,
  open,
  close,
  avoidKeyboard,
  reducedMotion,
  children,
}: {
  title: string;
  open: boolean;
  close: () => void;
  avoidKeyboard?: boolean;
  reducedMotion?: boolean;
  children: ReactNode;
}) {
  return (
    <Modal
      transparent
      visible={open}
      animationType={reducedMotion ? "none" : "slide"}
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        enabled={!!avoidKeyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: color.scrim,
        }}
      >
        <Pressable
          style={{ flex: 1 }}
          accessibilityLabel="닫기"
          onPress={close}
        />
        <SafeAreaView
          edges={["bottom"]}
          style={{
            maxHeight: "80%",
            backgroundColor: color.paper,
            borderTopLeftRadius: space.lg,
            borderTopRightRadius: space.lg,
            padding: space.md,
          }}
        >
          <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: color.rim, marginBottom: 8 }} />
          <View style={s.spread}>
            <Text style={s.head}>{title}</Text>
            <Pressable accessibilityLabel="닫기" style={s.icon} onPress={close}>
              <X color={color.ink} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space.sm, paddingVertical: space.sm }}
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

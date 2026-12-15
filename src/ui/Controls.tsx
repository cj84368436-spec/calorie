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
import { color, size, space, styles as s } from "./theme";
export function Page({ children }: { children: ReactNode }) {
  return <SafeAreaView style={s.page}>{children}</SafeAreaView>;
}
export function Button({
  label,
  onPress,
  primary,
  wide,
  onLongPress,
  icon,
  hint,
  disabled,
  selected,
}: {
  label: string;
  icon?: ReactNode;
  hint?: string;
  disabled?: boolean;
  selected?: boolean;
  onPress: () => void;
  primary?: boolean;
  wide?: boolean;
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      accessibilityLabel={hint ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onLongPress={onLongPress}
      style={({ pressed }) => [
        s.button,
        primary && s.primary,
        !!icon && { flexDirection: "row", gap: 5 },
        disabled && { opacity: 0.45 },
        wide && { flex: 1, minWidth: 0, paddingHorizontal: space.xs },
        pressed && { opacity: 0.75 },
      ]}
    >
      {icon}
      <Text
        numberOfLines={wide ? 2 : 1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={[
          s.buttonText,
          { textAlign: "center", flexShrink: 1 },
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
            maxHeight: "80%", width: "100%", maxWidth: size.maxWidth, alignSelf: "center",
            backgroundColor: color.paper,
            borderTopLeftRadius: space.lg,
            borderTopRightRadius: space.lg,
            padding: space.md,
          }}
        >
          <View style={s.spread}>
            <Text style={[s.head, {flexShrink: 1}]}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="닫기" style={s.icon} onPress={close}>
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

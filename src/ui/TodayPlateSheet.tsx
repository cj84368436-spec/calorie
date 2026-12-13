import { useState } from "react";
import { Keyboard, Pressable, Text, TextInput, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { foodById } from "../data/foods";
import { maxPlateKcal } from "../data/rollover";
import { kcalWarning, kcalWarningText } from "../data/plateKcal";
import { choose, correctFood, discard } from "../store/useDayLog";
import { progress, usePlate } from "../store/usePlate";
import { Button, Sheet } from "./Controls";
import { UndoBar } from "./UndoBar";
import { color, size, space, styles as s } from "./theme";

export function TodayPlateSheet({
  close,
  reducedMotion,
}: {
  close: () => void;
  reducedMotion: boolean;
}) {
  const { items } = usePlate();
  const [editingUid, edit] = useState<string>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState("");
  const editing = items.find(
    (item) => item.uid === editingUid && item.days === 0,
  );

  function finish(kcal: number | null) {
    if (!editing) return;
    correctFood(editing.uid, kcal);
    Keyboard.dismiss();
    edit(undefined);
    setConfirm("");
  }

  function save() {
    if (!editing) return;
    const text = draft.trim();
    const kcal = Number(text);
    if (!/^\d+(\.\d+)?$/.test(text) || !(kcal > 0 && kcal <= maxPlateKcal)) {
      setError(true);
      return;
    }
    const warning = kcalWarning(kcal, editing.kcal);
    if (warning && confirm !== text) {
      // 570을 57로 지운 것 같은 입력은 한 번 더 물어보고, 같은 값을 다시 누르면 저장한다.
      setConfirm(text);
      return;
    }
    finish(kcal);
  }

  return (
    <Sheet
      open
      title={editing ? "음식 수정" : "오늘 접시"}
      close={close}
      reducedMotion={reducedMotion}
      avoidKeyboard
    >
      {editing ? (
        <>
          <Text style={s.head}>
            {foodById(editing.foodId).name} × {editing.qty}
            {foodById(editing.foodId).unit
              ? ` · ${foodById(editing.foodId).unit}`
              : ""}
          </Text>
          <Text style={s.buttonText}>담은 양 전체의 칼로리 (kcal)</Text>
          <TextInput
            accessibilityLabel="담은 양 전체의 칼로리"
            inputMode="decimal"
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              setError(false);
              setConfirm("");
            }}
            style={s.input}
          />
          {error && (
            <Text accessibilityRole="alert" style={s.text}>
              0보다 크고 {maxPlateKcal.toLocaleString("ko-KR")} 이하인 칼로리를
              입력해 주세요.
            </Text>
          )}
          {!error && confirm !== "" && (
            <Text accessibilityRole="alert" style={[s.text, { color: color.accent }]}>
              {kcalWarningText(
                kcalWarning(Number(confirm), editing.kcal) ?? "low",
                Number(confirm),
                editing.kcal,
              )}
            </Text>
          )}
          <Button
            primary
            label={confirm !== "" ? "그래도 저장" : "칼로리 저장"}
            onPress={save}
          />
          <Button label="오늘 접시에서 빼기" onPress={() => finish(null)} />
          <Button
            label="목록으로"
            onPress={() => {
              Keyboard.dismiss();
              edit(undefined);
              setConfirm("");
            }}
          />
        </>
      ) : (
        <>
          <UndoBar />
          {items.length === 0 && (
            <Text style={s.muted}>아직 담은 음식이 없어요.</Text>
          )}
          {items.map((item) => {
            const food = foodById(item.foodId);
            const title = food.name + " × " + item.qty;
            const meta = [
              Math.round(item.kcal).toLocaleString("ko-KR") + " kcal",
              food.unit,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <View key={item.uid} style={s.block}>
                <View style={[s.row, { alignItems: "center" }]}>
                  {item.days === 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={title + " 수정"}
                      style={({ pressed }) => ({
                        flex: 1,
                        minWidth: 0,
                        gap: space.tiny,
                        minHeight: size.tap,
                        justifyContent: "center",
                        opacity: pressed ? 0.75 : 1,
                      })}
                      onPress={() => {
                        edit(item.uid);
                        setDraft(String(item.kcal));
                        setError(false);
                        setConfirm("");
                      }}
                    >
                      <Text style={s.buttonText}>{title}</Text>
                      <Text style={s.muted}>{meta} · 수정하기</Text>
                    </Pressable>
                  ) : (
                    <View style={{ flex: 1, minWidth: 0, gap: space.tiny }}>
                      <Text style={s.buttonText}>{title}</Text>
                      <Text style={s.muted}>{meta}</Text>
                    </View>
                  )}
                  {item.days === 0 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={title + " 접시에서 빼기"}
                      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                      onPress={() => correctFood(item.uid, null)}
                    >
                      <View style={s.icon}>
                        <Trash2 size={19} color={color.muted} />
                      </View>
                    </Pressable>
                  )}
                </View>
                <Text style={s.muted}>
                  {food.kcal === null
                    ? "칼로리 확인 필요"
                    : Math.round(progress(item) * 100) + "% 태웠어요"}
                </Text>
                {item.burned < item.kcal && (
                  <Button
                    label="먼저 태우기"
                    onPress={() => {
                      choose(item.uid);
                      close();
                    }}
                  />
                )}
                {item.days >= 3 && item.burned < item.kcal && (
                  <Button
                    label="접시에서 빼기"
                    onPress={() => discard(item.uid)}
                  />
                )}
              </View>
            );
          })}
        </>
      )}
    </Sheet>
  );
}

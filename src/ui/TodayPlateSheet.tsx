import { useState } from "react";
import { Keyboard, Pressable, Text, TextInput, View } from "react-native";
import { foodById } from "../data/foods";
import { maxPlateKcal } from "../data/rollover";
import { choose, correctFood, discard } from "../store/useDayLog";
import { progress, usePlate } from "../store/usePlate";
import { Button, Sheet } from "./Controls";
import { size, space, styles as s } from "./theme";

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
  const editing = items.find(
    (item) => item.uid === editingUid && item.days === 0,
  );

  function finish(kcal: number | null) {
    if (!editing) return;
    correctFood(editing.uid, kcal);
    Keyboard.dismiss();
    edit(undefined);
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
          </Text>
          <Text style={s.buttonText}>담은 양 전체의 칼로리 (kcal)</Text>
          <TextInput
            accessibilityLabel="담은 양 전체의 칼로리"
            inputMode="decimal"
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              setError(false);
            }}
            style={s.input}
          />
          {error && (
            <Text accessibilityRole="alert" style={s.text}>
              0보다 크고 {maxPlateKcal.toLocaleString("ko-KR")} 이하인 칼로리를
              입력해 주세요.
            </Text>
          )}
          <Button
            primary
            label="칼로리 저장"
            onPress={() => {
              const text = draft.trim();
              const kcal = Number(text);
              if (
                !/^\d+(\.\d+)?$/.test(text) ||
                !(kcal > 0 && kcal <= maxPlateKcal)
              ) {
                setError(true);
                return;
              }
              finish(kcal);
            }}
          />
          <Button label="오늘 접시에서 빼기" onPress={() => finish(null)} />
          <Button
            label="목록으로"
            onPress={() => {
              Keyboard.dismiss();
              edit(undefined);
            }}
          />
        </>
      ) : (
        <>
          {items.length === 0 && (
            <Text style={s.muted}>아직 담은 음식이 없어요.</Text>
          )}
          {items.map((item) => {
            const food = foodById(item.foodId);
            const title = food.name + " × " + item.qty;
            return (
              <View key={item.uid} style={s.block}>
                {item.days === 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={title + " 수정"}
                    style={({ pressed }) => ({
                      gap: space.tiny,
                      minHeight: size.tap,
                      justifyContent: "center",
                      opacity: pressed ? 0.75 : 1,
                    })}
                    onPress={() => {
                      edit(item.uid);
                      setDraft(String(item.kcal));
                      setError(false);
                    }}
                  >
                    <Text style={s.buttonText}>{title}</Text>
                    <Text style={s.muted}>{item.kcal} kcal · 수정하기</Text>
                  </Pressable>
                ) : (
                  <Text style={s.buttonText}>{title}</Text>
                )}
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

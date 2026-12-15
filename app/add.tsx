// 이름과 카테고리로 음식을 찾고 먹은 양을 접시에 담는다.
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react-native";
import { Pressable, Keyboard, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import {
  customFoodNameLimit,
  foodById,
  foods,
  makeCustomFood,
  searchFoods,
  searchKey,
  type Food,
} from "../src/data/foods";
import { addFood, setSettings, useDayLog } from "../src/store/useDayLog";
import { kcalWarning, kcalWarningText } from "../src/data/plateKcal";
import { Button, Page, Sheet } from "../src/ui/Controls";
import { TodayPlateSheet } from "../src/ui/TodayPlateSheet";
import { FoodGrid } from "../src/ui/FoodGrid";
import { color, space, styles as s } from "../src/ui/theme";

const categories = [
  "전체",
  ...new Set(foods.map((food) => food.cat)),
  "직접 입력",
];
const views = ["찾아보기", "최근", "즐겨찾기"] as const;
type ListView = (typeof views)[number];

function knownFoods(ids: string[]) {
  return Array.from(new Set(ids), foodById).filter(
    (food): food is Food => food.kcal !== null,
  );
}

export default function Add() {
  const book = useDayLog();
  const [plateOpen, setPlateOpen] = useState(false);
  const [view, setView] = useState<ListView>("찾아보기");
  const [category, setCategory] = useState("전체");
  const [query, setQuery] = useState("");
  const [food, setFood] = useState<Food>();
  const [qty, setQty] = useState(1);
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customKcal, setCustomKcal] = useState("");
  const [customError, setCustomError] = useState("");
  const [customConfirm, setCustomConfirm] = useState("");

  const favorites = book.settings.favoriteFoodIds ?? [];
  const customIds = book.settings.customFoodIds ?? [];
  const recent = useMemo(
    () =>
      knownFoods(
        Object.values(book.days)
          .flatMap((day) => day.items)
          .sort((a, b) => b.addedAt - a.addedAt)
          .map((item) => item.foodId),
      ),
    [book.days],
  );

  const catalog = [...foods, ...knownFoods(customIds)];
  const term = searchKey(query);
  const universe =
    view === "최근"
      ? recent
      : view === "즐겨찾기"
        ? knownFoods(favorites)
        : catalog;
  // 검색어가 있으면 고른 카테고리 칩과 무관하게 전체 음식에서 찾는다.
  const matches = term
    ? searchFoods(universe, query)
    : universe.filter((item) => category === "전체" || item.cat === category);
  const emptyMessage = term
    ? "검색 결과가 없어요."
    : view === "최근"
      ? "담은 음식이 여기에 표시돼요."
      : view === "즐겨찾기"
        ? "음식을 골라 즐겨찾기에 추가할 수 있어요."
        : "직접 입력한 음식이 여기에 표시돼요.";

  function finish(item: Food, quantity: number) {
    addFood(item, quantity);
    setFood(undefined);
    setCustomOpen(false);
    router.back();
  }

  function saveCustom() {
    const name = customName.trim();
    if (!name) {
      setCustomError("음식 이름을 입력해 주세요.");
      return;
    }
    const text = customKcal.trim();
    const item = /^\d+$/.test(text)
      ? makeCustomFood(name, Number(text))
      : undefined;
    if (!item) {
      setCustomError("칼로리는 1~9,999 사이의 숫자로 입력해 주세요.");
      return;
    }
    if (kcalWarning(item.kcal) && customConfirm !== text) {
      // 57처럼 아주 작은 값이나 너무 큰 값은 한 번 더 확인하게 한다.
      setCustomConfirm(text);
      return;
    }
    if (!customIds.includes(item.id))
      setSettings({ customFoodIds: [item.id, ...customIds] });
    finish(item, 1);
  }

  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>음식 담기</Text>
        <Button label="닫기" onPress={() => router.back()} />
      </View>
      <View style={{ paddingHorizontal: space.md, gap: space.xs, marginTop: space.sm }}>
        <View style={[s.input, s.row, { backgroundColor: color.surface, paddingRight: 0 }]}>
          <Search color={color.muted} size={19} />
          <TextInput
            accessibilityLabel="음식 이름 검색"
            placeholder="음식 이름으로 검색"
            placeholderTextColor={color.muted}
            value={query}
            onChangeText={(value) => {
              setQuery(value);
              // 검색을 시작하면 접혀 있던 카테고리 필터를 풀어 전체에서 보여 준다.
              if (value.trim() && category !== "전체") setCategory("전체");
            }}
            clearButtonMode="never"
            returnKeyType="search"
            style={{ flex: 1, minWidth: 0, minHeight: 48, color: color.ink, fontSize: 16 }}
          />
          {!!query && <Pressable accessibilityRole="button" accessibilityLabel="검색어 지우기"
            style={s.icon} onPress={() => setQuery("")}><X size={18} color={color.muted} /></Pressable>}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.row}
        >
          {views.map((option) => (
            <Button
              key={option}
              label={option}
              selected={view === option} primary={view === option}
              onPress={() => setView(option)}
            />
          ))}
        </ScrollView>
      </View>
      {view === "찾아보기" && !term && (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: space.md,
              paddingTop: space.sm,
              gap: space.xs,
            }}
          >
            {categories.map((option) => (
              <Button
                key={option}
                label={option}
                selected={category === option} primary={category === option}
                onPress={() => setCategory(option)}
              />
            ))}
          </ScrollView>
        </View>
      )}
      <FoodGrid
        data={matches}
        emptyMessage={emptyMessage}
        favoriteIds={favorites}
        pick={(item) => {
          Keyboard.dismiss();
          setQty(1);
          setFood(item);
        }}
      />
      <View style={[s.row, { paddingHorizontal: space.md, paddingBottom: space.xs }]}>
        {book.days[book.date].items.some((item) => !item.discarded) && (
          <Button wide label="오늘 접시 수정" onPress={() => setPlateOpen(true)} />
        )}
        <Button
          wide
          label="음식 직접 입력"
          onPress={() => {
            Keyboard.dismiss();
            setCustomName("");
            setCustomKcal("");
            setCustomError("");
            setCustomConfirm("");
            setCustomOpen(true);
          }}
        />
      </View>
      {plateOpen && <TodayPlateSheet close={() => setPlateOpen(false)} reducedMotion={book.settings.reduceMotion} />}
      <Sheet
        title={food?.name ?? ""}
        open={!!food}
        close={() => setFood(undefined)}
        reducedMotion={book.settings.reduceMotion}
      >
        {food && (
          <>
            <Text style={s.muted}>{food.unit} 기준 · {food.kcal} kcal</Text>
            <View style={s.spread}>
              <Button
                label="−" hint="양 줄이기" disabled={qty <= 0.5}
                onPress={() => setQty((value) => Math.max(0.5, value - 0.5))}
              />
              <Text style={s.tag}>{food.unit} × {qty}</Text>
              <Button
                label="＋" hint="양 늘리기" disabled={qty >= 5}
                onPress={() => setQty((value) => Math.min(5, value + 0.5))}
              />
            </View>
            <Button
              primary
              label={Math.round(qty * food.kcal) + " kcal 담기"}
              onPress={() => finish(food, qty)}
            />
            <Button
              label={favorites.includes(food.id) ? "즐겨찾기에서 빼기" : "즐겨찾기에 추가"}
              onPress={() =>
                setSettings({
                  favoriteFoodIds: favorites.includes(food.id)
                    ? favorites.filter((id) => id !== food.id)
                    : [food.id, ...favorites],
                })
              }
            />
          </>
        )}
      </Sheet>
      <Sheet
        title="음식 직접 입력"
        open={customOpen}
        close={() => setCustomOpen(false)}
        reducedMotion={book.settings.reduceMotion}
        avoidKeyboard
      >
        <Text style={s.buttonText}>음식 이름</Text>
        <TextInput
          accessibilityLabel="음식 이름"
          placeholder="예: 견과류 한 줌"
          placeholderTextColor={color.muted}
          value={customName}
          onChangeText={(value) => {
            setCustomName(value);
            setCustomError("");
          }}
          maxLength={customFoodNameLimit}
          style={s.input}
        />
        <Text style={s.buttonText}>먹은 양의 칼로리 (kcal)</Text>
        <TextInput
          accessibilityLabel="먹은 양의 칼로리"
          placeholder="예: 150"
          placeholderTextColor={color.muted}
          value={customKcal}
          onChangeText={(value) => {
            setCustomKcal(value);
            setCustomError("");
            setCustomConfirm("");
          }}
          inputMode="numeric"
          style={s.input}
        />
        {!!customError && (
          <Text accessibilityRole="alert" style={{ color: color.accent }}>
            {customError}
          </Text>
        )}
        {!!customConfirm && (
          <Text accessibilityRole="alert" style={{ color: color.accent }}>
            {kcalWarningText(
              kcalWarning(Number(customConfirm)) ?? "low",
              Number(customConfirm),
            )}
          </Text>
        )}
        <Button
          primary
          label={customConfirm ? "그래도 담기" : "저장하고 담기"}
          onPress={saveCustom}
        />
      </Sheet>
    </Page>
  );
}

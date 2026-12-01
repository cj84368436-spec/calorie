// 카테고리별 음식을 고르고 기준량의 배수를 접시에 추가한다.
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { foods, type Food } from "../src/data/foods";
import { usePro } from "../src/store/usePro";
import { quotaReached } from "../src/data/rollover";
import { addFood, useDayLog } from "../src/store/useDayLog";
import { Button, Page, Sheet } from "../src/ui/Controls";
import { FoodGrid } from "../src/ui/FoodGrid";
import { space, styles as s } from "../src/ui/theme";
const categories = ["전체", ...new Set(foods.map((f) => f.cat))];
export default function Add() {
  const book = useDayLog();
  const limited = !usePro().pro && quotaReached(book);
  const [category, select] = useState("전체"),
    [food, pick] = useState<Food>(),
    [qty, amount] = useState(1);
  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>음식 담기</Text>
        <Button label="닫기" onPress={() => router.back()} />
      </View>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ padding: space.md, gap: space.xs }}
        >
          {categories.map((c) => (
            <Button
              key={c}
              label={c}
              primary={c === category}
              onPress={() => select(c)}
            />
          ))}
        </ScrollView>
      </View>
      <FoodGrid
        data={
          category === "전체" ? foods : foods.filter((f) => f.cat === category)
        }
        pick={(f) => {
          amount(1);
          pick(f);
        }}
      />
      <Sheet
        title={food?.name ?? ""}
        open={!!food}
        close={() => pick(undefined)}
      >
        {food && (
          <>
            <Text style={s.muted}>
              {food.unit} 기준 · {food.kcal} kcal
            </Text>
            <View style={s.spread}>
              <Button
                label="−"
                onPress={() => amount(Math.max(0.5, qty - 0.5))}
              />
              <Text style={s.tag}>
                {food.unit.startsWith("1")
                  ? qty + food.unit.slice(1)
                  : food.unit + " × " + qty}
              </Text>
              <Button
                label="＋"
                onPress={() => amount(Math.min(5, qty + 0.5))}
              />
            </View>
            <Button
              primary
              label={
                Math.round(qty * food.kcal) +
                (limited ? " kcal 대기 목록에 담기" : " kcal 담기")
              }
              onPress={() => {
                addFood(food, qty);
                pick(undefined);
                router.back();
              }}
            />
          </>
        )}
      </Sheet>
    </Page>
  );
}

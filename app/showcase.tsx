// 날짜별 완료 카드를 최신순으로 진열하고 버린 음식은 미완 카드로 표시한다.
import { useState } from "react";
import { FlatList, Image, Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { foodById } from "../src/data/foods";
import { useDayLog } from "../src/store/useDayLog";
import { Button, Page } from "../src/ui/Controls";
import { color, size, space, styles as s } from "../src/ui/theme";

export default function Showcase() {
  const book = useDayLog();
  const { width } = useWindowDimensions();
  const [monthly, setMonthly] = useState(true);
  const inPeriod = (date: string) =>
    !monthly || date.slice(0, 7) === book.date.slice(0, 7);
  const completed = book.showcase
    .filter((c) => inPeriod(c.date))
    .slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date) || (b.at ?? 0) - (a.at ?? 0));
  const unfinished = book.unfinished
    .filter((c) => inPeriod(c.date))
    .slice()
    .reverse();
  const rows = [
    ...completed.map((card) => ({ ...card, done: true })),
    ...unfinished.map((i) => ({
      id: i.uid,
      foodId: i.foodId,
      date: i.date,
      done: false,
      kcal: 0,
      blue: false,
      first: false,
    })),
  ];
  const cardWidth = (width - 2 * space.md - 2 * space.xs) / 3;
  const counts = new Map<string, number>();
  completed.forEach((c) =>
    counts.set(c.foodId, (counts.get(c.foodId) ?? 0) + 1),
  );
  const frequent = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, n]) => foodById(id).name + "(" + n + ")")
    .join(" · ");
  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>소각 진열장</Text>
        <Button
          label="닫기"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
        />
      </View>
      <FlatList
        numColumns={3}
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={[s.body, { paddingVertical: space.md }]}
        columnWrapperStyle={{ gap: space.xs }}
        ListHeaderComponent={
          <View style={{ gap: space.sm }}>
            <View style={s.row}>
              {[true, false].map((m) => (
                <Button
                  key={String(m)}
                  primary={monthly === m}
                  label={m ? "이번 달" : "전체 기간"}
                  onPress={() => setMonthly(m)}
                />
              ))}
            </View>
            <Text style={s.head}>
              완료 {completed.length}개 ·{" "}
              {Math.round(
                completed.reduce((n, c) => n + c.kcal, 0),
              ).toLocaleString()}{" "}
              kcal
            </Text>
            {!!frequent && (
              <Text style={s.muted}>자주 태운 음식 · {frequent}</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={s.block}>
            <Text style={s.tag}>아직 재가 없어. 오늘 하나 태워봐</Text>
            <Button
              primary
              label="음식 담기"
              onPress={() => router.replace("/add")}
            />
          </View>
        }
        renderItem={({ item }) => {
          const food = foodById(item.foodId);
          return (
            <View
              style={[
                s.block,
                {
                  width: cardWidth,
                  padding: space.xs,
                  gap: space.tiny,
                  backgroundColor: item.done ? color.surface : color.track,
                  borderColor: item.blue ? color.blue : color.line,
                },
              ]}
            >
              <Image
                source={food.icon}
                resizeMode="contain"
                style={{
                  width: "100%",
                  height: size.cardW * 0.7,
                  opacity: item.done ? 1 : 0.4,
                }}
              />
              <Text style={s.buttonText}>{food.name}</Text>
              <Text style={s.muted}>
                {item.done ? (item.first ? "첫 소각" : "소각 완료") : "미완"}
              </Text>
              <Text style={s.small}>{item.date}</Text>
            </View>
          );
        }}
      />
    </Page>
  );
}

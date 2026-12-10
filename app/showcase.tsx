// 날짜별 완료 카드를 최신순으로 진열하고 버린 음식은 미완 카드로 표시한다.
import { useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { usePro } from "../src/store/usePro";
import { Tag } from "../src/ui/Tag";
import { fatEstimateNotice } from "../src/legal/notices";
import { burnDisplay } from "../src/data/burnDisplay";
import { foodById } from "../src/data/foods";
import { useDayLog } from "../src/store/useDayLog";
import { Button, Page } from "../src/ui/Controls";
import { Mascot } from "../src/ui/Mascot";
import { color, size, space, styles as s } from "../src/ui/theme";

export default function Showcase() {
  const book = useDayLog();
  const { pro } = usePro();
  function openReceipt(date: string) {
    router.push({ pathname: "/receipt", params: { date } });
  }
  const { width } = useWindowDimensions();
  const [monthly, setMonthly] = useState(true);
  const inPeriod = (date: string) =>
    !monthly || date.slice(0, 7) === book.date.slice(0, 7);
  const recent = book.showcase
    .slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date) || (b.at ?? 0) - (a.at ?? 0));
  const lifetimeKcal = book.showcase.reduce((sum, card) => sum + card.kcal, 0);
  const lifetimeBurn = burnDisplay(lifetimeKcal);
  const completed = (pro ? recent : recent.slice(0, 60)).filter((c) =>
    inPeriod(c.date),
  );
  const periodBurn = burnDisplay(completed.reduce((n, c) => n + c.kcal, 0));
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
        <Text style={s.title}>태우기 진열장</Text>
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
            {lifetimeBurn.hasBurn && (
              <Text style={s.head}>누적 태운 열량 {lifetimeBurn.kcalLabel}</Text>
            )}
            {lifetimeBurn.fatLabel && (
              <>
                <View style={{ alignItems: "flex-start" }}>
                  <Tag text={lifetimeBurn.fatLabel} />
                </View>
                <Text style={s.small}>{fatEstimateNotice}</Text>
              </>
            )}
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
            {completed.length > 0 && (
              <Text style={s.head}>
                완료 {completed.length}개
                {periodBurn.hasBurn ? ` · ${periodBurn.kcalLabel}` : ""}
              </Text>
            )}
            {completed[0] && (
              <Button
                label="영수증 만들기"
                onPress={() => openReceipt(completed[0].date)}
              />
            )}
            {!pro && recent.length > 60 && (
              <Button
                label="진열장 전체 열기 · Pro"
                onPress={() => router.push("/paywall")}
              />
            )}
            {!!frequent && (
              <Text style={s.muted}>자주 태운 음식 · {frequent}</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={s.block}>
            <Mascot name="pizza" size={132} style={{ alignSelf: "center" }} />
            <Text style={s.tag}>
              아직 완료한 음식이 없어요. 첫 음식을 담아 보세요.
            </Text>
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
            <Pressable
              disabled={!item.done}
              accessibilityRole="button"
              accessibilityLabel={food.name + " · " + item.date + " 영수증"}
              onPress={() => openReceipt(item.date)}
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
                {item.done
                  ? item.first
                    ? "첫 태우기"
                    : "태우기 완료"
                  : "미완"}
              </Text>
              <Text style={s.small}>{item.date}</Text>
            </Pressable>
          );
        }}
      />
    </Page>
  );
}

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
import { plateState, plateStateLine } from "../src/data/plateState";
import { activityStory, barRatio, weekStepsLabel } from "../src/data/weekly";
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
  // 오늘 접시 상태와 최근 7일 기록을 본문과 같은 계산으로 보여 준다.
  const plate = plateState(book.days[book.date], book.showcase);
  const totals = activityStory(book, 7);
  const week = totals.rows;
  const weekBurn = burnDisplay(totals.burn);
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
              {completed.length > 0 && <View style={{gap:8}}>
                <Text style={s.buttonText}>{monthly ? "이번 달" : "전체"} · {counts.size}종을 비웠어요</Text>
                <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>
                  {[...counts].slice(0,8).map(([id,n])=><View key={id} style={{alignItems:"center",width:64}}>
                    <Image source={foodById(id).icon} resizeMode="contain" style={{width:48,height:48}}/>
                    <Text style={s.small} numberOfLines={1}>{foodById(id).name}</Text>
                    <Text style={s.buttonText}>×{n}</Text>
                  </View>)}
                </View>
              </View>}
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
            {plate.state !== "empty" && (
              <View style={{ gap: space.tiny }}>
                <Text style={s.tag}>
                  {plate.state === "done" ? "오늘 접시 완료" : "오늘 접시 태우는 중"}
                  {` · ${plate.percent}%`}
                </Text>
                <Text style={s.small}>
                  {plateStateLine(plate)}
                  {plate.cardKcal > 0
                    ? ` · 진열장 ${burnDisplay(plate.cardKcal).kcalLabel}`
                    : ""}
                </Text>
              </View>
            )}
            <View style={[s.block, { gap: space.xs }]}>
              <Text style={s.head}>최근 7일</Text>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-end",
                  gap: space.tiny,
                  height: 64,
                }}
              >
                {week.map((row) => (
                  <View
                    key={row.date}
                    style={{ flex: 1, alignItems: "center", gap: space.tiny }}
                    accessibilityLabel={`${row.date} ${row.burn}킬로칼로리`}
                  >
                    <View
                      style={{
                        width: "100%",
                        height: 42,
                        borderRadius: space.tiny,
                        backgroundColor: color.track,
                        justifyContent: "flex-end",
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          width: "100%",
                          height: 42 * barRatio(row.burn, totals.best),
                          backgroundColor:
                            row.date === book.date ? color.accent : color.pale,
                        }}
                      />
                    </View>
                    <Text style={s.small}>{row.weekday}</Text>
                  </View>
                ))}
              </View>
              <Text style={s.muted}>
                태운 열량 {weekBurn.hasBurn ? weekBurn.kcalLabel : "0 kcal"} ·{" "}
                {week.some(r=>book.days[r.date]?.healthArchived) ? "남은 걸음 기록 "+weekStepsLabel(totals.steps) : weekStepsLabel(totals.steps)} · 완료 {totals.done}개
              </Text>
              <Text style={s.small}>
                {totals.days > 0
                  ? `기록한 ${totals.days}일 평균 ${burnDisplay(totals.average).kcalLabel}`
                  : "걸음이나 음식을 기록하면 여기에 쌓여요."}
              </Text>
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

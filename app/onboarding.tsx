// 음식 한 개로 1.8초간 40%를 시연한 뒤 오늘 접시를 시작한다.
import { useEffect, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { foods, type Food } from "../src/data/foods";
import { addFood, setSettings } from "../src/store/useDayLog";
import { BurnStage } from "../src/burn/BurnStage";
import { FoodGrid } from "../src/ui/FoodGrid";
import { Button, Page } from "../src/ui/Controls";
import { Mascot } from "../src/ui/Mascot";
import { Gauge } from "../src/ui/Gauge";
import { onboardingDemoNotice, safetyNotice } from "../src/legal/notices";
import { useStageVisible } from "../src/ui/useStageVisible";
import { size, space, styles as s } from "../src/ui/theme";
export default function Onboarding() {
  const [all, showAll] = useState(false),
    [food, pick] = useState<Food>(),
    [play, start] = useState(false),
    [ended, end] = useState(false);
  const { width, height } = useWindowDimensions(),
    { visible, quiet } = useStageVisible();
  useEffect(() => {
    if (!food || !visible) return;
    const a = setTimeout(() => start(true), 120),
      b = setTimeout(() => end(true), 1920);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [food, visible]);
  function finish() {
    if (food) addFood(food, 1, true);
    else setSettings({ onboarded: true });
    router.replace("/");
  }
  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.head}>칼로리</Text>
        <Button
          label="나중에 하기"
          onPress={() => {
            setSettings({ onboarded: true });
            router.replace("/");
          }}
        />
      </View>
      <View
        style={[
          s.body,
          {
            paddingVertical: space.lg,
            flexDirection: "row",
            alignItems: "center",
            gap: space.md,
          },
        ]}
      >
        <View style={{ flex: 1, gap: space.tiny }}>
          <Text style={s.title}>
            {food ? "오늘의 첫 소각" : "오늘 뭐 먹었어?"}
          </Text>
          <Text style={s.muted}>
            {food ? onboardingDemoNotice : "먹은 거 하나 골라봐."}
          </Text>
        </View>
        {!food && <Mascot name="burger" size={84} />}
      </View>
      {food ? (
        <View style={s.body}>
          {visible && (
            <BurnStage
              food={food}
              progress={play ? 0.4 : 0}
              state="slow"
              duration={1800}
              reduced={quiet}
              width={width - 2 * space.md}
              height={height * size.stageRatio}
              label={food.name + " 소각 시연"}
            />
          )}
          <Gauge
            percent={play ? 40 : 0}
            duration={visible && !quiet ? 1800 : 0}
          />
          {ended && (
            <>
              <Text style={s.tag}>40% 소각</Text>
              <Button primary label="계속 굽기" onPress={finish} />
            </>
          )}
        </View>
      ) : (
        <>
          <FoodGrid data={all ? foods : foods.slice(0, 12)} pick={pick} />
          {!all && (
            <View style={s.body}>
              <Button label="더 보기" onPress={() => showAll(true)} />
            </View>
          )}
        </>
      )}
      <View style={[s.body, { paddingBottom: space.lg }]}>
        <Text style={s.small}>{safetyNotice}</Text>
      </View>
    </Page>
  );
}

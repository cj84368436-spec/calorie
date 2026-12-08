// 화면의 선택·확인·취소 버튼부터 실제 DayLog와 진열장 변경까지 검증한다.
import assert from "node:assert/strict";
import { beforeEach, test, type TestContext } from "node:test";
import { createElement, act, type ComponentType, type ReactNode } from "react";
import { create, type ReactTestRenderer } from "react-test-renderer";
import { emptyBook, type Book } from "./rollover";
import type { HealthStatus } from "../health/types";
import { mockModule } from "./testSupport/mockModule";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, __DEV__: false });
let saved: Book;
let status: HealthStatus;
let requests = 0;
let sensorSteps = 0;
let route = "";
const stub = (id: string, value: unknown) =>
  mockModule(require.resolve(id), value);
stub("react-native", {
  View: "View",
  Text: "Text",
  ScrollView: "ScrollView",
  Pressable: "Pressable",
  TextInput: "TextInput",
  StyleSheet: { create: (value: unknown) => value },
  Platform: { select: () => undefined },
  Keyboard: { dismiss() {} },
  useWindowDimensions: () => ({ width: 375, height: 667 }),
});
stub("expo-router", {
  router: {
    replace: (value: string) => {
      route = value;
    },
  },
});
stub("expo-haptics", {
  NotificationFeedbackType: { Success: "success" },
  notificationAsync: async () => {},
});
stub("expo-audio", { useAudioPlayer: () => ({}) });
stub("lucide-react-native", {
  Flame: "Flame",
  Layers: "Layers",
  Settings2: "Settings",
});
stub("../ui/Controls", {
  Page: "Page",
  Button: "Button",
  Sheet: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? children : null,
});
stub("../ui/Gauge", { Gauge: "Gauge" });
stub("../burn/BurnStage", { BurnStage: "BurnStage" });
stub("../ui/FoodGrid", { FoodGrid: "Grid" });
stub("../ui/useStageVisible", {
  useStageVisible: () => ({ visible: true, quiet: true }),
});
stub("../ui/Mascot", { Mascot: "Mascot" });
stub("../widgets", { publishWidget: async () => {} });
stub("../notifications/local", { syncNotifications: async () => {} });
stub("../billing", {
  getAccess: () => ({}),
  initBilling: async () => {},
  subscribeBilling() {},
});
stub("../health", {
  getHealthStatus: async () => status,
  requestHealthPermission: async () => {
    requests++;
    return status;
  },
  readHealth: async () => ({
    steps: sensorSteps,
    cadence: 0,
    runningSteps: 0,
    changedAt: 0,
  }),
});
stub("../store/storage", {
  load: async () => emptyBook(),
  save: async (next: Book) => {
    saved = next;
  },
});
require.extensions[".png"] = (asset) => {
  asset.exports = 1;
};
require.extensions[".wav"] = (asset) => {
  asset.exports = 1;
};

const store =
  require("../store/useDayLog") as typeof import("../store/useDayLog");
const { starterFoods } = require("./foods") as typeof import("./foods");
const Onboarding = require("../../app/onboarding").default;
const Home = require("../../app/(tabs)/index").default;

beforeEach(async () => {
  await store.restore();
  store.eraseRecords();
  requests = sensorSteps = 0;
  route = "";
  status = "permission";
});

const day = () => saved.days[saved.date];

async function screen(t: TestContext, component: ComponentType) {
  let ui!: ReactTestRenderer;
  await act(async () => {
    ui = create(createElement(component));
  });
  t.after(() => act(() => ui.unmount()));
  return {
    ui,
    press: (label: string) =>
      act(async () => ui.root.findByProps({ label }).props.onPress()),
    pick: () =>
      act(() =>
        ui.root
          .findByProps({ data: starterFoods })
          .props.pick(starterFoods.find((food) => food.id === "pizza")),
      ),
    enter: (value: string) =>
      act(() =>
        ui.root
          .findByProps({ accessibilityLabel: "오늘 걸음 수" })
          .props.onChangeText(value),
      ),
  };
}

test("음식 선택·다시 고르기는 권한과 기록을 건드리지 않고, 거부 후 수동 걸음으로 첫 도장을 만든다", async (t) => {
  const flow = await screen(t, Onboarding);
  const initial = saved;
  await flow.pick();
  await flow.press("음식 다시 고르기");
  await flow.pick();
  assert.equal(flow.ui.root.findByProps({ entry: "drop" }).props.progress, 0.4);
  assert.equal(requests, 0);
  assert.equal(saved, initial);
  await flow.press("건강 앱 연결");
  assert.equal(requests, 1);
  assert.equal(day().items.length, 0);
  assert.equal(saved.showcase.length, 0);
  await flow.enter("7600");
  await flow.press("입력한 걸음으로 첫 접시 시작하기");
  assert.equal(route, "/");
  assert.equal(day().steps, 0);
  assert.equal(day().manualSteps, 7600);
  assert.equal(saved.settings.hasEnteredSteps, true);
  assert.equal(day().percent, 100);
  assert.equal(saved.showcase.length, 1);
  assert.equal(day().completionUid, saved.showcase[0].id);
});

for (const choice of ["manual", "unavailable", "unknown", "ready"] as const) {
  test(`${choice} 경로에서 예시 40%가 남지 않고 0보로 시작한다`, async (t) => {
    const flow = await screen(t, Onboarding);
    await flow.pick();
    if (choice !== "manual") status = choice;
    if (choice !== "manual") await flow.press("건강 앱 연결");
    await flow.press("현재 0보로 첫 접시 시작하기");
    assert.equal(requests, choice === "manual" ? 0 : 1);
    assert.equal(route, "/");
    assert.equal(day().percent, 0);
    assert.equal(day().manualSteps, undefined);
    assert.equal(saved.showcase.length, 0);
  });
}

test("예시 접시에서 건강 앱 연결을 건너뛰고 같은 화면에 걸음을 입력해 시작한다", async (t) => {
  const flow = await screen(t, Onboarding);
  await flow.pick();
  assert.ok(flow.ui.root.findByProps({ label: "건강 앱 연결" }));
  await flow.enter("7600");
  assert.equal(day().manualSteps, undefined);
  await flow.press("입력한 걸음으로 첫 접시 시작하기");
  assert.equal(requests, 0);
  assert.equal(day().manualSteps, 7600);
  assert.equal(saved.showcase.length, 1);
});

test("건강 앱 연결 뒤 실제 걸음이 첫 접시에 적용된다", async (t) => {
  status = "ready";
  sensorSteps = 7600;
  const flow = await screen(t, Onboarding);
  await flow.pick();
  await flow.press("건강 앱 연결");
  await flow.press("현재 7,600보로 첫 접시 시작하기");
  assert.equal(day().steps, 7600);
  assert.equal(day().manualSteps, undefined);
  assert.equal(saved.showcase.length, 1);
});

test("홈에서 정정한 최근 분량을 한 번에 재담고 그 항목만 되돌린다", async (t) => {
  store.setSettings({ onboarded: true });
  const flow = await screen(t, Home);
  assert.equal(
    flow.ui.root.findAllByProps({ label: "지난번과 같게 담기" }).length,
    0,
  );
  await flow.press("걸음 직접 입력");
  await flow.enter("5000");
  await flow.press("걸음 수 저장");
  await act(() => store.addFood(starterFoods[0], 2));
  const original = day().items[0].uid;
  await act(() => store.correctFood(original, 35));
  await flow.press("지난번과 같게 담기");
  const copy = day().items[1];
  assert.notEqual(copy.uid, original);
  assert.equal(copy.foodId, starterFoods[0].id);
  assert.equal(copy.qty, 2);
  assert.equal(copy.original, 35);
  assert.equal(saved.showcase.length, 2);
  await flow.press("걸음 직접 입력");
  assert.equal(
    flow.ui.root.findByProps({ accessibilityLabel: "오늘 걸음 수" }).props
      .value,
    "5000",
  );
  await flow.enter("5100");
  await flow.press("걸음 수 저장");
  const undo = () =>
    flow.ui.root.findByProps({ children: "되돌리기" }).parent!.props.onPress();
  await act(undo);
  assert.deepEqual(
    day().items.map((i) => i.uid),
    [original],
  );
  assert.equal(day().manualSteps, 5100);
  assert.deepEqual(saved.completedUids[saved.date], [original]);
  assert.deepEqual(
    saved.showcase.map((c) => c.id),
    [original],
  );
  assert.equal(day().completionUid, original);
  assert.deepEqual(saved.unfinished, []);

  assert.equal(flow.ui.root.findAllByProps({ label: "산책 · 10분" }).length, 0);
  await flow.press("활동 추가");
  await flow.press("산책 · 10분");
  assert.equal(day().workouts.length, 0);
  await flow.press("10분");
  assert.equal(day().workouts.length, 1);
  await act(undo);
  assert.equal(day().workouts.length, 0);
});

test("홈에서 전체 접시와 앞 음식의 진행률을 분리하고 완료된 음식은 다음 음식으로 바뀐다", async (t) => {
  store.setSettings({ onboarded: true, reduceMotion: true });
  const pizza = starterFoods.find((food) => food.id === "pizza")!;
  const second = starterFoods.find((food) => food.id !== pizza.id)!;
  await act(() => { store.addFood(second, 1); store.addFood(pizza, 1); });
  const pizzaUid = day().items.find((item) => item.foodId === pizza.id)!.uid;
  await act(() => store.choose(pizzaUid));
  const flow = await screen(t, Home);
  const stage = () => flow.ui.root.findByType("BurnStage" as never).props;
  assert.equal(stage().food.name, pizza.name);
  assert.equal(stage().progress, 0);
  assert.match(JSON.stringify(flow.ui.toJSON()), /아직 활동 기록이 없어요/);

  await act(() => store.setManualSteps(3800));
  const overall = flow.ui.root.findByType("Gauge" as never).props.percent;
  assert.ok(stage().progress > .49 && stage().progress < .51);
  assert.ok(overall < 50);
  assert.doesNotMatch(JSON.stringify(flow.ui.toJSON()), /체지방|보 남음/);
  assert.match(stage().label, /태우기 50%/);

  await act(async () => {
    store.setManualSteps(7600);
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  // Wait for the passive effect's next-tick swap (reduced motion skips the cinematic hold).
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
  assert.equal(stage().food.name, second.name);
  assert.equal(day().items.find((item) => item.uid === pizzaUid)!.burned, pizza.kcal);
  await act(() => store.setManualSteps(40000));
  assert.match(JSON.stringify(flow.ui.toJSON()), /오늘 접시 완료!/);
});

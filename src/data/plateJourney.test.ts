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
  Image: "Image",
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
const billingState = { pro: false };
stub("../billing", {
  getAccess: () => billingState,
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
const { flameState } =
  require("../health/cadence") as typeof import("../health/cadence");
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

test("걸음을 직접 입력하면 방금 걸은 것으로 보고 불꽃이 타오른다", async () => {
  const now = Date.now();
  assert.equal(
    flameState(0, day().cadence, day().changedAt, 0, now, day().blueAt),
    "idle",
  );
  await act(async () => store.setManualSteps(6000));
  assert.equal(day().manualSteps, 6000);
  assert.ok(day().changedAt > 0, "직접 입력하면 changedAt이 채워진다");
  assert.equal(
    flameState(0, day().cadence, day().changedAt, 0, Date.now(), day().blueAt),
    "slow",
  );
  // 줄여 입력하는 것은 새 활동이 아니므로 불꽃 시간을 연장하지 않는다.
  const kept = day().changedAt;
  await act(async () => store.setManualSteps(5000));
  assert.equal(day().changedAt, kept);
});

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

test("전날 접시가 없으면 '지난번과 같게 담기'를 감춘다", async (t) => {
  store.setSettings({ onboarded: true });
  const flow = await screen(t, Home);
  assert.equal(
    flow.ui.root.findAllByProps({ label: "지난번과 같게 담기" }).length,
    0,
  );
});

test("담은 음식·뺀 음식·운동은 5초 되돌리기로 되살리고 걸음 기록은 그대로 둔다", async (t) => {
  store.setSettings({ onboarded: true });
  const flow = await screen(t, Home);
  await flow.press("걸음 입력");
  await flow.enter("5000");
  await flow.press("걸음 수 저장");
  const undo = () =>
    flow.ui.root.findByProps({ children: "되돌리기" }).parent!.props.onPress();
  // 담기 직후 되돌리면 접시가 비고 진열장도 비워진다.
  await act(() => store.addFood(starterFoods[0], 2));
  assert.equal(day().items.length, 1);
  assert.ok(store.getUndo());
  await act(undo);
  assert.deepEqual(day().items, []);
  assert.equal(saved.showcase.length, 0);
  assert.equal(day().manualSteps, 5000);

  await act(() => store.addFood(starterFoods[0], 2));
  const original = day().items[0].uid;
  await act(() => store.correctFood(original, 35));
  assert.equal(day().items.length, 1);
  assert.equal(day().items[0].original, 35);
  assert.equal(saved.showcase.length, 1);

  // 접시에서 빼도 5초 동안은 되살릴 수 있다.
  await act(() => store.correctFood(original, null));
  assert.deepEqual(day().items, []);
  const removed = store.getUndo();
  assert.ok(removed && removed.action === "remove");
  const left = removed!.expiresAt - Date.now();
  assert.ok(left >= 4900 && left <= 5000, `되돌리기 창 ${left}ms`);
  await act(undo);
  assert.deepEqual(
    day().items.map((item) => [item.uid, item.original]),
    [[original, 35]],
  );
  assert.equal(day().manualSteps, 5000);
  assert.deepEqual(saved.showcase.map((c) => c.id), [original]);

  await flow.press("걸음 입력");
  assert.equal(
    flow.ui.root.findByProps({ accessibilityLabel: "오늘 걸음 수" }).props
      .value,
    "5000",
  );
  await flow.enter("5100");
  await flow.press("걸음 수 저장");
  assert.equal(day().manualSteps, 5100);
  assert.deepEqual(
    day().items.map((i) => i.uid),
    [original],
  );
  assert.deepEqual(saved.completedUids[saved.date], [original]);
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

test("접시 완료 직후와 재진입 때 걸음 입력 버튼은 같은 위치에서 걸음 수정을 연다", async (t) => {
  store.setSettings({ onboarded: true });
  await act(() => store.addFood(starterFoods[0], 1));
  const flow = await screen(t, Home);
  const order = () => flow.ui.root.findAll(node =>
    ["걸음 입력","＋ 음식 담기"].includes(node.props.label)
  ).map(node => node.props.label);
  assert.deepEqual(order(), ["걸음 입력","＋ 음식 담기"]);
  await act(() => store.setManualSteps(90000));
  assert.ok(day().completionUid);
  assert.deepEqual(order(), ["걸음 입력","＋ 음식 담기"]);
  const restored = await screen(t, Home);
  assert.ok(restored.ui.root.findByProps({label:"영수증"}));
  await restored.press("걸음 입력");
  await restored.enter("100");
  await restored.press("걸음 수 저장");
  assert.equal(day().manualSteps,100);
  assert.equal(day().completionUid,undefined);
});

for (const pro of [false, true]) {
  test(`첫 위젯은 직접 열고 닫으며 구독 중에는 결제를 권하지 않는다 (Pro=${pro})`, async (t) => {
    const { FirstWidget } = require("../ui/FirstWidget");
    billingState.pro = pro;
    t.after(() => { billingState.pro = false; });
    await act(() => store.addFood(starterFoods[0], 1));
    await act(() => store.setManualSteps(90000));
    const flow = await screen(t, () => createElement(FirstWidget, { reduced: true }));
    const offers = () => flow.ui.root.findAllByProps({ label: "Pro 혜택과 구독료 보기" });
    assert.equal(offers().length, 0);
    await act(() => flow.ui.root.findByProps({ children: "내 접시로 위젯 미리보기 ›" }).parent!.props.onPress());
    assert.equal(offers().length, pro ? 0 : 1);
    assert.ok(!saved.settings.widgetPromptSeen);
    await flow.press("접시로 돌아가기");
    assert.equal(saved.settings.widgetPromptSeen, true);
    assert.equal(offers().length, 0);
  });
}

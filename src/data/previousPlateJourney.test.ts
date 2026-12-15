// 전날 접시가 있을 때 홈의 '지난번과 같게 담기'가 그 접시를 통째로 담고 되돌릴 수 있는지 검증한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, act, type ReactNode } from "react";
import { create, type ReactTestRenderer } from "react-test-renderer";
import { dateKey, yesterdayKey, type Book, type DayLog, type Item } from "./rollover";
import { mockModule } from "./testSupport/mockModule";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, __DEV__: false });
const today = dateKey();
const yesterday = yesterdayKey(new Date());
let stored: Book;
let saved: Book;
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
  useWindowDimensions: () => ({ width: 390, height: 844 }),
});
stub("expo-router", {
  router: { replace() {}, push() {}, back() {} },
  Redirect: "Redirect",
});
stub("expo-haptics", {
  NotificationFeedbackType: { Success: "success" },
  notificationAsync: async () => {},
  impactAsync: async () => {},
  ImpactFeedbackStyle: { Light: "light" },
});
stub("expo-audio", { useAudioPlayer: () => ({}) });
stub("lucide-react-native", {
  Flame: "Flame",
  ChevronDown: "ChevronDown",
  ChevronUp: "ChevronUp",
  Footprints: "Footprints",
  Trophy: "Trophy",
  Activity: "Activity",
  Plus: "Plus",
  Layers: "Layers",
  Settings2: "Settings",
  Trash2: "Trash2",
  X: "X",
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
  getHealthStatus: async () => "unavailable",
  readHealth: async () => ({}),
});
stub("../store/storage", {
  load: async () => stored,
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

function item(
  uid: string,
  foodId: string,
  qty: number,
  kcal: number,
  days = 0,
): Item {
  return {
    uid,
    foodId,
    qty,
    original: kcal,
    kcal,
    burned: 0,
    addedAt: Number(uid.replace(/\D/g, "")) || 1,
    days,
  };
}
function day(date: string, items: Item[]): DayLog {
  return {
    date,
    items,
    steps: 0,
    runningSteps: 0,
    cadence: 0,
    changedAt: 0,
    workouts: [],
    carried: false,
    burnKcal: 0,
    percent: 0,
  };
}

test("전날 접시 두 개를 담고, 되돌리면 담기 전 접시로 돌아간다", async () => {
  stored = {
    date: today,
    days: {
      [yesterday]: day(yesterday, [
        // 어제 접시는 이미 다 태워 오늘로 넘어오는 잔량이 없다.
        { ...item("y1", "malatang", 1, 1250), burned: 1250 },
        { ...item("y2", "tteokbokki", 2, 760), burned: 760 },
      ]),
      [today]: day(today, [item("t1", "pizza", 1, 640)]),
    },
    completedUids: {},
    showcase: [],
    unfinished: [],
    lastMinutes: { walk: 10, run: 5, strength: 10, stairs: 5 },
    settings: {
      notifications: {},
      weight: 65,
      demo: false,
      reduceMotion: false,
      sound: false,
      onboarded: true,
    } as Book["settings"],
  };
  const store =
    require("../store/useDayLog") as typeof import("../store/useDayLog");
  const Home = require("../../app/(tabs)/index").default;
  await store.restore();
  let ui!: ReactTestRenderer;
  await act(async () => {
    ui = create(createElement(Home));
  });
  const press = (label: string) =>
    act(async () => ui.root.findByProps({ label }).props.onPress());

  assert.equal(
    ui.root.findAllByProps({ label: "지난번과 같게 담기" }).length,
    1,
    "전날 접시가 있으면 버튼이 보인다",
  );
  await press("지난번과 같게 담기");
  const items = saved.days[today].items;
  assert.deepEqual(
    items.map((entry) => [entry.foodId, entry.qty, entry.original]),
    [
      ["pizza", 1, 640],
      ["malatang", 1, 1250],
      ["tteokbokki", 2, 760],
    ],
  );
  assert.equal(store.getUndo()?.label, "마라탕 외 1개 담았어요");

  await act(async () =>
    ui.root.findByProps({ children: "되돌리기" }).parent!.props.onPress(),
  );
  assert.deepEqual(
    saved.days[today].items.map((entry) => entry.foodId),
    ["pizza"],
  );
  assert.equal(store.getUndo(), undefined);
  await act(() => ui.unmount());
});

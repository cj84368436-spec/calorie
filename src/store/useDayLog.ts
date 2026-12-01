// 일일 활동과 설정 변경을 구독하고 로컬 스냅샷을 갱신한다.
import { useSyncExternalStore } from "react";
import { Alert, Platform } from "react-native";
import {
  advance,
  emptyBook,
  settle,
  type Book,
  type DayLog,
  type Settings,
} from "../data/rollover";
import { kcalPerMinute } from "../data/calc";
import type { Workout } from "../data/met";
import type { Food } from "../data/foods";
import { healthSource as ios } from "../health/healthkit";
import { healthSource as android } from "../health/healthconnect";
import { load, save } from "./storage";

let book = emptyBook();
let ready = false;
const listeners = new Set<() => void>();
function commit(next: Book) {
  if (next === book) return;
  book = next;
  listeners.forEach((fn) => fn());
  void save(book).catch(() =>
    Alert.alert("저장 공간을 확인해 줘", "기록을 다시 저장할게.", [
      { text: "다시 저장", onPress: () => commit({ ...book }) },
    ]),
  );
}
export async function restore() {
  if (ready) return;
  const saved = await load();
  ready = true;
  commit(advance(saved, new Date(), true));
}
export function eraseRecords() {
  commit(advance(emptyBook(), new Date(), true));
}
export function tick() {
  if (ready) commit(advance(book, new Date()));
}
export async function pollSteps() {
  tick();
  const day = book.days[book.date];
  const value = await (Platform.OS === "ios" ? ios : android).readToday(day);
  if (
    book.days[book.date] === day &&
    (value.steps !== day.steps || value.cadence !== day.cadence)
  ) {
    editDay((d) => ({ ...d, ...value }));
  }
}
function editDay(fn: (d: DayLog) => DayLog, change: Partial<Book> = {}) {
  tick();
  const next = { ...book, ...change };
  commit({
    ...next,
    days: {
      ...next.days,
      [next.date]: settle(fn(next.days[next.date]), next.settings.weight),
    },
  });
}
export function setSettings(patch: Partial<Settings>) {
  editDay((d) => d, { settings: { ...book.settings, ...patch } });
}
export function addFood(food: Food, qty: number, onboarding = false) {
  const at = Date.now();
  editDay(
    (d) => ({
      ...d,
      items: [
        ...d.items,
        {
          uid: at + "-" + Math.random().toString(36).slice(2),
          foodId: food.id,
          qty,
          original: food.kcal * qty,
          kcal: food.kcal * qty,
          burned: 0,
          addedAt: at,
          days: 0,
        },
      ],
    }),
    onboarding ? { settings: { ...book.settings, onboarded: true } } : {},
  );
}
export function inject(steps: number, cadence: number) {
  if (!book.settings.demo || !Number.isSafeInteger(steps) || steps < 0) return;
  editDay((d) => {
    const runningSteps = Math.min(
      steps,
      d.runningSteps + (cadence >= 150 ? Math.max(0, steps - d.steps) : 0),
    );
    return {
      ...d,
      steps,
      cadence,
      runningSteps,
      changedAt: steps > d.steps ? Date.now() : d.changedAt,
    };
  });
}
export function workout(type: Workout, min: number) {
  tick();
  if (
    book.days[book.date].workouts.reduce((n, w) => n + w.min, 0) + min >
    180
  ) {
    Alert.alert("오늘 운동은 180분까지");
    return;
  }
  editDay(
    (d) => ({
      ...d,
      workouts: [
        ...d.workouts,
        {
          type,
          min,
          kcal: kcalPerMinute(type, book.settings.weight) * min,
          at: Date.now(),
        },
      ],
    }),
    { lastMinutes: { ...book.lastMinutes, [type]: min } },
  );
}
export function choose(uid: string) {
  editDay((d) => ({ ...d, selected: uid }));
}
export function discard(uid: string) {
  tick();
  const item = book.days[book.date].items.find(
    (i) => i.uid === uid && i.days >= 3 && !i.discarded,
  );
  if (item)
    editDay(
      (d) => ({
        ...d,
        items: d.items.map((i) =>
          i.uid === uid ? { ...i, discarded: true } : i,
        ),
      }),
      {
        unfinished: [
          ...book.unfinished,
          { uid, foodId: item.foodId, date: book.date },
        ],
      },
    );
}
export function useDayLog() {
  return useSyncExternalStore(subscribe, () => book);
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

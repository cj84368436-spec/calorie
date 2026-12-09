// 일일 활동과 설정 변경을 구독하고 로컬 스냅샷을 갱신한다.
import { useSyncExternalStore } from "react";
import * as Haptics from "expo-haptics";
import { Alert } from "react-native";
import {
  advance,
  dateKey,
  yesterdayKey,
  emptyBook,
  updateDay,
  discardItem,
  correctPlateEntry,
  removeWorkout,
  type Book,
  type DayLog,
  type Settings,
} from "../data/rollover";
import { kcalPerMinute } from "../data/calc";
import type { Workout } from "../data/met";
import { lastServing, type Food } from "../data/foods";
import { addServing } from "../data/servings";
import { correctRecentCadence, reconcileYesterday } from "../health/history";
import type { StepSnapshot } from "../health/types";
import { readHealth } from "../health";
import { getAccess, initBilling, subscribeBilling } from "../billing";
import { publishWidget } from "../widgets";
import { syncNotifications } from "../notifications/local";
import { demoBook, demoBookFor } from "./demo";
import { load, save } from "./storage";

let book = emptyBook();
let ready = false;
let realBeforeDemo: Book | undefined;
// 실수로 담거나 기록한 항목이 알림으로 전달되기 전에 취소할 시간을 둔다.
let undoable:
  | { kind: "food" | "workout"; id: string; before: DayLog }
  | undefined;
let undoTimer: ReturnType<typeof setTimeout> | undefined;

export function refreshSurfaces() {
  if (!ready) return;
  // 위젯에는 실기록만 게시하고 데모 중에는 알림 예약을 중지한다.
  const tasks = [
    publishWidget(
      realBeforeDemo ?? book,
      getAccess().pro,
      getAccess().proExpiresAt,
    ),
  ];
  if (!undoable) tasks.push(syncNotifications(book));
  void Promise.allSettled(tasks).then((results) => {
    if (__DEV__ && results.some((r) => r.status === "rejected"))
      console.warn("위젯 또는 알림 갱신 실패");
  });
}
const listeners = new Set<() => void>();
function commit(next: Book, feedback = true) {
  if (next === book) return;
  if (next.date !== book.date || next.settings.demo !== book.settings.demo) {
    undoable = undefined;
    clearTimeout(undoTimer);
  }
  const completed = next.days[next.date].completionUid;
  const shouldVibrate =
    feedback && completed && completed !== book.days[next.date]?.completionUid;
  book = next;
  if (shouldVibrate)
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined);
  listeners.forEach((fn) => fn());
  if (realBeforeDemo) return;
  refreshSurfaces();
  void save(book).catch(() =>
    Alert.alert("저장 공간을 확인해 주세요", "기록을 다시 저장할게요.", [
      { text: "다시 저장", onPress: () => commit({ ...book }) },
    ]),
  );
}
let restoring: Promise<void> | undefined;
export function restore(): Promise<void> {
  if (ready) return Promise.resolve();
  restoring ??= bootstrap().finally(() => {
    restoring = undefined;
  });
  return restoring;
}
async function bootstrap() {
  let saved = await load();
  void initBilling().catch(() => undefined);
  // 이전 버전에서 저장된 디버그 플래그로 실데이터를 계속 덮어쓰지 않는다.
  saved = { ...saved, settings: { ...saved.settings, demo: false } };
  const now = new Date();
  saved = correctRecentCadence(saved, now);
  if (saved.settings.healthEnabled && saved.date === yesterdayKey(now)) {
    const day = saved.days[saved.date];
    const snapshot = await readHealth(day, saved.settings.weight);
    saved = updateDay(saved, { ...day, ...snapshot }, now.getTime());
  }
  // 기존 무료 한도에 묶인 당일 걸음도 새 정책으로 즉시 배분한다.
  if (saved.date === dateKey(now))
    saved = updateDay(saved, saved.days[saved.date], now.getTime());
  ready = true;
  commit(advance(saved, now, true), false);
  let lastPro = getAccess().pro;
  let lastExpiry = getAccess().proExpiresAt;
  subscribeBilling(() => {
    const pro = getAccess().pro;
    if (pro !== lastPro || lastExpiry !== getAccess().proExpiresAt)
      refreshSurfaces();
    lastPro = pro;
    lastExpiry = getAccess().proExpiresAt;
  });
}
export function eraseRecords() {
  if (realBeforeDemo) return;
  commit(advance(emptyBook(), new Date(), true));
}
export function tick() {
  if (!ready) return;
  // 데모는 실제 기록을 이월하지 않고 그날의 샘플로 다시 시작한다.
  if (realBeforeDemo) {
    commit(demoBookFor(book), false);
    return;
  }
  commit(advance(book, new Date(), false));
}
function activityChanged(day: DayLog, value: StepSnapshot) {
  return (Object.keys(value) as (keyof StepSnapshot)[]).some(
    (key) => JSON.stringify(value[key]) !== JSON.stringify(day[key]),
  );
}
export async function pollSteps(includeYesterday = false) {
  if (!ready || realBeforeDemo) return;
  if (!book.settings.healthEnabled) {
    tick();
    return;
  }
  if (book.date < yesterdayKey(new Date())) tick();
  const day = book.days[book.date];
  if (includeYesterday && day.date === dateKey()) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const prior = book.days[dateKey(yesterday)];
    if (prior) {
      const previous = await readHealth(prior, book.settings.weight);
      if (
        !realBeforeDemo &&
        book.settings.healthEnabled &&
        book.date === day.date &&
        book.days[prior.date] === prior &&
        activityChanged(prior, previous)
      ) {
        commit(reconcileYesterday(book, prior, previous, Date.now()), false);
      }
    }
  }
  const active = book.days[book.date];
  if (realBeforeDemo || !book.settings.healthEnabled) return;
  const value = await readHealth(active, book.settings.weight);
  if (
    !realBeforeDemo &&
    book.settings.healthEnabled &&
    book.days[book.date] === active
  ) {
    if (activityChanged(active, value))
      commit(updateDay(book, { ...active, ...value }, Date.now()));
  }
  const closedDate = day.date;
  tick();
  if (
    book.date !== closedDate &&
    book.settings.healthEnabled &&
    !realBeforeDemo
  )
    await pollSteps();
}
export function setDemo(enabled: boolean) {
  if ((enabled && !__DEV__) || enabled === !!realBeforeDemo) return;
  if (enabled) {
    tick();
    // 실제 기록은 메모리에만 붙잡아 두고 저장하지 않는다.
    realBeforeDemo = book;
    commit(demoBook(new Date()), false);
    refreshSurfaces();
  } else if (realBeforeDemo) {
    const real = realBeforeDemo;
    realBeforeDemo = undefined;
    const now = new Date();
    const restored = advance(real, now, false);
    commit(
      updateDay(restored, restored.days[restored.date], now.getTime()),
      false,
    );
    void pollSteps();
  }
}
function editDay(fn: (d: DayLog) => DayLog, change: Partial<Book> = {}) {
  tick();
  const next = { ...book, ...change };
  const updated = updateDay(next, fn(next.days[next.date]), Date.now());
  commit(updated);
}
export function setSettings(patch: Partial<Settings>) {
  tick();
  const next = { ...book, settings: { ...book.settings, ...patch } };
  commit(
    patch.weight !== undefined && patch.weight !== book.settings.weight
      ? updateDay(next, next.days[next.date], Date.now())
      : next,
  );
}
function newId(at: number) {
  return at + "-" + Math.random().toString(36).slice(2);
}
export function addFood(
  food: Food,
  qty: number,
  firstPlate?: { manualSteps?: number },
) {
  tick();
  const at = Date.now();
  commit(
    addServing(
      book,
      { foodId: food.id, qty, original: food.kcal * qty },
      newId(at),
      at,
      firstPlate,
    ),
  );
}

function allowUndo(kind: "food" | "workout", id: string) {
  undoable = { kind, id, before: book.days[book.date] };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    undoable = undefined;
    refreshSurfaces();
  }, 3000);
}

export function repeatLastFood(expectedUid: string) {
  tick();
  const serving = lastServing(book.days);
  if (serving?.uid !== expectedUid) return;
  const at = Date.now();
  const id = newId(at);
  allowUndo("food", id);
  commit(addServing(book, serving, id, at));
  return id;
}
export function setManualSteps(steps: number) {
  if (!Number.isSafeInteger(steps) || steps < 0) return;
  editDay(
    (day) => {
      // 직접 입력한 걸음도 방금 걸은 활동으로 보고 불꽃이 타오르게 한다.
      const before = Math.max(day.steps, day.manualSteps ?? 0);
      const after = Math.max(day.steps, steps);
      return {
        ...day,
        manualSteps: steps,
        changedAt: after > before ? Date.now() : day.changedAt,
      };
    },
    { settings: { ...book.settings, hasEnteredSteps: true } },
  );
}

export function inject(steps: number, cadence: number) {
  if (!book.settings.demo || !Number.isSafeInteger(steps) || steps < 0) return;
  editDay((d) => {
    const added = Math.max(0, steps - d.steps);
    const minutes = cadence > 0 ? added / cadence : 0;
    const running = cadence >= 150 && minutes >= 3;
    const strongFlame = running || (cadence >= 130 && minutes >= 5);
    const runningSteps = Math.min(
      steps,
      d.runningSteps + (running ? added : 0),
    );
    return {
      ...d,
      steps,
      cadence,
      runningSteps,
      blueAt: strongFlame ? Date.now() : 0,
      changedAt: steps > d.steps ? Date.now() : d.changedAt,
    };
  });
}
export function workout(type: Workout, min: number) {
  tick();
  const day = book.days[book.date];
  if (!Number.isSafeInteger(min) || min <= 0) return;
  if (day.workouts.reduce((sum, w) => sum + w.min, 0) + min > 180) {
    Alert.alert("하루 운동은 180분까지 기록할 수 있어요.");
    return;
  }
  const at = Date.now();
  const id = newId(at);
  const session = {
    id,
    type,
    min,
    kcal: kcalPerMinute(type, book.settings.weight) * min,
    at,
  };
  allowUndo("workout", id);
  editDay((d) => ({ ...d, workouts: [...d.workouts, session] }), {
    lastMinutes: { ...book.lastMinutes, [type]: min },
  });
  return id;
}

export function undoEntry(id: string) {
  if (undoable?.id !== id) return;
  const { before, kind } = undoable;
  undoable = undefined;
  clearTimeout(undoTimer);
  const at = Date.now();
  if (kind === "workout") {
    commit(removeWorkout(book, before, id, at), false);
    return;
  }
  const day = book.days[book.date];
  // 재담기로 가려진 기존 도장은 복구하고 그 사이 새로 생긴 도장은 유지한다.
  const completionUid =
    day.completionUid && day.completionUid !== id
      ? day.completionUid
      : before.completionUid;
  const base = {
    ...book,
    days: { ...book.days, [day.date]: { ...day, completionUid } },
  };
  commit(correctPlateEntry(base, id, null, at), false);
}
export function choose(uid: string) {
  editDay((d) => ({ ...d, selected: uid }));
}
export function correctFood(uid: string, kcal: number | null) {
  tick();
  commit(correctPlateEntry(book, uid, kcal, Date.now()));
}
export function discard(uid: string) {
  tick();
  commit(discardItem(book, uid));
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

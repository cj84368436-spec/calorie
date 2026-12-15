// 일일 활동과 설정 변경을 구독하고 로컬 스냅샷을 갱신한다.
import { useSyncExternalStore } from "react";
import { measure } from "../qaMetrics";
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
  previousPlate,
  type Book,
  type DayLog,
  type Settings,
} from "../data/rollover";
import { kcalPerMinute } from "../data/calc";
import { labels, type Workout } from "../data/met";
import { foodById, type Food } from "../data/foods";
import { addServing } from "../data/servings";
import { UNDO_WINDOW_MS } from "../data/undo";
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
// 실수로 담거나 뺀 기록을 알림·저장으로 넘기기 전에 취소할 시간을 둔다.
export type UndoState = {
  kind: "food" | "workout" | "plate";
  ids: string[];
  before: DayLog;
  action: "add" | "remove";
  label: string;
  expiresAt: number;
};
let undoable: UndoState | undefined;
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
function notify() {
  listeners.forEach((fn) => fn());
}
function commit(next: Book, feedback = true) {
  if (next === book) return;
  if (next.date !== book.date || next.settings.demo !== book.settings.demo) {
    undoable = undefined;
    clearTimeout(undoTimer);
  }
  const completed = next.days[next.date].completionUid;
  const shouldVibrate =
    feedback && completed && completed !== book.days[next.date]?.completionUid;
  if (!realBeforeDemo && !next.settings.demo) {
    if (!book.settings.onboarded && next.settings.onboarded) measure("onboard");
    if (next.showcase.length > book.showcase.length) measure("success");
  }
  book = next;
  if (shouldVibrate)
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined);
  notify();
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
  undoable = undefined;
  clearTimeout(undoTimer);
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
function allowUndo(entry: Omit<UndoState, "expiresAt">) {
  undoable = { ...entry, expiresAt: Date.now() + UNDO_WINDOW_MS };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    undoable = undefined;
    notify();
    refreshSurfaces();
  }, UNDO_WINDOW_MS);
  notify();
}
export function getUndo() {
  return undoable;
}
// 화면은 이 값으로 되돌리기 토스트를 그리고, 만료되면 스스로 사라진다.
export function useUndo() {
  return useSyncExternalStore(subscribe, getUndo, getUndo);
}
export function addFood(
  food: Food,
  qty: number,
  firstPlate?: { manualSteps?: number },
) {
  tick();
  const at = Date.now();
  const id = newId(at);
  const base = book;
  const next = addServing(
    book,
    { foodId: food.id, qty, original: food.kcal * qty },
    id,
    at,
    firstPlate,
  );
  // 온보딩의 첫 접시는 화면이 바로 닫히므로 되돌리기를 열지 않는다.
  if (!firstPlate && next !== base)
    allowUndo({
      kind: "food",
      ids: [id],
      before: base.days[base.date],
      action: "add",
      label: `${food.name} × ${qty} 담았어요`,
    });
  commit(next);
  return id;
}

// 지난번(직전 기록이 있는 날짜) 접시를 통째로 다시 담는다.
export function repeatPreviousPlate(): { ids: string[]; count: number } | undefined {
  tick();
  const plate = previousPlate(
    book.days,
    book.days[book.date].date,
    (foodId) => foodById(foodId).kcal !== null,
  );
  if (!plate.length) return undefined;
  const at = Date.now();
  const ids = plate.map(() => newId(at));
  const before = book.days[book.date];
  let next = book;
  plate.forEach((item, index) => {
    next = addServing(next, item, ids[index], at + index);
  });
  const first = foodById(plate[0].foodId).name;
  allowUndo({
    kind: "plate",
    ids,
    before,
    action: "add",
    label:
      plate.length > 1
        ? `${first} 외 ${plate.length - 1}개 담았어요`
        : `${first} 담았어요`,
  });
  commit(next);
  return { ids, count: plate.length };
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
  allowUndo({
    kind: "workout",
    ids: [id],
    before: day,
    action: "add",
    label: `${labels[type]} ${min}분 기록했어요`,
  });
  editDay((d) => ({ ...d, workouts: [...d.workouts, session] }), {
    lastMinutes: { ...book.lastMinutes, [type]: min },
  });
  return id;
}

// 뺀 음식은 그때의 접시 상태로 되살리고, 그 사이 들어온 걸음·운동은 그대로 둔다.
function restoreRemoved(before: DayLog, ids: string[]): Book {
  const day = book.days[book.date];
  if (!day || day.date !== before.date) return book;
  const previous = new Map(before.items.map((item) => [item.uid, item]));
  const restored = new Set<string>();
  const items = day.items.map((item) => {
    const old = previous.get(item.uid);
    if (!old || !ids.includes(item.uid)) return item;
    restored.add(item.uid);
    return { ...old };
  });
  for (const old of before.items)
    if (ids.includes(old.uid) && !restored.has(old.uid)) items.push({ ...old });
  if (!restored.size && items.length === day.items.length) return book;
  const merged: DayLog = {
    ...day,
    items,
    selected: before.selected ?? day.selected,
    completionUid: undefined,
  };
  const next = updateDay(
    {
      ...book,
      unfinished: book.unfinished.filter((row) => !ids.includes(row.uid)),
    },
    merged,
    Date.now(),
  );
  const updated = next.days[next.date];
  // 되살린 음식 때문에 완료 도장이 다시 찍히지 않게, 빼기 전 상태의 도장을 그대로 둔다.
  return {
    ...next,
    date: book.date,
    days: {
      ...next.days,
      [next.date]: {
        ...updated,
        completionUid: day.completionUid ?? before.completionUid,
      },
    },
  };
}

export function undoEntry() {
  const entry = undoable;
  if (!entry) return;
  undoable = undefined;
  clearTimeout(undoTimer);
  const at = Date.now();
  if (entry.kind === "workout") {
    commit(removeWorkout(book, entry.before, entry.ids[0], at), false);
    refreshSurfaces();
    return;
  }
  if (entry.action === "remove") {
    commit(restoreRemoved(entry.before, entry.ids), false);
    refreshSurfaces();
    return;
  }
  const day = book.days[book.date];
  // 재담기로 가려진 기존 도장은 복구하고 그 사이 새로 생긴 도장은 유지한다.
  const completionUid =
    day.completionUid && !entry.ids.includes(day.completionUid)
      ? day.completionUid
      : entry.before.completionUid;
  let next: Book = {
    ...book,
    days: { ...book.days, [day.date]: { ...day, completionUid } },
  };
  for (const id of entry.ids) next = correctPlateEntry(next, id, null, at);
  commit(next, false);
  refreshSurfaces();
}
export function choose(uid: string) {
  editDay((d) => ({ ...d, selected: uid }));
}
export function correctFood(uid: string, kcal: number | null) {
  tick();
  const day = book.days[book.date];
  const item = day.items.find((entry) => entry.uid === uid);
  const removed =
    kcal === null
      ? correctPlateEntry(book, uid, null, Date.now())
      : undefined;
  if (removed && removed !== book && item) {
    allowUndo({
      kind: "food",
      ids: [uid],
      before: day,
      action: "remove",
      label: `${foodById(item.foodId).name} 접시에서 뺐어요`,
    });
    commit(removed);
    return;
  }
  commit(correctPlateEntry(book, uid, kcal, Date.now()));
}
export function discard(uid: string) {
  tick();
  const day = book.days[book.date];
  const item = day.items.find((entry) => entry.uid === uid);
  const next = discardItem(book, uid);
  if (next !== book && item) {
    allowUndo({
      kind: "food",
      ids: [uid],
      before: day,
      action: "remove",
      label: `${foodById(item.foodId).name} 접시에서 비웠어요`,
    });
  }
  commit(next);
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

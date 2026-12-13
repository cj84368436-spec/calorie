// 일별 접시 모델, 잔량 배분, 현지 날짜의 이월을 관리한다.
import { flameState } from "../health/cadence";
import { activityKcal } from "../health/activity";
import {
  defaultNotificationPreferences,
  type NotificationPreferences,
} from "../notifications/plan";
import type { Workout } from "./met";
import type { StepSnapshot } from "../health/types";

export type Item = {
  uid: string;
  foodId: string;
  qty: number;
  original: number;
  kcal: number;
  burned: number;
  addedAt: number;
  days: number;
  discarded?: boolean;
};
export type Session = {
  id?: string;
  type: Workout;
  min: number;
  kcal: number;
  at: number;
};
export type DayLog = StepSnapshot & {
  date: string;
  items: Item[];
  workouts: Session[];
  healthArchived?: true;
  manualSteps?: number;
  completionUid?: string;
  selected?: string;
  carried: boolean;
  burnKcal: number;
  percent: number;
};
export type Settings = {
  notifications: NotificationPreferences;
  healthEnabled?: boolean;
  hasEnteredSteps?: boolean;
  weight: number;
  demo: boolean;
  widgetPromptSeen?: boolean;
  favoriteFoodIds?: string[];
  customFoodIds?: string[];
  reduceMotion: boolean;
  sound: boolean;
  onboarded: boolean;
};
export type ShowcaseCard = {
  id: string;
  foodId: string;
  date: string;
  kcal: number;
  at: number | null;
  blue: boolean;
  first: boolean;
};
export type Book = {
  completedUids: Record<string, string[]>;
  showcase: ShowcaseCard[];
  date: string;
  days: Record<string, DayLog>;
  settings: Settings;
  unfinished: { uid: string; date: string; foodId: string }[];
  lastMinutes: Record<Workout, number>;
};

export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function newDay(date: string): DayLog {
  return {
    date,
    items: [],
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
const defaultMinutes: Record<Workout, number> = {
  walk: 10,
  run: 5,
  strength: 10,
  stairs: 5,
};

export function emptyBook(date = dateKey()): Book {
  return {
    date,
    days: { [date]: newDay(date) },
    unfinished: [],
    showcase: [],
    completedUids: {},
    settings: {
      notifications: { ...defaultNotificationPreferences },
      weight: 65,
      demo: false,
      widgetPromptSeen: false,
      reduceMotion: false,
      sound: false,
      onboarded: false,
    },
    lastMinutes: { ...defaultMinutes },
  };
}
export function priority(day: DayLog) {
  return day.items
    .filter((i) => !i.discarded)
    .sort(
      (a, b) =>
        Number(b.uid === day.selected) - Number(a.uid === day.selected) ||
        Number(b.days > 0) - Number(a.days > 0) ||
        b.addedAt - a.addedAt,
    );
}
export function totalKcal(day: DayLog) {
  return day.items.reduce((sum, i) => sum + (i.discarded ? 0 : i.kcal), 0);
}
// 이미 태운 양은 음식에 남겨 두고, 절대 활동량에서 새로 쓸 수 있는 양만 배분한다.
export function settle(day: DayLog, weight: number): DayLog {
  const total = totalKcal(day);
  const energy = activityKcal(day, weight);
  let available = energy - day.items.reduce((sum, i) => sum + i.burned, 0);
  const order = priority(day);
  if (available < 0) order.reverse();
  const burns = new Map<string, number>();
  for (const i of order) {
    const change = Math.max(-i.burned, Math.min(i.kcal - i.burned, available));
    burns.set(i.uid, i.burned + change);
    available -= change;
  }
  const items = day.items.map((i) => ({
    ...i,
    burned: burns.get(i.uid) ?? i.burned,
  }));
  const discarded = items.reduce(
    (sum, i) => sum + (i.discarded ? i.burned : 0),
    0,
  );
  const burnKcal = Math.max(0, energy - discarded);
  return {
    ...day,
    items,
    burnKcal,
    percent: total > 0 ? Math.min(100, (100 * burnKcal) / total) : 0,
  };
}
function uniqueUnfinished(rows: Book["unfinished"]) {
  return [...new Map(rows.map((row) => [row.uid, row])).values()];
}

function collect(
  cards: ShowcaseCard[],
  items: Item[],
  day: DayLog,
  at: number | null,
) {
  if (!items.length) return cards;
  const ids = new Set(cards.map((card) => card.id));
  const foods = new Set(cards.map((card) => card.foodId));
  const additions: ShowcaseCard[] = [];
  for (const item of items) {
    if (ids.has(item.uid)) continue;
    additions.push({
      id: item.uid,
      foodId: item.foodId,
      kcal: item.original,
      date: day.date,
      at,
      first: !foods.has(item.foodId),
      blue:
        at !== null &&
        flameState(
          0,
          day.cadence,
          day.changedAt,
          Math.max(0, ...day.workouts.map((w) => w.at)),
          at,
          day.blueAt,
        ) === "blue",
    });
    ids.add(item.uid);
    foods.add(item.foodId);
  }
  return additions.length ? [...cards, ...additions] : cards;
}

// 활동량 배분과 카드 적립을 같은 스냅샷에 반영한다.
export function updateDay(book: Book, input: DayLog, at: number): Book {
  const completed = new Set(book.completedUids[input.date]);
  const day = settle(input, book.settings.weight);
  const previouslyDone = new Set(
    book.days[day.date]?.items
      .filter((i) => i.burned >= i.kcal)
      .map((i) => i.uid),
  );
  const finished = priority(day).filter(
    (i) => i.burned >= i.kcal && !previouslyDone.has(i.uid),
  );
  const latest = finished.at(-1);
  for (const item of finished) completed.add(item.uid);
  const previousEffect = day.items.find(
    (i) => i.uid === input.completionUid && !i.discarded && i.burned >= i.kcal,
  );
  day.completionUid =
    latest?.uid ?? (day.percent >= 100 ? previousEffect?.uid : undefined);
  // 수동 걸음 정정·운동 취소로 완료가 풀린 항목은 진열장과 영수증에서도 제외한다.
  const reopened = new Set(
    day.items
      .filter((i) => previouslyDone.has(i.uid) && i.burned < i.kcal)
      .map((i) => i.uid),
  );
  for (const uid of reopened) completed.delete(uid);
  const cards = reopened.size
    ? book.showcase.filter(
        (card) => card.date !== day.date || !reopened.has(card.id),
      )
    : book.showcase;
  return {
    ...book,
    completedUids: { ...book.completedUids, [day.date]: [...completed] },
    date: day.date,
    days: { ...book.days, [day.date]: day },
    showcase: collect(cards, finished, day, at),
  };
}

// 취소한 운동만 제거하고 그 사이 들어온 센서 기록이나 새 음식은 보존한다.
export function removeWorkout(
  book: Book,
  before: DayLog,
  id: string,
  at: number,
): Book {
  const day = book.days[before.date];
  if (!day?.workouts.some((session) => session.id === id)) return book;
  const previous = new Map(before.items.map((item) => [item.uid, item.burned]));
  const next = updateDay(
    book,
    {
      ...day,
      completionUid: before.completionUid,
      workouts: day.workouts.filter((session) => session.id !== id),
      items: day.items.map((item) => ({
        ...item,
        burned: Math.min(item.kcal, previous.get(item.uid) ?? 0),
      })),
    },
    at,
  );
  return { ...next, date: book.date };
}

// 오늘 입력한 분량의 정정이다. 이월 음식을 비우는 discardItem과 달리 활동량은 다시 배분한다.
export const maxPlateKcal = 9999 * 5;

export function correctPlateEntry(
  book: Book,
  uid: string,
  kcal: number | null,
  at: number,
): Book {
  const day = book.days[book.date];
  const item = day.items.find((entry) => entry.uid === uid);
  if (!item || item.discarded || item.days !== 0) return book;
  if (
    kcal !== null &&
    (!Number.isFinite(kcal) ||
      kcal <= 0 ||
      kcal > maxPlateKcal ||
      kcal === item.kcal)
  )
    return book;

  const items =
    kcal === null
      ? day.items.filter((entry) => entry.uid !== uid)
      : day.items.map((entry) =>
          entry.uid === uid
            ? {
                ...entry,
                original: kcal,
                kcal,
                burned: Math.min(entry.burned, kcal),
              }
            : entry,
        );
  const next = updateDay(
    book,
    {
      ...day,
      items,
      selected:
        kcal === null && day.selected === uid ? undefined : day.selected,
    },
    at,
  );

  if (kcal === null) {
    next.completedUids[day.date] = next.completedUids[day.date].filter(
      (id) => id !== uid,
    );
  }
  // 완료한 항목을 정정해도 남은 카드의 완료 시각과 같은 음식의 첫 태우기 표시는 보존한다.
  let first = true;
  next.showcase = next.showcase.flatMap((card) => {
    if (card.foodId !== item.foodId) return [card];
    if (card.id === uid && kcal === null) return [];
    const corrected = {
      ...card,
      first,
      kcal: card.id === uid && kcal !== null ? kcal : card.kcal,
    };
    first = false;
    return [corrected];
  });
  return next;
}

export function discardItem(book: Book, uid: string): Book {
  const day = book.days[book.date];
  const item = day.items.find(
    (i) => i.uid === uid && !i.discarded && i.days >= 3 && i.burned < i.kcal,
  );
  if (!item) return book;
  const next = settle(
    {
      ...day,
      completionUid: undefined,
      items: day.items.map((i) => (i === item ? { ...i, discarded: true } : i)),
    },
    book.settings.weight,
  );
  return {
    ...book,
    days: { ...book.days, [day.date]: next },
    showcase: book.showcase.filter((c) => c.id !== uid),
    unfinished: uniqueUnfinished([
      ...book.unfinished,
      { uid, foodId: item.foodId, date: day.date },
    ]),
  };
}

export type PlateCopy = { foodId: string; qty: number; original: number };

// '지난번 접시'는 오늘보다 앞선 날짜 중 가장 최근에 그날 직접 담은 음식들이다.
// 이월된 잔량(days > 0)과 버린 음식은 다시 담지 않는다.
export function previousPlate(
  days: Book["days"],
  today: string,
  usable: (foodId: string) => boolean = () => true,
): PlateCopy[] {
  for (const date of Object.keys(days)
    .filter((key) => key < today)
    .sort()
    .reverse()) {
    const items = days[date].items.filter(
      (item) =>
        item.days === 0 &&
        !item.discarded &&
        item.qty > 0 &&
        usable(item.foodId),
    );
    if (items.length)
      return items.map((item) => ({
        foodId: item.foodId,
        qty: item.qty,
        original: item.original,
      }));
  }
  return [];
}

export function yesterdayKey(now: Date) {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return dateKey(yesterday);
}

// 소각 결과와 직접 입력한 운동은 보존하고 재동기화 기간 밖의 센서 원본만 정리한다.
export function compactHealthHistory(book: Book, now = new Date()): Book {
  const cutoff = yesterdayKey(now);
  let days = book.days;
  for (const [date, day] of Object.entries(book.days)) {
    if (date >= cutoff || day.healthArchived) continue;
    if (days === book.days) days = { ...days };
    days[date] = {
      ...newDay(date),
      healthArchived: true,
      items: day.items,
      workouts: day.workouts,
      burnKcal: day.burnKcal,
      percent: day.percent,
      carried: day.carried,
      selected: day.selected,
      completionUid: day.completionUid,
    };
  }
  return days === book.days ? book : { ...book, days };
}

// v1 기록에는 완료 시각이 없어 일자와 음식별 소각량으로 과거 카드를 복원한다.
export function restoreBook(saved: Book, now = new Date()): Book {
  const hasEnteredSteps =
    saved.settings.hasEnteredSteps ??
    Object.values(saved.days).some((day) => day.manualSteps !== undefined);
  saved = compactHealthHistory(saved, now);
  const completedUids = saved.completedUids ?? {};
  if (!saved.completedUids) {
    const record = (date: string, uid: string) => {
      const ids = (completedUids[date] ??= []);
      if (!ids.includes(uid)) ids.push(uid);
    };
    for (const card of saved.showcase ?? []) record(card.date, card.id);
    for (const day of Object.values(saved.days))
      for (const item of day.items)
        if (!item.discarded && item.burned >= item.kcal)
          record(day.date, item.uid);
  }
  saved = {
    ...saved,
    completedUids,
    lastMinutes: { ...defaultMinutes, ...saved.lastMinutes },
    settings: {
      ...saved.settings,
      ...(hasEnteredSteps && { hasEnteredSteps: true }),
      widgetPromptSeen:
        saved.settings.widgetPromptSeen ??
        Object.values(completedUids).some((ids) => ids.length > 0),
      notifications: {
        ...defaultNotificationPreferences,
        ...saved.settings.notifications,
      },
    },
  };
  const unfinished = uniqueUnfinished(saved.unfinished);
  if (Array.isArray(saved.showcase)) return { ...saved, unfinished };
  const excluded = new Set(unfinished.map((i) => i.uid));
  let showcase: ShowcaseCard[] = [];
  const days = { ...saved.days };
  for (const key of Object.keys(days).sort()) {
    const day = days[key];
    const visible = priority(day);
    const completed = visible.filter(
      (i) => i.burned >= i.kcal && !excluded.has(i.uid),
    );
    showcase = collect(showcase, completed, day, null);
    const excludedKcal = day.items.reduce(
      (n, i) => n + (i.discarded ? i.burned : 0),
      0,
    );
    const burnKcal = Math.max(0, day.burnKcal - excludedKcal);
    const total = totalKcal(day);
    const percent = total ? Math.min(100, (100 * burnKcal) / total) : 0;
    days[key] = {
      ...day,
      burnKcal,
      percent,
      completionUid:
        percent === 100 && !day.items.some((i) => i.discarded)
          ? completed.at(-1)?.uid
          : undefined,
    };
  }
  return { ...saved, days, showcase, unfinished };
}
export function advance(book: Book, now: Date, firstOpen = false): Book {
  const date = dateKey(now);
  let day = book.days[date] ?? newDay(date);
  const due = !day.carried && (firstOpen || now.getHours() >= 6);
  if (date === book.date && !due) return book;
  let unfinished = book.unfinished;
  let showcase = book.showcase;
  if (due) {
    // 새벽에 만들어진 빈 날짜도 건너뛰어 처리 대기 중인 잔량을 찾는다.
    const previous: Item[] = [];
    for (const key of Object.keys(book.days)
      .filter((k) => k < date)
      .sort()
      .reverse()) {
      const past = book.days[key];
      const elapsed = Math.round(
        (Date.parse(date) - Date.parse(key)) / 86400000,
      );
      for (const i of past.items.filter(
        (i) => !i.discarded && i.burned < i.kcal,
      )) {
        const kcal = (i.kcal - i.burned) * (i.days === 0 ? 0.9 : 1);
        previous.push({ ...i, kcal, burned: 0, days: i.days + elapsed });
      }
      if (past.carried) break;
    }
    previous.sort((a, b) => b.addedAt - a.addedAt);
    const overflow = previous.slice(3);
    const discardedIds = new Set(overflow.map((i) => i.uid));
    if (overflow.length)
      showcase = showcase.filter((card) => !discardedIds.has(card.id));
    unfinished = uniqueUnfinished([
      ...unfinished,
      ...overflow.map((i) => ({ uid: i.uid, foodId: i.foodId, date })),
    ]);
    day = {
      ...day,
      carried: true,
      items: [...previous.slice(0, 3), ...day.items],
    };
  }
  return compactHealthHistory(
    updateDay({ ...book, unfinished, showcase }, day, now.getTime()),
    now,
  );
}

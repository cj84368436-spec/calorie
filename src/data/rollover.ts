// 일별 접시 모델, 잔량 배분, 현지 날짜의 이월을 관리한다.
import { flameState } from "../health/cadence";
import { activityKcal } from "../health/activity";
import {
  defaultNotificationPreferences,
  type NotificationPreferences,
} from "../notifications/plan";
import { stepsKcal } from "./calc";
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
export type Session = { type: Workout; min: number; kcal: number; at: number };
export type DayLog = StepSnapshot & {
  date: string;
  items: Item[];
  workouts: Session[];
  healthArchived?: true;
  onboardingSeedSteps?: number;
  completionUid?: string;
  selected?: string;
  carried: boolean;
  burnKcal: number;
  percent: number;
};
export type Settings = {
  notifications: NotificationPreferences;
  healthEnabled?: boolean;
  weight: number;
  demo: boolean;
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
export function settle(
  day: DayLog,
  weight: number,
  completed?: Set<string>,
): DayLog {
  const total = totalKcal(day);
  const energy = activityKcal(day, weight);
  let available = energy - day.items.reduce((sum, i) => sum + i.burned, 0);
  const order = priority(day);
  if (available < 0) order.reverse();
  const burns = new Map<string, number>();
  for (const i of order) {
    if (available > 0 && completed?.size && !completed.has(i.uid)) continue;
    const change = Math.max(-i.burned, Math.min(i.kcal - i.burned, available));
    burns.set(i.uid, i.burned + change);
    available -= change;
    if (i.burned + change >= i.kcal) completed?.add(i.uid);
  }
  const items = day.items.map((i) => ({
    ...i,
    burned: burns.get(i.uid) ?? i.burned,
  }));
  const discarded = items.reduce(
    (sum, i) => sum + (i.discarded ? i.burned : 0),
    0,
  );
  const burnKcal = completed?.size
    ? items.reduce((sum, i) => sum + (i.discarded ? 0 : i.burned), 0)
    : Math.max(0, energy - discarded);
  return {
    ...day,
    items,
    burnKcal,
    percent: total > 0 ? Math.min(100, (100 * burnKcal) / total) : 0,
  };
}
export function seedOnboarding(
  day: DayLog,
  kcal: number,
  weight: number,
  at: number,
): DayLog {
  if (day.onboardingSeedSteps !== undefined) return day;
  const workoutKcal = day.workouts.reduce(
    (sum, workout) => sum + workout.kcal,
    0,
  );
  const seed = Math.round(
    Math.max(0, kcal * 0.4 - workoutKcal) / stepsKcal(1, weight),
  );
  // 실제 걸음 스냅샷은 보존하고, 첫날 소각 계산에만 시드 하한을 적용한다.
  return day.burnKcal < kcal * 0.4
    ? { ...day, onboardingSeedSteps: seed, changedAt: at, cadence: 100 }
    : { ...day, onboardingSeedSteps: seed };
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

export function quotaReached(book: Book, date = book.date) {
  return (book.completedUids[date]?.length ?? 0) > 0;
}

// 활동량 배분과 카드 적립을 같은 스냅샷에 반영한다.
export function updateDay(
  book: Book,
  input: DayLog,
  at: number,
  pro = false,
): Book {
  const completed = new Set(book.completedUids[input.date]);
  const day = settle(input, book.settings.weight, pro ? undefined : completed);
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
    day.percent >= 100 || (!pro && completed.size > 0)
      ? (latest?.uid ?? previousEffect?.uid)
      : undefined;
  return {
    ...book,
    completedUids: { ...book.completedUids, [day.date]: [...completed] },
    date: day.date,
    days: { ...book.days, [day.date]: day },
    showcase: collect(book.showcase, finished, day, at),
  };
}

export function discardItem(book: Book, uid: string, pro = false): Book {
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
    pro ? undefined : new Set(book.completedUids[day.date]),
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
export function advance(
  book: Book,
  now: Date,
  firstOpen = false,
  pro = false,
): Book {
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
    updateDay({ ...book, unfinished, showcase }, day, now.getTime(), pro),
    now,
  );
}

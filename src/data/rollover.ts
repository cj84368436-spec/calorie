// 일별 접시 모델, 잔량 배분, 현지 날짜의 이월을 관리한다.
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
  onboardingSeedSteps?: number;
  completionUid?: string;
  selected?: string;
  carried: boolean;
  burnKcal: number;
  percent: number;
};
export type Settings = {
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
export function emptyBook(date = dateKey()): Book {
  return {
    date,
    days: { [date]: newDay(date) },
    unfinished: [],
    showcase: [],
    settings: {
      weight: 65,
      demo: false,
      reduceMotion: false,
      sound: false,
      onboarded: false,
    },
    lastMinutes: { run: 5, strength: 10, stairs: 5 },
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
  const activityKcal =
    Math.max(
      stepsKcal(day.steps, weight, day.runningSteps),
      stepsKcal(day.onboardingSeedSteps ?? 0, weight),
    ) + day.workouts.reduce((sum, w) => sum + w.kcal, 0);
  const discardedKcal = day.items.reduce(
    (sum, i) => sum + (i.discarded ? i.burned : 0),
    0,
  );
  const burnKcal = Math.max(0, activityKcal - discardedKcal);
  let available =
    activityKcal - day.items.reduce((sum, i) => sum + i.burned, 0);
  const order = priority(day);
  if (available < 0) order.reverse();
  const burns = new Map<string, number>();
  for (const i of order) {
    const change = Math.max(-i.burned, Math.min(i.kcal - i.burned, available));
    burns.set(i.uid, i.burned + change);
    available -= change;
  }
  return {
    ...day,
    burnKcal,
    percent: total > 0 ? Math.min(100, (100 * burnKcal) / total) : 0,
    items: day.items.map((i) => ({
      ...i,
      burned: burns.get(i.uid) ?? i.burned,
    })),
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
        ((day.cadence >= 150 && at - day.changedAt < 180000) ||
          day.workouts.some((w) => at >= w.at && at - w.at < 1000)),
    });
    ids.add(item.uid);
    foods.add(item.foodId);
  }
  return additions.length ? [...cards, ...additions] : cards;
}

// 활동량 배분과 카드 적립을 같은 스냅샷에 반영한다.
export function updateDay(book: Book, input: DayLog, at: number): Book {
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
  day.completionUid =
    day.percent >= 100 ? (latest?.uid ?? input.completionUid) : undefined;
  return {
    ...book,
    date: day.date,
    days: { ...book.days, [day.date]: day },
    showcase: collect(book.showcase, finished, day, at),
  };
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

// v1 기록에는 완료 시각이 없어 일자와 음식별 소각량으로 과거 카드를 복원한다.
export function restoreBook(saved: Book): Book {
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
  return updateDay({ ...book, unfinished, showcase }, day, now.getTime());
}

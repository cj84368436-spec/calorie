// 심사용 데모는 실제 기록과 분리된 고정 샘플로만 동작한다.
import { DEFAULT_WEIGHT } from "../data/calc";
import { defaultNotificationPreferences } from "../notifications/plan";
import {
  dateKey,
  emptyBook,
  updateDay,
  type Book,
  type Item,
} from "../data/rollover";

export const demoSteps = 5000;
export const demoCadence = 120;
export const demoWeight = DEFAULT_WEIGHT;
// 햄버거·피자·감자튀김. kcal은 src/data/foods.ts의 값과 같아야 한다.
export const demoFoods = [
  { foodId: "cheese_burger", kcal: 460, qty: 1 },
  { foodId: "pizza", kcal: 280, qty: 1 },
  { foodId: "fries", kcal: 340, qty: 1 },
] as const;

const uidPrefix = "demo-";

export function isDemoItem(item: Item) {
  return item.uid.startsWith(uidPrefix);
}

function sampleItems(at: number): Item[] {
  return demoFoods.map((food, index) => ({
    uid: uidPrefix + (index + 1),
    foodId: food.foodId,
    qty: food.qty,
    original: food.kcal * food.qty,
    kcal: food.kcal * food.qty,
    burned: 0,
    addedAt: at - (demoFoods.length - index) * 1000,
    days: 0,
  }));
}

// 실제 접시·완료 기록·무료 횟수를 읽지도 쓰지도 않고 샘플 하루를 만든다.
export function demoBook(now = new Date()): Book {
  const date = dateKey(now);
  const at = now.getTime();
  const base = emptyBook(date);
  return updateDay(
    {
      ...base,
      // 데모에서는 알림을 예약하지 않도록 기본값(모두 꺼짐)을 쓴다.
      settings: {
        ...base.settings,
        weight: demoWeight,
        demo: true,
        onboarded: true,
        notifications: { ...defaultNotificationPreferences },
      },
    },
    {
      ...base.days[date],
      items: sampleItems(at),
      steps: demoSteps,
      cadence: demoCadence,
      changedAt: at,
    },
    at,
  );
}

// 날짜가 바뀌면 샘플도 그날 날짜로 새로 만든다.
export function demoBookFor(book: Book, now = new Date()) {
  return book.date === dateKey(now) ? book : demoBook(now);
}

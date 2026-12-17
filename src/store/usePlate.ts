// 오늘의 접시에서 소각할 음식과 진행률을 선택한다.
import { portion } from "../burn/portion";
import { priority, type Item } from "../data/rollover";
import { useDayLog } from "./useDayLog";
export function progress(i: Item) {
  return portion(i).progress;
}
export function usePlate() {
  const book = useDayLog();
  const day = book.days[book.date];
  const items = priority(day);
  const pending = items.filter((i) => i.burned < i.kcal);
  return { book, day, items, pending, top: pending[0] ?? items[0] };
}

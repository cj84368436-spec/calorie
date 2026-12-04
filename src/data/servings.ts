// 선택한 분량을 새 항목으로 담고 첫 접시의 실제 걸음을 같은 기록에 반영한다.
import { updateDay, type Book, type Item } from "./rollover";

type Serving = Pick<Item, "foodId" | "qty" | "original">;

export function addServing(
  book: Book,
  serving: Serving,
  uid: string,
  at: number,
  firstPlate?: { manualSteps?: number },
) {
  if (firstPlate && book.settings.onboarded) return book;
  const day = book.days[book.date];
  const item: Item = {
    foodId: serving.foodId,
    qty: serving.qty,
    original: serving.original,
    uid,
    kcal: serving.original,
    burned: 0,
    addedAt: at,
    days: 0,
  };
  return updateDay(
    firstPlate
      ? {
          ...book,
          settings: {
            ...book.settings,
            onboarded: true,
            ...(firstPlate.manualSteps !== undefined && {
              hasEnteredSteps: true,
            }),
          },
        }
      : book,
    {
      ...day,
      manualSteps: firstPlate?.manualSteps ?? day.manualSteps,
      items: [...day.items, item],
    },
    at,
  );
}

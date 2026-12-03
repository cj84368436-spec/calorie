// 현지 날짜별 완료 기록에서 현재 이어지는 태우기 일수를 계산한다.
import { dateKey, type ShowcaseCard } from "./rollover";

export function completionStreak(
  cards: ReadonlyArray<Pick<ShowcaseCard, "date">>,
  today: string,
) {
  const dates = new Set(cards.map((card) => card.date));
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (!dates.has(today)) date.setDate(date.getDate() - 1);

  let streak = 0;
  while (dates.has(dateKey(date))) {
    streak += 1;
    date.setDate(date.getDate() - 1);
  }
  return streak;
}

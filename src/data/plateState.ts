// 오늘 접시가 어느 상태인지 한 곳에서 계산해 본문·진열장·영수증이 같은 값을 쓴다.
import { totalKcal, type DayLog, type ShowcaseCard } from "./rollover";

export type PlateState = {
  state: "empty" | "burning" | "done";
  total: number;
  burned: number;
  percent: number;
  // 오늘 접시에 남아 있는 음식 수(버린 것 제외)
  count: number;
  // 그중 다 태운 음식 수
  done: number;
  // 오늘 진열장에 쌓인 카드 수와 그 카드들의 칼로리 합
  cards: number;
  cardKcal: number;
};

type Card = Pick<ShowcaseCard, "date" | "kcal">;

export function plateState(day: DayLog, cards: ReadonlyArray<Card>): PlateState {
  const items = day.items.filter((item) => !item.discarded);
  const total = totalKcal(day);
  const burned = Math.min(total, Math.max(0, day.burnKcal));
  const done = items.filter((item) => item.kcal > 0 && item.burned >= item.kcal).length;
  const today = cards.filter((card) => card.date === day.date);
  const percent = total > 0 ? Math.min(100, Math.round(day.percent)) : 0;
  return {
    // 음식이 하나도 없으면 태울 것도 없다. 다 태운 음식만 남아도 접시는 끝난 것으로 본다.
    state: total <= 0 ? "empty" : done >= items.length ? "done" : "burning",
    total,
    burned,
    percent,
    count: items.length,
    done,
    cards: today.length,
    cardKcal: today.reduce((sum, card) => sum + card.kcal, 0),
  };
}

// 본문과 진열장이 함께 쓰는 한 줄 설명. 두 화면의 숫자가 서로 어긋나지 않게 한다.
export function plateStateLine(state: PlateState): string | undefined {
  if (state.state === "empty") return undefined;
  if (state.state === "done") return `${state.count}개 모두 태웠어요`;
  return `${state.count}개 중 ${state.done}개 완료`;
}

// 본문 요약 제목. 태우는 중이면 남은 음식과 완료 개수를 함께 알려 준다.
export function plateHeadline(state: PlateState): string | undefined {
  if (state.state === "empty") return undefined;
  return state.state === "done"
    ? `오늘 접시 완료! · ${plateStateLine(state)}`
    : `오늘 접시 태우는 중! · ${plateStateLine(state)}`;
}

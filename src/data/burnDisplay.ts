// Show measured progress without implying actual body-fat change or hiding very small burns.
import { fatEquivalentGrams } from "./calc";

export function burnDisplay(kcal: number) {
  const rounded = Math.round(kcal);
  const grams = fatEquivalentGrams(kcal);
  const belowOneKcal = kcal > 0 && rounded === 0;
  return {
    hasBurn: kcal > 0,
    kcalLabel: belowOneKcal ? "1 kcal 미만" : `${rounded.toLocaleString("ko-KR")} kcal`,
    spokenKcal: belowOneKcal
      ? "1 킬로칼로리 미만"
      : `${rounded.toLocaleString("ko-KR")} 킬로칼로리`,
    fatLabel: grams > 0 ? `체지방 약 ${grams.toLocaleString("ko-KR")}g에 해당해요` : null,
    fatGrams: grams > 0 ? grams : null,
  };
}

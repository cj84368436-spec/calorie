// 직접 입력하거나 고친 칼로리가 오타로 보이는지 판단한다. 저장을 막지 않고 한 번 더 확인만 시킨다.
export type KcalWarning = "low" | "drop" | "jump" | "high";

const lowKcal = 100;
const hugeKcal = 5000;

export function kcalWarning(
  value: number,
  previous?: number,
): KcalWarning | undefined {
  if (!Number.isFinite(value) || value <= 0) return undefined;
  if (previous !== undefined && previous > 0) {
    // 570을 57로 지우고 저장하는 식의 자릿수 실수를 잡는다.
    if (value <= previous * 0.3) return "drop";
    if (value >= previous * 3) return "high";
    if (value < lowKcal) return "low";
    return undefined;
  }
  if (value >= hugeKcal) return "jump";
  if (value < lowKcal) return "low";
  return undefined;
}

export function kcalWarningText(
  warning: KcalWarning,
  value: number,
  previous?: number,
) {
  const kcal = Math.round(value).toLocaleString("ko-KR");
  const before =
    previous === undefined ? "" : Math.round(previous).toLocaleString("ko-KR");
  if (warning === "drop")
    return `원래 ${before}kcal였는데 ${kcal}kcal로 바뀌어요. 숫자가 맞는지 한 번만 더 확인해 주세요.`;
  if (warning === "high")
    return `원래 ${before}kcal보다 세 배 넘게 늘어난 ${kcal}kcal예요. 맞는지 한 번만 더 확인해 주세요.`;
  if (warning === "jump")
    return `${kcal}kcal는 한 끼로 보기엔 큰 값이에요. 숫자가 맞는지 한 번만 더 확인해 주세요.`;
  return `${kcal}kcal는 아주 적은 양이에요. 숫자가 맞는지 한 번만 더 확인해 주세요.`;
}

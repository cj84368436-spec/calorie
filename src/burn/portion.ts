import type { Item } from "../data/rollover";

// 이월 음식은 오늘 할당량과 처음 담은 양이 다르다. 비교 기준은 항상 원래 한 접시.
export function portion(item: Pick<Item, "original" | "burned" | "kcal">) {
  const original = item.original;
  const left = Math.max(0, Math.min(original, item.kcal - item.burned));
  const progress = original > 0 ? 1 - left / original : 0;
  return { original, left, progress, percent: portionPercent(progress) };
}

export function portionPercent(p: number) {
  return p >= 1 ? 100 : Math.max(0, Math.min(99, Math.round(p * 100)));
}

// 첫 조각은 그대로 두고, 많이 태울수록 원래 음식의 자리를 옅게 남긴다.
export function traceOpacity(p: number) {
  "worklet";
  return Math.min(0.14, Math.max(0, p * 1.5), Math.max(0, (1 - p) * 2));
}

// 남은 한 조각과 통째로 태우는 경우의 시간을 구분한다.
export function finishDuration(from: number) {
  return Math.round(300 + 800 * (1 - Math.max(0, Math.min(1, from))));
}

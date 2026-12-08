// Shared rules for front-food selection, copy, and the browser's geometric mask.
export function clampBurn(progress: number) {
  return Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
}

export function displayedBurnPercent(progress: number) {
  const fraction = clampBurn(progress);
  return fraction === 1 ? 100 : Math.min(99, Math.floor(fraction * 100 + 1e-8));
}

export function selectBurnFront<T extends { uid: string }>(
  items: readonly T[],
  top: T | undefined,
  shown: string | undefined,
  completion: string | undefined,
) {
  const uid = completion ?? shown;
  return items.find((item) => item.uid === uid) ?? top;
}

// A bottom-up cut with a shallow irregular ember line. At empty/full it matches
// the image boundaries exactly, even when passed fractional dimensions.
export function burnEdge(width: number, height: number, progress: number) {
  const fraction = clampBurn(progress);
  const amount = height * (1 - fraction);
  const ripple = Math.min(height * 0.04, amount, height - amount);
  return [0, -0.65, 0.45, -1, 0.68, -0.32, 0.75, -0.52, 0].map(
    (wave, i) => [width * i / 8, amount + ripple * wave] as const,
  );
}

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

// The hottest spots recede first. The wave tapers at 0 and 100%, and
// its slope in progress keeps every column moving upwards monotonically.
export function burnEdge(width: number, height: number, progress: number) {
  const fraction = clampBurn(progress);
  const amount = height * (1 - fraction);
  const depth = Math.min(height * .115, amount * .85, (height - amount) * .8);
  return Array.from({ length: 65 }, (_, i) => {
    const t = i / 64;
    const heat = Math.sin(Math.PI * t) * (
      .45 + .30 * Math.sin(7 * Math.PI * t + .3) + .21 * Math.sin(15 * Math.PI * t + .85)
    );
    return [width * t, amount - depth * heat] as const;
  });
}

// 직접 전달에 실패하면 시스템 공유 시트에서 확인된 결과를 사용한다.
export async function shareReceipt(
  tryStories: (() => Promise<boolean>) | undefined,
  openSheet: () => Promise<boolean>,
): Promise<boolean> {
  if (tryStories && (await tryStories())) return true;
  return openSheet();
}

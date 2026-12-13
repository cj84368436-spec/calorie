// 되돌리기가 열려 있는 시간을 한 곳에서 정한다.
// 실측 2.95초로는 토스트를 보고 손가락이 닿기 전에 사라져서 5초로 넉넉히 둔다.
export const UNDO_WINDOW_MS = 5000;

export function undoExpiresAt(now = Date.now()) {
  return now + UNDO_WINDOW_MS;
}

export function undoOpen(expiresAt: number, now = Date.now()) {
  return now < expiresAt;
}

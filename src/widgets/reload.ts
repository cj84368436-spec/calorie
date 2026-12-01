// 앱 그룹에 마지막 요청 시각을 저장하고 WidgetKit에 5분당 한 번 최신 접시를 요청한다.
const interval = 5 * 60_000;
const lastReloadKey = "calorie.widget.lastReload";
type Storage = {
  get(key: string): string | null;
  set(key: string, value: string): void;
};
let timer: ReturnType<typeof setTimeout> | undefined;

export function requestWidgetReload(storage: Storage, reload: () => void) {
  const now = Date.now();
  const last = Number(storage.get(lastReloadKey));
  const remaining = last > 0 && last <= now ? last + interval - now : 0;
  if (remaining > 0) {
    timer ??= setTimeout(() => {
      timer = undefined;
      requestWidgetReload(storage, reload);
    }, remaining);
    return;
  }
  clearTimeout(timer);
  timer = undefined;
  reload();
  storage.set(lastReloadKey, String(now));
}

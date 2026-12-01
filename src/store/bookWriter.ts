// 500ms 동안 쌓인 스냅샷 중 마지막 기록만 직렬화하고 디스크 쓰기 순서를 보장한다.
import { compactHealthHistory, type Book } from "../data/rollover";

export function createBookWriter(write: (payload: string) => Promise<void>) {
  let writes = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let latest: Book;
  let pending: Promise<void> | undefined;
  let startWrite: (() => void) | undefined;

  function flush() {
    clearTimeout(timer);
    startWrite?.();
  }

  function save(book: Book) {
    latest = book;
    if (!pending) {
      pending = new Promise<void>((resolve, reject) => {
        startWrite = () => {
          const snapshot = latest;
          pending = undefined;
          startWrite = undefined;
          writes = writes
            .catch(() => undefined)
            .then(() => write(JSON.stringify(compactHealthHistory(snapshot))));
          writes.then(resolve, reject);
        };
      });
    }
    clearTimeout(timer);
    timer = setTimeout(flush, 500);
    return pending;
  }
  return { save, flush };
}

// 날짜별 기록과 설정을 하나의 원자적 스냅샷으로 순서대로 저장한다.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { emptyBook, restoreBook, type Book } from "../data/rollover";
const key = "calorie.daylog.v1";
let writes = Promise.resolve();
export async function load(): Promise<Book> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return emptyBook();
  try {
    const parsed = JSON.parse(raw) as Book;
    if (
      !parsed.days?.[parsed.date] ||
      !parsed.settings ||
      !Array.isArray(parsed.unfinished)
    )
      return emptyBook();
    return restoreBook(parsed);
  } catch {
    return emptyBook();
  }
}
export function save(book: Book) {
  const payload = JSON.stringify(book);
  writes = writes
    .catch(() => undefined)
    .then(() => AsyncStorage.setItem(key, payload));
  return writes;
}

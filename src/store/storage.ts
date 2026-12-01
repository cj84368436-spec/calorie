// 날짜별 기록과 설정을 하나의 원자적 스냅샷으로 순서대로 저장한다.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { emptyBook, type Book } from "../data/rollover";
const key = "calorie.daylog.v1";
let writes = Promise.resolve();
export async function load(): Promise<Book> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? (JSON.parse(raw) as Book) : emptyBook();
}
export function save(book: Book) {
  const payload = JSON.stringify(book);
  writes = writes
    .catch(() => undefined)
    .then(() => AsyncStorage.setItem(key, payload));
  return writes;
}

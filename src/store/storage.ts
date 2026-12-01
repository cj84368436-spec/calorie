// 날짜별 기록과 설정을 하나의 원자적 스냅샷으로 순서대로 저장한다.
import { Platform } from "react-native";
import { requireNativeModule } from "expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { emptyBook, restoreBook, type Book } from "../data/rollover";
import { createBookWriter } from "./bookWriter";
const key = "calorie.daylog.v1";
export const { save, flush: flushSave } = createBookWriter((payload) =>
  AsyncStorage.setItem(key, payload),
);
export async function load(): Promise<Book> {
  const raw = await AsyncStorage.getItem(key).catch((error: unknown) => {
    if (
      Platform.OS !== "android" ||
      !(error instanceof Error) ||
      !/Row too big|CursorWindow.*(too large|too big)/i.test(error.message)
    )
      throw error;
    return requireNativeModule<{ read(key: string): Promise<string> }>(
      "LegacyDayLog",
    ).read(key);
  });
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

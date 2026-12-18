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
  if (raw == null) return emptyBook();
  try {
    const parsed = JSON.parse(raw) as Book;
    if (typeof parsed.date !== "string" || !parsed.days?.[parsed.date] ||
        !Array.isArray(parsed.days[parsed.date].items) ||
        !parsed.settings || typeof parsed.settings !== "object" ||
        Array.isArray(parsed.settings) || !Array.isArray(parsed.unfinished))
      throw new Error("저장 형식 오류");
    return restoreBook(parsed);
  } catch {
    // 복구를 선택하기 전에는 bootstrap의 자동 저장을 시작하지 않는다.
    await AsyncStorage.setItem(key + ".corrupt", raw);
    throw new DamagedBook(raw);
  }
}

export class DamagedBook extends Error {
  constructor(readonly original: string) {
    super("기록을 읽지 못해 원본을 따로 보관했어요.");
  }
  async startFresh() {
    if (await AsyncStorage.getItem(key) !== this.original ||
        await AsyncStorage.getItem(key + ".corrupt") !== this.original)
      throw new Error("원본을 다시 확인해 주세요.");
    await AsyncStorage.setItem(key, JSON.stringify(emptyBook()));
  }
}

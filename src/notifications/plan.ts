// 오늘 접시의 기록으로 일회성 현지 시각 알림을 계산한다.
import type { Book, DayLog } from "../data/rollover";

export type NotificationPreferences = {
  carry: boolean;
  outstanding: boolean;
  complete: boolean;
};

export const defaultNotificationPreferences: NotificationPreferences = {
  carry: false,
  outstanding: false,
  complete: false,
};

export type NotificationKind = keyof NotificationPreferences;

export const notificationPrefix = "calorie.reminder.";
export function notificationId(kind: NotificationKind, date: string) {
  return notificationPrefix + kind + "." + date;
}

export type Reminder = {
  id: string;
  kind: "carry" | "outstanding";
  at: Date;
};

function hasPending(day: DayLog | undefined, carriedOnly = false) {
  return (
    day?.items.some(
      (item) =>
        !item.discarded &&
        item.burned < item.kcal &&
        (!carriedOnly || item.days > 0),
    ) ?? false
  );
}

function hasPendingCarry(book: Book, date: string) {
  for (const key of Object.keys(book.days).sort().reverse()) {
    if (key >= date) continue;
    const day = book.days[key];
    if (hasPending(day)) return true;
    if (day.carried) break;
  }
  return false;
}

function localDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function planReminders(book: Book, now: Date): Reminder[] {
  const prefs = book.settings.notifications ?? defaultNotificationPreferences;
  if (book.settings.demo || (!prefs.carry && !prefs.outstanding)) return [];
  const date = localDateKey(now);
  const today = book.days[date];
  const pendingCarry = !today?.carried && hasPendingCarry(book, date);
  const reminders: Reminder[] = [];

  function add(
    kind: Reminder["kind"],
    hour: number,
    minute: number,
    offset = 0,
  ) {
    const at = new Date(now);
    at.setDate(at.getDate() + offset);
    at.setHours(hour, minute, 0, 0);
    if (at > now) {
      reminders.push({ id: notificationId(kind, localDateKey(at)), kind, at });
    }
  }

  if (prefs.carry) {
    if (pendingCarry || hasPending(today, true)) add("carry", 8, 30);
    if (pendingCarry || hasPending(today)) add("carry", 8, 30, 1);
  }
  if (prefs.outstanding && (pendingCarry || hasPending(today))) {
    add("outstanding", 19, 0);
  }
  return reminders;
}

export function completedToday(previous: Book | undefined, current: Book) {
  if (
    !previous ||
    previous.settings.demo ||
    current.settings.demo ||
    !previous.settings.notifications?.complete ||
    !current.settings.notifications?.complete
  ) {
    return false;
  }
  const completion = current.days[current.date]?.completionUid;
  return Boolean(
    completion && completion !== previous.days[current.date]?.completionUid,
  );
}

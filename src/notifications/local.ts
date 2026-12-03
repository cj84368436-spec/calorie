// 시스템 권한과 예약은 앱 내부의 알림 설정을 기준으로 동기화한다.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { dateKey, type Book } from "../data/rollover";
import {
  completedToday,
  defaultNotificationPreferences,
  notificationId,
  notificationPrefix,
  planReminders,
  type NotificationKind,
} from "./plan";

const channelId = "calorie-reminders";
const messages = {
  carry: {
    title: "어제 접시에서 옮긴 음식이 있어요",
    body: "오늘 접시에서 확인해 보세요.",
  },
  outstanding: {
    title: "오늘 접시에 태울 칼로리가 남아 있어요",
    body: "태우기 진행률을 확인해 보세요.",
  },
  complete: {
    title: "음식을 다 태웠어요!",
    body: "태운 음식은 쇼케이스에서 확인해 보세요.",
  },
};

let latest: Book | undefined;
let pendingCompletion: string | undefined;
let updates = Promise.resolve();

function preferences(book: Book) {
  return book.settings.demo
    ? defaultNotificationPreferences
    : (book.settings.notifications ?? defaultNotificationPreferences);
}

function kindOf(id: string): NotificationKind | undefined {
  if (!id.startsWith(notificationPrefix)) return;
  const kind = id.slice(notificationPrefix.length).split(".")[0];
  if (kind === "carry" || kind === "outstanding" || kind === "complete")
    return kind;
}

function permissionGranted(
  permission: Notifications.NotificationPermissionsStatus,
) {
  return (
    permission.granted ||
    permission.ios?.status ===
      Notifications.IosAuthorizationStatus.PROVISIONAL ||
    permission.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL
  );
}

async function createChannel() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(channelId, {
      name: "접시 알림",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function requestNotificationPermission() {
  if (Platform.OS === "web") return false;
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (permissionGranted(current)) return true;
  if (!current.canAskAgain) return false;
  return permissionGranted(
    await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true },
    }),
  );
}

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => {
      const kind = kindOf(request.identifier);
      const show = Boolean(
        kind &&
        latest &&
        preferences(latest)[kind] &&
        request.identifier === notificationId(kind, dateKey()),
      );
      return {
        shouldShowBanner: show,
        shouldShowList: show,
        shouldPlaySound: show,
        shouldSetBadge: false,
      };
    },
  });
}

async function reconcile(book: Book) {
  const prefs = preferences(book);
  const enabled =
    Object.values(prefs).some(Boolean) &&
    permissionGranted(await Notifications.getPermissionsAsync());
  const now = new Date();
  const reminders = enabled ? planReminders(book, now) : [];
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (latest !== book) return;

  const desired = new Map(reminders.map((reminder) => [reminder.id, reminder]));
  for (const request of scheduled) {
    if (!kindOf(request.identifier)) continue;
    const reminder = desired.get(request.identifier);
    if (
      reminder &&
      request.content.data?.at === reminder.at.getTime() &&
      request.content.title === messages[reminder.kind].title &&
      request.content.body === messages[reminder.kind].body
    ) {
      desired.delete(request.identifier);
    } else {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
    }
  }

  if (!enabled || Object.values(prefs).some((value) => !value)) {
    const presented = await Notifications.getPresentedNotificationsAsync();
    for (const { request } of presented) {
      const kind = kindOf(request.identifier);
      if (kind && (!enabled || !prefs[kind])) {
        await Notifications.dismissNotificationAsync(request.identifier);
      }
    }
  }

  if (!enabled || latest !== book) return;
  if (desired.size || pendingCompletion) await createChannel();

  for (const reminder of desired.values()) {
    if (latest !== book || reminder.at.getTime() <= Date.now()) break;
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: {
        ...messages[reminder.kind],
        sound: true,
        data: { at: reminder.at.getTime() },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        channelId,
      },
    });
  }

  const date = pendingCompletion;
  if (!prefs.complete || !date || latest !== book || date !== dateKey()) return;
  const id = notificationId("complete", date);
  // 완료 알림 이력을 기기에 보존해 같은 날짜의 반복 완료를 중복 발송하지 않는다.
  if (await AsyncStorage.getItem(id)) {
    if (pendingCompletion === date) pendingCompletion = undefined;
    return;
  }
  if (latest !== book) return;
  await AsyncStorage.setItem(id, "1");
  if (latest !== book) {
    await AsyncStorage.removeItem(id);
    return;
  }
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { ...messages.complete, sound: true },
      trigger: Platform.OS === "android" ? { channelId } : null,
    });
    if (pendingCompletion === date) pendingCompletion = undefined;
  } catch (error) {
    await AsyncStorage.removeItem(id);
    throw error;
  }
}

export function syncNotifications(book: Book) {
  if (Platform.OS === "web") return Promise.resolve();
  if (completedToday(latest, book)) pendingCompletion = book.date;
  if (!preferences(book).complete || pendingCompletion !== book.date) {
    pendingCompletion = undefined;
  }
  latest = book;
  updates = updates
    .catch(() => undefined)
    .then(() => {
      if (latest === book) return reconcile(book);
    });
  return updates;
}

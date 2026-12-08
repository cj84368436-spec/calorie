// 영수증 PNG를 임시 저장하고 사진첩 또는 공유 대상으로 전달한다.
// 웹에서는 파일 API가 없으므로 브라우저 내려받기·공유 시트로 대신한다.
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { getAccess, initBilling } from "../billing";
import { canExportDesign, type ReceiptDesign } from "./designs";
import { shareReceipt } from "./shareResult";

export type ReceiptAction = "save" | "stories" | "share";
export type ReceiptOutcome = "exported" | "cancelled" | "locked" | "unsupported";

export class ReceiptPermissionError extends Error {}

const cacheLifetime = 15 * 60 * 1000;

// 네이티브 모듈은 웹에서 불러오는 순간 오류가 나므로 실제로 쓸 때 가져온다.
function nativeModules() {
  const fileSystem = require("expo-file-system") as typeof import("expo-file-system");
  const media = require("expo-media-library") as typeof import("expo-media-library");
  const shareModule = require("react-native-share") as {
    default?: typeof import("react-native-share").default;
  } & typeof import("react-native-share").default;
  return {
    ...fileSystem,
    Asset: media.Asset,
    requestPermissionsAsync: media.requestPermissionsAsync,
    Share: shareModule.default ?? shareModule,
  };
}

// 웹 미리보기에는 사진첩이 없으므로 그림을 브라우저 다운로드나 공유 시트로 넘긴다.
async function exportOnWeb(
  date: string,
  png: string,
  action: ReceiptAction,
): Promise<ReceiptOutcome> {
  const url = `data:image/png;base64,${png}`;
  const name = `calorie-${date}.png`;
  const download = () => {
    const doc = (globalThis as { document?: any }).document;
    if (!doc) return false;
    const anchor = doc.createElement("a");
    anchor.href = url;
    anchor.download = name;
    doc.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return true;
  };
  if (action === "save") return download() ? "exported" : "unsupported";
  const nav = (globalThis as { navigator?: any }).navigator;
  if (action === "share" && typeof nav?.share === "function") {
    try {
      const blob = await (await fetch(url)).blob();
      const file = new (globalThis as { File?: any }).File([blob], name, {
        type: "image/png",
      });
      if (typeof nav.canShare !== "function" || nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: "칼로리 태우기 영수증" });
        return "exported";
      }
    } catch {
      return "cancelled";
    }
  }
  // 스토리 공유는 앱에서만 열린다. 공유 시트도 없으면 내려받기로 대신한다.
  if (action === "share") return download() ? "exported" : "unsupported";
  return "unsupported";
}

function remove(file: { exists?: boolean; delete: () => void }) {
  try {
    if (file.exists) file.delete();
  } catch {
    // A later export can clean up files still held by another app.
  }
}

async function openInstagramStories(url: string, png: string) {
  const appId = process.env.EXPO_PUBLIC_META_APP_ID?.trim();
  if (!appId || !/^\d+$/.test(appId)) return false;
  const { Share } = nativeModules();
  const Social = (
    require("react-native-share") as typeof import("react-native-share")
  ).Social;
  try {
    if (Platform.OS === "ios") {
      const stories = requireOptionalNativeModule<{
        open(png: string, appId: string): Promise<boolean>;
      }>("ReceiptStories");
      return stories ? await stories.open(png, appId) : false;
    }
    if (!(await Share.isPackageInstalled("com.instagram.android")).isInstalled)
      return false;
    const result = await Share.shareSingle({
      social: Social.InstagramStories,
      appId,
      backgroundImage: url,
      useInternalStorage: true,
    });
    return result.success === true;
  } catch {
    return false;
  }
}

export async function exportReceipt(
  date: string,
  png: string,
  action: ReceiptAction,
  design: ReceiptDesign,
): Promise<ReceiptOutcome> {
  if (design !== "paper" && getAccess().status === "loading") await initBilling();
  if (!canExportDesign(design, getAccess())) return "locked";
  if (Platform.OS === "web") return exportOnWeb(date, png, action);
  return (await deliverReceipt(date, png, action)) ? "exported" : "cancelled";
}

async function deliverReceipt(
  date: string,
  png: string,
  action: ReceiptAction,
) {
  const { Directory, File, Paths, Asset, requestPermissionsAsync, Share } =
    nativeModules();
  const directory = new Directory(Paths.cache, "calorie-receipts");
  directory.create({ idempotent: true });
  for (const entry of directory.list()) {
    if (
      entry instanceof File &&
      Date.now() - (entry.modificationTime ?? Date.now()) >= cacheLifetime
    ) {
      remove(entry);
    }
  }

  const suffix = Math.random().toString(36).slice(2);
  const file = new File(directory, `calorie-${date}-${suffix}.png`);
  let handedOff = false;
  try {
    file.create();
    file.write(png, { encoding: "base64" });
    if (action === "save") {
      if (Platform.OS === "ios" || Number(Platform.Version) < 29) {
        const permission = await requestPermissionsAsync(true, ["photo"]);
        if (!permission.granted) throw new ReceiptPermissionError();
      }
      await Asset.create(file.uri);
      return true;
    }
    handedOff = await shareReceipt(
      action === "stories"
        ? () => openInstagramStories(file.uri, png)
        : undefined,
      async () =>
        (
          await Share.open({
            url: file.uri,
            type: "image/png",
            failOnCancel: false,
            useInternalStorage: true,
          })
        ).success === true,
    );
    return handedOff;
  } finally {
    // Android share recipients can open the content URI after the chooser resolves.
    if (handedOff) setTimeout(() => remove(file), cacheLifetime);
    else remove(file);
  }
}

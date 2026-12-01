"use no memo";
// 런처가 앱을 깨우거나 접시가 바뀔 때 마지막으로 저장한 내용을 그린다.
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  FlexWidget,
  ImageWidget,
  TextWidget,
  requestWidgetUpdate,
  type WidgetTaskHandler,
} from "react-native-android-widget";
import { foodById } from "../data/foods";
import { snapshotKey, type Snapshot } from "./snapshot";

function render(name: string, snapshot: Snapshot | null) {
  const small = name === "PlateSmall";
  const locked =
    !small &&
    (!snapshot?.pro ||
      (snapshot.proExpiresAt != null && snapshot.proExpiresAt <= Date.now()));
  const food = snapshot?.foods[0];
  const thumb = name === "PlateLarge" ? 76 : 30;
  // 런처가 자정 갱신을 지연해도 이전 접시를 오늘 기록으로 오인하지 않도록 일자를 고정한다.
  const title = snapshot ? snapshot.date + " 접시" : "오늘의 접시";
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: locked ? "calorie://paywall" : "calorie://" }}
      style={{
        width: "match_parent",
        height: "match_parent",
        flexDirection: "column",
        justifyContent: "center",
        padding: 10,
        borderRadius: 18,
        backgroundColor: "#FFF7E9",
      }}
    >
      <TextWidget
        text={locked ? "접시 위젯 · Pro" : title}
        style={{ fontSize: 13, color: "#62452E" }}
      />
      <TextWidget
        text={
          locked
            ? "Pro로 열기"
            : snapshot
              ? "잔량 " + snapshot.percent + "%"
              : "접시 열기"
        }
        style={{
          fontSize: small ? 19 : 25,
          color: "#432B1D",
          fontWeight: "bold",
        }}
      />
      {!locked && food && (
        <FlexWidget style={{ flexDirection: "row", alignItems: "center" }}>
          <ImageWidget
            image={foodById(food.id).icon}
            imageWidth={thumb}
            imageHeight={thumb}
          />
          <TextWidget
            text={food.name}
            maxLines={1}
            truncate="END"
            style={{ fontSize: 13, color: "#62452E" }}
          />
        </FlexWidget>
      )}
      {!locked && !food && (
        <TextWidget
          text="비어 있는 접시"
          style={{ fontSize: 12, color: "#62452E" }}
        />
      )}
      {!small && !locked && snapshot && (
        <TextWidget
          text={snapshot.remaining + " kcal 남음"}
          style={{ fontSize: 14, color: "#62452E" }}
        />
      )}
    </FlexWidget>
  );
}
export const widgetTask: WidgetTaskHandler = async ({
  widgetAction,
  widgetInfo,
  renderWidget,
}) => {
  if (widgetAction === "WIDGET_DELETED") return;
  const raw = await AsyncStorage.getItem(snapshotKey);
  let snapshot: Snapshot | null = null;
  if (raw) {
    try {
      snapshot = JSON.parse(raw);
    } catch {
      /* 읽을 수 없는 캐시는 빈 접시로 표시한다. */
    }
  }
  renderWidget(render(widgetInfo.widgetName, snapshot));
};
export async function updateWidgets(snapshot: Snapshot) {
  await AsyncStorage.setItem(snapshotKey, JSON.stringify(snapshot));
  await Promise.all(
    ["PlateSmall", "PlateMedium", "PlateLarge"].map((widgetName) =>
      requestWidgetUpdate({
        widgetName,
        renderWidget: () => render(widgetName, snapshot),
      }),
    ),
  );
}

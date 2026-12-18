// 완료 내역을 영수증으로 미리 보고 저장하거나 공유한다.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Skia, loadData, type SkTypeface } from "@shopify/react-native-skia";
import {
  receiptData,
  receiptEncouragement,
  type ReceiptData,
} from "../src/receipt/receiptData";
import {
  receiptLayout,
  receiptWidth,
  renderReceipt,
} from "../src/receipt/renderReceipt";
import {
  exportReceipt,
  ReceiptPermissionError,
  type ReceiptAction,
} from "../src/receipt/exportReceipt";
import { canExportDesign, type ReceiptDesign } from "../src/receipt/designs";
import { useDayLog } from "../src/store/useDayLog";
import { usePro } from "../src/store/usePro";
import { Button, Page } from "../src/ui/Controls";
import { color, space, styles as s } from "../src/ui/theme";
import { burnDisplay } from "../src/data/burnDisplay";
import { skiaReady } from "../src/burn/webgl";
import { demoReceiptNotice, fatEstimateNotice } from "../src/legal/notices";

export default function Receipt() {
  const { date: param } = useLocalSearchParams<{ date?: string }>();
  const book = useDayLog();
  const date = param ?? book.date;
  const data = useMemo(() => receiptData(book, date), [book, date]);

  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>태우기 영수증</Text>
        <Button
          label="닫기"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
        />
      </View>
      {data ? (
        <ReceiptPreview data={data} demo={book.settings.demo} />
      ) : (
        <View style={s.body}>
          <Text style={s.text}>이 날짜에 태우기를 완료한 음식이 없어요.</Text>
        </View>
      )}
    </Page>
  );
}

function ReceiptPreview({ data, demo }: { data: ReceiptData; demo: boolean }) {
  const [theme, setTheme] = useState<ReceiptDesign>("paper");
  const [fontError, setFontError] = useState(false);
  const [font, setFont] = useState<SkTypeface>();
  const [busy, setBusy] = useState(false);
  // 웹에서는 알림 창이 뜨지 않아 화면 안에 결과를 적어 준다.
  const [notice, setNotice] = useState<string>();
  const access = usePro();
  const unlocked = canExportDesign(theme, access);
  const inFlight = useRef(false);
  const [attempt, retry] = useState(0);
  const aspect = receiptWidth / receiptLayout(data).height;
  const [preview, setPreview] = useState<{
    data: ReceiptData;
    theme: ReceiptDesign;
    png: string | null;
  }>();
  useEffect(() => {
    let active = true;
    setFontError(false);
    loadData(require("../src/receipt/ReceiptKorean.ttf"), (data) =>
      Skia.Typeface.MakeFreeTypeFaceFromData(data),
    )
      .then((typeface) => {
        if (!active) return;
        if (typeface) setFont(typeface);
        else setFontError(true);
      })
      .catch(() => {
        if (active) setFontError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    if (!font) return;
    try {
      setPreview({ data, theme, png: renderReceipt(data, font, theme) });
    } catch {
      setPreview({ data, theme, png: null });
    }
  }, [attempt, data, font, theme]);

  const png =
    preview?.data === data && preview.theme === theme ? preview.png : undefined;
  const burn = burnDisplay(data.total);
  const foodCount = data.foods.reduce((sum, food) => sum + food.qty, 0);
  const previewLabel = [
    `${data.date} 태우기 영수증`,
    burn.hasBurn ? `완료 음식 합계 ${burn.spokenKcal}` : `완료 음식 ${foodCount}개`,
    burn.fatGrams === null
      ? null
      : `에너지 환산 체지방 약 ${burn.fatGrams}그램 상당. ${fatEstimateNotice}`,
    receiptEncouragement,
  ]
    .filter(Boolean)
    .join(". ");
  function tell(
    message: string,
    title: string,
    detail?: string,
  ) {
    if (Platform.OS === "web") setNotice(message);
    else Alert.alert(title, detail);
  }

  async function run(action: ReceiptAction) {
    if (demo || !png || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setNotice(undefined);
    try {
      const outcome = await exportReceipt(data.date, png, action, theme);
      if (outcome === "locked")
        tell(
          "강불 디자인은 영수증 팩을 구매하면 저장할 수 있어요.",
          "강불 디자인을 사용하려면 영수증 팩이 필요해요.",
        );
      if (outcome === "exported" && action === "save")
        tell(
          "영수증 이미지를 내려받았어요. 같은 그림을 앱에서 사진첩에 저장할 수 있어요.",
          "영수증을 사진에 저장했어요.",
        );
      if (outcome === "unsupported")
        tell(
          action === "stories"
            ? "이 웹 미리보기에서는 인스타그램 스토리 공유가 지원되지 않아요. 앱에서 이용해 주세요"
            : "이 웹 미리보기에서는 이미지 저장이 지원되지 않아요. 앱에서 이용해 주세요",
          action === "stories"
            ? "이 웹 미리보기에서는 인스타그램 스토리 공유가 지원되지 않아요."
            : "이 웹 미리보기에서는 이미지 저장이 지원되지 않아요.",
        );
    } catch (error) {
      if (error instanceof ReceiptPermissionError) {
        tell(
          "사진 저장 권한이 필요해요. 기기 설정에서 사진 저장을 허용해 주세요.",
          "사진 저장 권한이 필요해요.",
          "기기 설정에서 사진 저장을 허용해 주세요.",
        );
      } else {
        tell(
          Platform.OS === "web"
            ? "이 웹 미리보기에서는 이미지 저장이 지원되지 않아요. 앱에서 이용해 주세요"
            : "잠시 후 다시 시도해 주세요.",
          action === "save"
            ? "영수증을 저장하지 못했어요."
            : "영수증을 공유하지 못했어요.",
          Platform.OS === "web"
            ? "이 웹 미리보기에서는 이미지 저장이 지원되지 않아요. 앱에서 이용해 주세요"
            : "잠시 후 다시 시도해 주세요.",
        );
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[s.body, { paddingVertical: space.md }]}
      >
        <View style={s.row}>
          <Button
            wide
            label="종이 영수증"
            selected={theme === "paper"}
            onPress={() => setTheme("paper")}
          />
          <Button
            wide
            label={
              canExportDesign("blue", access)
                ? "강불 영수증"
                : "강불 · 팩 미리보기"
            }
            selected={theme === "blue"}
            onPress={() => setTheme("blue")}
          />
        </View>
        {fontError || png === null ? (
          <>
            <Text style={s.text}>
              {Platform.OS === "web" && !skiaReady()
                ? "이 브라우저에서는 영수증 그림을 만들 수 없어요. 앱에서 저장해 주세요."
                : "영수증 미리보기를 만들지 못했어요."}
            </Text>
            <Button
              label="다시 만들기"
              onPress={() => retry((value) => value + 1)}
            />
          </>
        ) : !png ? (
          <ActivityIndicator
            color={color.accent}
            accessibilityLabel="영수증 만드는 중"
          />
        ) : (
          <>
            <Image
              accessible
              accessibilityLabel={previewLabel}
              source={{ uri: `data:image/png;base64,${png}` }}
              style={{
                width: "100%",
                maxWidth: 380,
                alignSelf: "center",
                aspectRatio: aspect,
                borderRadius: space.sm,
              }}
            />
            {demo ? (
              <Text accessibilityLiveRegion="polite" style={s.muted}>
                {demoReceiptNotice}
              </Text>
            ) : !unlocked ? (
              <Text style={s.muted}>
                강불 디자인은 Pro 또는 디자인 팩으로 열려요. 종이 디자인은 언제든
                무료로 저장하고 공유할 수 있어요.
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
      {png && !fontError && !demo && (
        <View
          style={[
            s.body,
            {
              gap: space.xs,
              paddingVertical: space.sm,
              borderTopWidth: 1,
              borderColor: color.line,
            },
          ]}
        >
          {!!notice && (
            <Text accessibilityLiveRegion="polite" style={s.muted}>
              {notice}
            </Text>
          )}
          {busy ? (
            <ActivityIndicator
              color={color.accent}
              accessibilityLabel="영수증 내보내는 중"
            />
          ) : !unlocked ? (
            <Button
              primary
              label="영수증 디자인 팩 보기"
              onPress={() =>
                router.push({
                  pathname: "/paywall",
                  params: { product: "receipt" },
                })
              }
            />
          ) : (
            <>
              <Button primary label="사진에 저장" onPress={() => void run("save")} />
              <View style={s.row}>
                <Button wide label="인스타그램 스토리" onPress={() => void run("stories")} />
                <Button wide label="다른 앱으로 공유" onPress={() => void run("share")} />
              </View>
              {!access.pro && <Button label="Pro 혜택과 디자인 팩 보기" onPress={() => router.push("/paywall")} />}
            </>
          )}
        </View>
      )}
    </>
  );
}

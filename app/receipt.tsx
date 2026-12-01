// 완료 내역을 영수증으로 미리 보고 저장하거나 공유한다.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Skia, loadData, type SkTypeface } from "@shopify/react-native-skia";
import { receiptData, type ReceiptData } from "../src/receipt/receiptData";
import {
  receiptHeight,
  receiptWidth,
  renderReceipt,
} from "../src/receipt/renderReceipt";
import {
  exportReceipt,
  ReceiptPermissionError,
  type ReceiptAction,
} from "../src/receipt/exportReceipt";
import { useDayLog } from "../src/store/useDayLog";
import { usePro } from "../src/store/usePro";
import { Button, Page } from "../src/ui/Controls";
import { color, space, styles as s } from "../src/ui/theme";
import { demoReceiptNotice } from "../src/legal/notices";

export default function Receipt() {
  const { date: param } = useLocalSearchParams<{ date?: string }>();
  const book = useDayLog();
  const { pro, receipt } = usePro();
  const date = param ?? book.date;
  const entitled = pro || receipt;
  const data = useMemo(
    () => (entitled ? receiptData(book, date) : null),
    [book, date, entitled],
  );

  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>소각 영수증</Text>
        <Button
          label="닫기"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
        />
      </View>
      {!entitled ? (
        <View style={s.body}>
          <Text style={s.text}>
            영수증 팩이나 Pro로 소각 영수증을 만들 수 있어.
          </Text>
          <Button
            label="영수증 팩과 Pro 보기"
            onPress={() => router.push("/paywall")}
          />
        </View>
      ) : data ? (
        <ReceiptPreview data={data} demo={book.settings.demo} />
      ) : (
        <View style={s.body}>
          <Text style={s.text}>이 날짜에 소각 완료한 음식이 없어.</Text>
        </View>
      )}
    </Page>
  );
}

function ReceiptPreview({ data, demo }: { data: ReceiptData; demo: boolean }) {
  const [theme, setTheme] = useState<"paper" | "blue">("paper");
  const [fontError, setFontError] = useState(false);
  const [font, setFont] = useState<SkTypeface>();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [attempt, retry] = useState(0);
  const [preview, setPreview] = useState<{
    data: ReceiptData;
    theme: "paper" | "blue";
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
  async function run(action: ReceiptAction) {
    if (!png || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      await exportReceipt(data.date, png, action);
      if (action === "save") Alert.alert("영수증을 사진에 저장했어.");
    } catch (error) {
      if (error instanceof ReceiptPermissionError) {
        Alert.alert(
          "사진 저장 권한이 필요해.",
          "기기 설정에서 사진 저장을 허용해 줘.",
        );
      } else {
        Alert.alert(
          action === "save"
            ? "영수증을 저장하지 못했어."
            : "영수증을 공유하지 못했어.",
          "잠시 후 다시 시도해 줘.",
        );
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[s.body, { paddingVertical: space.md }]}>
      <View style={s.row}>
        <Button
          wide
          label="종이 영수증"
          primary={theme === "paper"}
          onPress={() => setTheme("paper")}
        />
        <Button
          wide
          label="강불 영수증"
          primary={theme === "blue"}
          onPress={() => setTheme("blue")}
        />
      </View>
      {fontError || png === null ? (
        <>
          <Text style={s.text}>영수증 미리보기를 만들지 못했어.</Text>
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
            accessibilityLabel={`${data.date} 소각 영수증, 완료 음식 합계 ${Math.round(data.total)} 킬로칼로리`}
            source={{ uri: `data:image/png;base64,${png}` }}
            style={{
              width: "100%",
              maxWidth: 380,
              alignSelf: "center",
              aspectRatio: receiptWidth / receiptHeight,
              borderRadius: space.sm,
            }}
          />
          {demo ? (
            <Text accessibilityLiveRegion="polite" style={s.muted}>
              {demoReceiptNotice}
            </Text>
          ) : busy ? (
            <ActivityIndicator
              color={color.accent}
              accessibilityLabel="영수증 내보내는 중"
            />
          ) : (
            <>
              <Button
                primary
                label="사진에 저장"
                onPress={() => void run("save")}
              />
              <View style={s.row}>
                <Button
                  wide
                  label="인스타그램 스토리"
                  onPress={() => void run("stories")}
                />
                <Button
                  wide
                  label="다른 앱으로 공유"
                  onPress={() => void run("share")}
                />
              </View>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

// 구독과 영구 팩의 혜택, 구매, 복원, 구독 관리를 보여준다.
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  initBilling,
  openBillingLegalLink,
  openSubscriptionManagement,
  purchasePlan,
  restoreBilling,
} from "../src/billing";
import {
  entitlementFor,
  type PlanId,
  type PurchaseOutcome,
} from "../src/billing/model";
import { usePro } from "../src/store/usePro";
import { Button, Page } from "../src/ui/Controls";
import { Mascot } from "../src/ui/Mascot";
import { color, space, styles as s } from "../src/ui/theme";

const product: Record<PlanId, { title: string; period: string }> = {
  monthly: { title: "월간 구독", period: "/ 월" },
  yearly: { title: "연간 구독", period: "/ 년" },
  receipt: { title: "영수증 디자인 팩", period: " · 일회성 구매" },
};
const outcomes: Record<PurchaseOutcome, string> = {
  completed: "구매 권한이 적용되었어요.",
  cancelled: "결제를 취소했어요.",
  pending:
    "스토어에서 결제 승인을 기다리고 있어요. 승인되면 이용 권한이 적용돼요.",
  "restore-required":
    "스토어에 이미 구매한 상품이 있어요. 구매 내역 복원을 눌러 주세요.",
  failed:
    "구매를 확인하지 못했어요. 결제 내역이 있다면 구매 내역 복원을 눌러 주세요.",
};

export default function Paywall() {
  const billing = usePro();
  const { product: focus } = useLocalSearchParams<{ product?: string }>();
  const receiptOnly = focus === "receipt";
  const [notice, setNotice] = useState("");
  const working = billing.busy || billing.status === "loading";

  useEffect(() => {
    void initBilling();
  }, []);

  function purchaseCard(id: PlanId) {
    const item = product[id];
    const plan = billing.plans.find((candidate) => candidate.id === id);
    const owned = billing[entitlementFor(id)];
    const pending = billing.pending.some(
      (pendingId) => entitlementFor(pendingId) === entitlementFor(id),
    );
    const available =
      !working && billing.status === "ready" && !!plan && !owned && !pending;
    const trial =
      !!plan?.trial && !owned && !pending && billing.status === "ready";
    const label = owned
      ? "이용 중"
      : pending
        ? "승인 대기 중"
        : !plan
          ? "현재 이용 불가"
          : trial
            ? "7일 무료 체험 시작"
            : id === "receipt"
              ? "팩 구매"
              : "구독하기";

    return (
      <View key={id} style={local.plan}>
        <Text style={s.tag}>{item.title}</Text>
        {plan && (
          <Text style={s.muted}>
            {plan.price}
            {item.period}
          </Text>
        )}
        {trial && (
          <Text style={s.muted}>
            7일 무료 체험이 끝나면 연 {plan.price}에 자동 갱신돼요.
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.title + " " + label}
          accessibilityState={{ disabled: !available, busy: billing.busy }}
          disabled={!available}
          onPress={async () => {
            setNotice("");
            setNotice(outcomes[await purchasePlan(id)]);
          }}
          style={({ pressed }) => [
            s.button,
            available && s.primary,
            pressed && local.pressed,
          ]}
        >
          <Text style={[s.buttonText, available && s.white]}>{label}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Page>
      <View style={s.bar}>
        <Text accessibilityRole="header" style={s.title}>
          {receiptOnly ? "영수증 디자인 팩" : "칼로리 Pro"}
        </Text>
        <Button label="닫기" onPress={() => router.back()} />
      </View>
      <ScrollView contentContainerStyle={[s.body, local.content]}>
        {billing.mode === "mock" && (
          <Text style={s.muted}>개발용 모의 결제</Text>
        )}
        {!receiptOnly && (
          <View style={s.block}>
            <View style={[s.row, { gap: space.sm }]}>
              <Mascot name="burger" size={60} />
              <View style={{ flex: 1, gap: space.tiny }}>
                <Text accessibilityRole="header" style={s.head}>
                  Pro 구독
                </Text>
                <Text style={s.text}>
                  중형·대형 접시 위젯으로 홈 화면을 꾸미고, 진열장에서 전체
                  기록을 볼 수 있어요.
                </Text>
                <Text style={s.muted}>주간·월간 리포트는 준비 중이에요.</Text>
              </View>
            </View>
            {purchaseCard("monthly")}
            {purchaseCard("yearly")}
            <Text style={s.muted}>
              구독은 취소하기 전까지 자동으로 갱신돼요. 스토어 계정에서 언제든
              관리할 수 있어요.
            </Text>
          </View>
        )}
        <View style={s.block}>
          <Text accessibilityRole="header" style={s.head}>
            추가 영수증 디자인
          </Text>
          <Text style={s.text}>
            기본 종이 디자인은 횟수 제한 없이 무료로 저장하고 공유할 수 있어요.
            디자인 팩을 한 번 구매하면 강불 테마로도 저장하고 공유할 수 있어요.
          </Text>
          {purchaseCard("receipt")}
        </View>
        {working && (
          <ActivityIndicator
            color={color.accent}
            accessibilityLabel="스토어 확인 중"
          />
        )}
        {billing.status === "unavailable" && (
          <Text style={s.muted}>
            현재 이 환경에서 스토어 결제를 사용할 수 없어요.
          </Text>
        )}
        {billing.status === "error" && (
          <>
            <Text accessibilityLiveRegion="polite" style={s.muted}>
              스토어 정보를 확인하지 못했어요.
            </Text>
            <Button
              label="스토어 다시 확인"
              onPress={() => {
                void initBilling();
              }}
            />
          </>
        )}
        {notice !== "" && (
          <Text accessibilityLiveRegion="polite" style={s.text}>
            {notice}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{
            disabled: working || billing.status === "unavailable",
          }}
          disabled={working || billing.status === "unavailable"}
          style={s.button}
          onPress={async () => {
            setNotice("");
            const result = await restoreBilling();
            setNotice(
              result === "restored"
                ? "구매 내역을 복원했어요."
                : result === "empty"
                  ? "이 스토어 계정에서 복원할 구매 내역이 없어요."
                  : "구매 내역을 복원하지 못했어요. 잠시 후 다시 시도해 주세요.",
            );
          }}
        >
          <Text style={s.buttonText}>구매 내역 복원</Text>
        </Pressable>
        {!receiptOnly &&
          billing.mode === "store" &&
          !working &&
          billing.status !== "unavailable" && (
            <Button
              label="스토어에서 구독 관리"
              onPress={async () => {
                if (!(await openSubscriptionManagement()))
                  setNotice("스토어 구독 관리 화면을 열지 못했어요.");
              }}
            />
          )}
        <View style={local.legal}>
          <Button
            label="이용약관"
            onPress={async () => {
              if (!(await openBillingLegalLink("terms")))
                setNotice("현재 이용약관 링크를 열 수 없어요.");
            }}
          />
          <Button
            label="개인정보 처리방침"
            onPress={async () => {
              if (!(await openBillingLegalLink("privacy")))
                setNotice("현재 개인정보 처리방침 링크를 열 수 없어요.");
            }}
          />
        </View>
      </ScrollView>
    </Page>
  );
}

const local = StyleSheet.create({
  content: { paddingVertical: space.md, paddingBottom: space.xl },
  plan: {
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: color.line,
    gap: space.xs,
  },
  pressed: { opacity: 0.75 },
  legal: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
});

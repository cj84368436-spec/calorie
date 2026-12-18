// 구독과 영구 팩의 혜택, 가격, 구매, 복원, 구독 관리를 보여준다.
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
  buyable,
  entitlementFor,
  priceLabel,
  type Plan,
  type PlanId,
  type PurchaseOutcome,
} from "../src/billing/model";
import { usePro } from "../src/store/usePro";
import { Button, Page } from "../src/ui/Controls";
import { measure } from "../src/qaMetrics";
import { WidgetPreview } from "../src/ui/WidgetPreview";
import { Mascot } from "../src/ui/Mascot";
import { Tag } from "../src/ui/Tag";
import { color, space, styles as s } from "../src/ui/theme";

const product: Record<PlanId, { title: string }> = {
  monthly: { title: "월간 구독" },
  yearly: { title: "연간 구독" },
  receipt: { title: "영수증 디자인 팩" },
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
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState("");
  const working = billing.busy || billing.status === "loading";
  const trialPlan = !billing.pro && billing.plans.find(plan => plan.id === "yearly" && plan.trial);

  useEffect(() => {
    measure("offer");
    void initBilling();
  }, []);

  function purchaseCard(id: PlanId) {
    const item = product[id];
    const plan: Plan | undefined = billing.plans.find(
      (candidate) => candidate.id === id,
    );
    const owned = billing[entitlementFor(id)] || (id === "receipt" && billing.pro);
    const pending = billing.pending.some(
      (pendingId) => entitlementFor(pendingId) === entitlementFor(id),
    );
    const purchasable = buyable(plan) && billing.status === "ready";
    const available = !working && purchasable && !owned && !pending;
    // 무료 체험은 결제를 할 수 없는 환경에서도 조건으로 보여 준다.
    const trial = !!plan?.trial && id === "yearly" && !owned && !pending;
    const label = owned
      ? id === "receipt" && billing.pro && !billing.receipt ? "Pro에 포함" : "이용 중"
      : pending
        ? "승인 대기 중"
        : !purchasable
          ? billing.status === "ready"
            ? "지금 구매할 수 없어요"
            : "앱에서 구매"
          : trial
            ? "7일 무료 체험 시작"
            : id === "receipt"
              ? "팩 구매"
              : "구독하기";

    return (
      <View key={id} style={[local.plan, id === "yearly" && local.annual]}>
        <View style={[s.row, { flexWrap: "wrap" }]}>
          <Text style={s.tag}>{item.title}</Text>
          {trial && <Tag text="7일 무료체험" />}
        </View>
        {plan && <Text style={s.head}>{priceLabel(plan)}</Text>}
        {trial && (
          <Text style={s.muted}>
            {plan?.source === "list" ? "체험 대상인 경우 " : ""}7일 후 {priceLabel(plan!)} 자동 갱신
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.title + " " + label}
          accessibilityState={{ disabled: !available, busy: billing.busy }}
          disabled={!available}
          onPress={async () => {
            setNotice("");
            measure("checkout");
            if (trial) measure("trialOfferCheckout");
            const result = await purchasePlan(id);
            if (result==="completed") measure("entitled");
            if (result==="failed" || result==="cancelled") measure(result==="failed" ? "failed" : "cancel");
            setNotice(outcomes[result]);
          }}
          style={({ pressed }) => [
            s.button,
            available && (id === "yearly" || receiptOnly) && s.primary,
            pressed && local.pressed,
          ]}
        >
          <Text style={[s.buttonText, available && (id === "yearly" || receiptOnly) && s.white]}>{label}</Text>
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
              <Mascot name="burger" size={80} />
              <View style={{ flex: 1, gap: space.tiny }}>
                <Text accessibilityRole="header" style={s.head}>
                  {billing.pro ? "Pro 이용 중" : "Pro 구독"}
                </Text>
                <Text style={s.text}>소형은 무료 · 중형과 대형은 Pro</Text>
                <Text style={s.text}>진열장 전체 기록 (무료는 최근 60개)</Text>
                <Text style={s.text}>강불 영수증 저장과 공유</Text>
              </View>
            </View>
            <Button label={preview ? "미리보기 접기" : "홈 화면 위젯 미리보기"} onPress={()=>{if (!preview) measure("preview"); setPreview(!preview);}} />
            {preview && <WidgetPreview/>}
            {purchaseCard("yearly")}
            {purchaseCard("monthly")}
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
            종이는 무료예요. 강불 디자인은 Pro에 포함되며, 단건으로 사면 구독 없이 계속 쓸 수 있어요.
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
            지금은 결제할 수 없어요. 표시된 금액은 기준 가격이며 실제 가격은 Google Play에서 확인해 주세요.
          </Text>
        )}
        {trialPlan && !receiptOnly && (
          <Text style={s.small}>
            무료 체험 대상 여부는 Google Play에서 확인해 주세요.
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
  annual: { backgroundColor: color.paper, borderRadius: 20, padding: 16, borderWidth: 2, borderColor: color.accent, borderTopWidth: 2, borderTopColor: color.accent },
  plan: {
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: color.line,
    gap: space.xs,
  },
  pressed: { opacity: 0.75 },
  legal: { flexDirection: "row", flexWrap: "wrap", gap: space.xs },
});

// 스토어 응답에서 상품과 접근 권한을 판별하는 규칙을 제공한다.
export type PlanId = "monthly" | "yearly" | "receipt";
export type Access = { pro: boolean; receipt: boolean };
// store: 스토어가 확인한 상품, mock: 개발용 모의 결제, list: 스토어를 못 읽었을 때의 표시용 가격
export type PlanSource = "store" | "mock" | "list";
export type Plan = {
  id: PlanId;
  price: string;
  trial: boolean;
  source: PlanSource;
};

// 스토어 상품을 읽지 못하는 환경(웹 미리보기·오프라인·심사용 빌드)에서도
// 판매 가격과 무료 체험 조건이 화면에 남도록 하는 기본값이다.
export const listPrices: Record<PlanId, { price: string; period: string; trial: boolean }> = {
  monthly: { price: "4,900원", period: "월", trial: false },
  yearly: { price: "19,900원", period: "연", trial: true },
  receipt: { price: "1,900원", period: "1회", trial: false },
};

// 스토어 상품이 있으면 그 가격을, 없으면 목록 가격을 채워 언제나 세 상품이 보이게 한다.
export function withListPrices(storePlans: ReadonlyArray<Plan>): Plan[] {
  return (Object.keys(listPrices) as PlanId[]).map<Plan>((id) => {
    const listed = listPrices[id];
    const stored = storePlans.find((plan) => plan.id === id);
    return (
      stored ?? {
        id,
        price: listed.price,
        trial: listed.trial,
        source: "list" as const,
      }
    );
  });
}

// 실제로 결제할 수 있는 상품인지(스토어 또는 개발용 모의 결제)를 구분한다.
export function buyable(plan: Plan | undefined): boolean {
  return !!plan && plan.source !== "list";
}

// "월 4,900원" / "₩4,900 / 월"처럼 가격과 기간을 한 줄로 만든다.
export function priceLabel(plan: Plan): string {
  const period = listPrices[plan.id].period;
  return plan.source === "list"
    ? `${period} ${plan.price}`
    : `${plan.price} / ${period}`;
}

export const packageIds: Record<PlanId, string> = {
  monthly: "$rc_monthly",
  yearly: "$rc_annual",
  receipt: "receipt_pack",
};

export const emptyAccess: Access = { pro: false, receipt: false };

export function entitlementFor(id: PlanId): keyof Access {
  return id === "receipt" ? "receipt" : "pro";
}

export function readAccess(
  active: Readonly<Record<string, { isActive: boolean }>>,
): Access {
  return {
    pro: active.pro?.isActive === true,
    receipt: active.receipt?.isActive === true,
  };
}

export function hasSevenDayTrial(
  eligible: boolean,
  price: number,
  period: string,
  cycles: number,
) {
  return (
    eligible &&
    price === 0 &&
    cycles === 1 &&
    (period === "P7D" || period === "P1W")
  );
}

export async function iosAnnualOffer(
  intro: { price: number; period: string; cycles: number } | null | undefined,
  isEligible: () => Promise<boolean>,
): Promise<{ trial: boolean } | undefined> {
  if (!intro) return { trial: false };
  if (!hasSevenDayTrial(true, intro.price, intro.period, intro.cycles)) return undefined;
  try {
    return { trial: await isEligible() };
  } catch {
    return { trial: false };
  }
}

export type PurchaseOutcome =
  "completed" | "cancelled" | "pending" | "restore-required" | "failed";

export function purchaseError(error: unknown): PurchaseOutcome {
  if (typeof error !== "object" || error === null) return "failed";
  const code = "code" in error ? String(error.code) : null;
  if (
    ("userCancelled" in error && error.userCancelled === true) ||
    code === "1"
  )
    return "cancelled";
  if (code === "20") return "pending";
  if (code === "6") return "restore-required";
  return "failed";
}

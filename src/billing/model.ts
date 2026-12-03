// 스토어 응답에서 상품과 접근 권한을 판별하는 규칙을 제공한다.
export type PlanId = "monthly" | "yearly" | "receipt";
export type Access = { pro: boolean; receipt: boolean };
export type Plan = { id: PlanId; price: string; trial: boolean };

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

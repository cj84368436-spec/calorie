// RevenueCat 상품, 스토어 구매, 복원과 접근 권한 갱신을 연결한다.
import { AppState, Linking, Platform } from "react-native";
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  PRODUCT_CATEGORY,
  PRODUCT_TYPE,
  RECURRENCE_MODE,
  type CustomerInfo,
  type PurchasesPackage,
  type SubscriptionOption,
} from "react-native-purchases";
import {
  emptyAccess,
  entitlementFor,
  hasSevenDayTrial,
  packageIds,
  purchaseError,
  readAccess,
  type Access,
  type Plan,
  type PlanId,
  type PurchaseOutcome,
} from "./model";
import { legalUrlFor } from "../legal/links";

type BillingSnapshot = Access & {
  mode: "store" | "mock";
  status: "loading" | "ready" | "unavailable" | "error";
  plans: Plan[];
  pending: PlanId[];
  busy: boolean;
  proExpiresAt: number | null;
};

type StorePlan = Plan & { pkg: PurchasesPackage; option?: SubscriptionOption };
const mockPlans: Plan[] = [
  { id: "monthly", price: "₩4,900", trial: false },
  { id: "yearly", price: "₩19,900", trial: true },
  { id: "receipt", price: "₩1,900", trial: false },
];

let snapshot: BillingSnapshot = {
  ...emptyAccess,
  proExpiresAt: null,
  mode: "store",
  status: "loading",
  plans: [],
  pending: [],
  busy: false,
};
let configured = false;
let listening = false;
let storePlans: StorePlan[] = [];
let storePending: PlanId[] = [];
let storeInfo: CustomerInfo | undefined;
let mockAccess = emptyAccess;
let refresh: Promise<void> | undefined;
let expiryTimer: ReturnType<typeof setTimeout> | undefined;
let lastStoreStatus: BillingSnapshot["status"] = "loading";
const listeners = new Set<() => void>();

export function getAccess() {
  return snapshot;
}

export function subscribeBilling(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function publish(update: Partial<BillingSnapshot>) {
  snapshot = { ...snapshot, ...update };
  listeners.forEach((listener) => listener());
}

function applyCustomerInfo(info: CustomerInfo) {
  if (
    storeInfo &&
    Date.parse(info.requestDate) < Date.parse(storeInfo.requestDate)
  )
    return;
  storeInfo = info;
  const expires = info.entitlements.active.pro?.expirationDateMillis ?? null;
  const access = readAccess(info.entitlements.active);
  if (expires !== null && expires <= Date.now()) access.pro = false;
  storePending = storePending.filter((id) => !access[entitlementFor(id)]);
  if (snapshot.mode === "store")
    publish({ ...access, proExpiresAt: expires, pending: storePending });

  clearTimeout(expiryTimer);
  const remaining = expires == null ? 0 : expires - Date.now();
  if (remaining > 0) {
    expiryTimer = setTimeout(
      () => {
        if (
          expires !== null &&
          expires <= Date.now() &&
          snapshot.mode === "store"
        )
          publish({ pro: false });
        void refreshBilling();
      },
      Math.min(remaining + 500, 2_147_483_647),
    );
  }
}

async function loadPlans(): Promise<StorePlan[]> {
  const offerings = await Purchases.getOfferings();
  const packages = offerings.current?.availablePackages ?? [];
  const annual = packages.find((pkg) => pkg.identifier === packageIds.yearly);
  const intro = annual?.product.introPrice;
  const annualProductId = annual?.product.identifier;
  const checkIntro =
    Platform.OS === "ios" &&
    intro &&
    hasSevenDayTrial(true, intro.price, intro.period, intro.cycles);
  const eligibility =
    checkIntro && annualProductId
      ? await Purchases.checkTrialOrIntroductoryPriceEligibility([
          annualProductId,
        ]).catch(() => null)
      : null;
  const annualStatus = annualProductId
    ? eligibility?.[annualProductId]?.status
    : undefined;
  const trialEligible =
    annualStatus === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE;
  const trialIneligible =
    annualStatus === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE;
  return (Object.keys(packageIds) as PlanId[]).flatMap<StorePlan>((id) => {
    const pkg = packages.find((item) => item.identifier === packageIds[id]);
    if (!pkg) return [];
    const product = pkg.product;
    if (id === "receipt") {
      const isOneTime =
        product.productCategory === PRODUCT_CATEGORY.NON_SUBSCRIPTION &&
        product.productType !== PRODUCT_TYPE.CONSUMABLE;
      return isOneTime && product.priceString
        ? [{ id, pkg, price: product.priceString, trial: false }]
        : [];
    }

    const period = id === "monthly" ? "P1M" : "P1Y";
    if (
      product.productCategory !== PRODUCT_CATEGORY.SUBSCRIPTION ||
      product.subscriptionPeriod !== period
    )
      return [];

    if (Platform.OS === "android") {
      const options = product.subscriptionOptions ?? [];
      const base = options.find(
        (option) =>
          option.isBasePlan &&
          !option.isPrepaid &&
          !option.installmentsInfo &&
          option.fullPricePhase?.billingPeriod.iso8601 === period &&
          option.fullPricePhase.recurrenceMode === RECURRENCE_MODE.INFINITE_RECURRING,
      );
      const trial =
        id === "yearly"
          ? options.find((option) => {
              const free = option.freePhase;
              return (
                base &&
                option.tags.includes("trial-7-days") &&
                !option.isBasePlan &&
                option.storeProductId === base.storeProductId &&
                !option.isPrepaid &&
                !option.installmentsInfo &&
                option.pricingPhases.length === 2 &&
                option.fullPricePhase?.billingPeriod.iso8601 === period &&
                option.fullPricePhase.recurrenceMode ===
                  RECURRENCE_MODE.INFINITE_RECURRING &&
                option.fullPricePhase.price.amountMicros ===
                  base.fullPricePhase?.price.amountMicros &&
                option.fullPricePhase.price.currencyCode ===
                  base.fullPricePhase?.price.currencyCode &&
                free &&
                free.recurrenceMode !== RECURRENCE_MODE.INFINITE_RECURRING &&
                hasSevenDayTrial(
                  true,
                  free.price.amountMicros,
                  free.billingPeriod.iso8601,
                  free.recurrenceMode === RECURRENCE_MODE.NON_RECURRING
                    ? 1
                    : (free.billingCycleCount ?? 0),
                )
              );
            })
          : undefined;
      const option = trial ?? base;
      const price = option?.fullPricePhase?.price.formatted;
      return price && option
        ? [{ id, pkg, option, price, trial: !!trial }]
        : [];
    }

    const expectedType =
      product.productType === PRODUCT_TYPE.AUTO_RENEWABLE_SUBSCRIPTION ||
      product.productType === PRODUCT_TYPE.UNKNOWN;
    const expectedIntro =
      !product.introPrice ||
      (id === "yearly" && checkIntro && (trialEligible || trialIneligible));
    return expectedType &&
      expectedIntro &&
      !product.installmentsInfo &&
      product.priceString
      ? [
          {
            id,
            pkg,
            price: product.priceString,
            trial: id === "yearly" && trialEligible,
          },
        ]
      : [];
  });
}

function publishCatalog(status: BillingSnapshot["status"]) {
  lastStoreStatus = status;
  if (snapshot.mode === "store") {
    publish({
      status,
      plans: storePlans.map(({ id, price, trial }) => ({ id, price, trial })),
    });
  }
}

export async function refreshBilling(): Promise<void> {
  if (!configured || snapshot.mode === "mock") return;
  if (!refresh) {
    refresh = (async () => {
      const [customer, catalog] = await Promise.allSettled([
        Purchases.invalidateCustomerInfoCache()
          .then(() => Purchases.getCustomerInfo())
          .then(applyCustomerInfo),
        loadPlans().then((plans) => {
          storePlans = plans;
        }),
      ]);
      if (catalog.status === "rejected") storePlans = [];
      publishCatalog(
        catalog.status === "rejected" || customer.status === "rejected"
          ? "error"
          : "ready",
      );
    })().finally(() => {
      refresh = undefined;
    });
  }
  await refresh;
}

export async function initBilling() {
  if (!configured) {
    const apiKey = (
      Platform.OS === "ios"
        ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY
        : Platform.OS === "android"
          ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY
          : undefined
    )?.trim();
    const prefix = Platform.OS === "ios" ? "appl_" : "goog_";
    if (!apiKey?.startsWith(prefix)) {
      publishCatalog("unavailable");
      return;
    }
    try {
      Purchases.configure({ apiKey });
      configured = true;
    } catch {
      publishCatalog("unavailable");
      return;
    }
  }
  if (!listening) {
    listening = true;
    Purchases.addCustomerInfoUpdateListener(applyCustomerInfo);
    AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshBilling();
    });
  }
  await refreshBilling();
}

export async function setBillingMock(enabled: boolean) {
  if (!__DEV__ || snapshot.busy || (snapshot.mode === "mock") === enabled)
    return;
  if (enabled) {
    publish({
      mode: "mock",
      status: "ready",
      ...mockAccess,
      proExpiresAt: null,
      plans: mockPlans,
      pending: [],
    });
    return;
  }
  publish({
    mode: "store",
    status: lastStoreStatus,
    ...emptyAccess,
    proExpiresAt: null,
    plans: storePlans.map(({ id, price, trial }) => ({ id, price, trial })),
    pending: storePending,
  });
  if (storeInfo) applyCustomerInfo(storeInfo);
  await initBilling();
}

export async function purchasePlan(id: PlanId): Promise<PurchaseOutcome> {
  const entitlement = entitlementFor(id);
  if (snapshot.busy) return "failed";
  if (snapshot[entitlement]) return "completed";
  if (
    snapshot.pending.some(
      (pendingId) => entitlementFor(pendingId) === entitlement,
    )
  )
    return "pending";
  if (__DEV__ && snapshot.mode === "mock") {
    mockAccess = { ...mockAccess, [entitlement]: true };
    publish(mockAccess);
    return "completed";
  }
  const plan = storePlans.find((candidate) => candidate.id === id);
  if (!configured || !plan || snapshot.status !== "ready") return "failed";
  publish({ busy: true });
  try {
    const result = plan.option
      ? await Purchases.purchaseSubscriptionOption(plan.option)
      : await Purchases.purchasePackage(plan.pkg);
    applyCustomerInfo(result.customerInfo);
    return snapshot[entitlement] ? "completed" : "failed";
  } catch (error) {
    const outcome = purchaseError(error);
    if (outcome === "pending" && !snapshot[entitlement]) {
      storePending = [...storePending, id];
      publish({ pending: storePending });
    }
    return snapshot[entitlement] && outcome === "pending"
      ? "completed"
      : outcome;
  } finally {
    publish({ busy: false });
  }
}

export async function restoreBilling(): Promise<
  "restored" | "empty" | "failed"
> {
  if (snapshot.busy) return "failed";
  if (__DEV__ && snapshot.mode === "mock")
    return mockAccess.pro || mockAccess.receipt ? "restored" : "empty";
  if (!configured) return "failed";
  publish({ busy: true });
  try {
    applyCustomerInfo(await Purchases.restorePurchases());
    return snapshot.pro || snapshot.receipt ? "restored" : "empty";
  } catch {
    return "failed";
  } finally {
    publish({ busy: false });
  }
}

export async function openSubscriptionManagement() {
  if (snapshot.mode !== "store" || !configured) return false;
  const fallback =
    Platform.OS === "ios"
      ? "https://apps.apple.com/account/subscriptions"
      : "https://play.google.com/store/account/subscriptions";
  try {
    await Linking.openURL(storeInfo?.managementURL ?? fallback);
    return true;
  } catch {
    return false;
  }
}

export async function openBillingLegalLink(kind: "terms" | "privacy") {
  try {
    await Linking.openURL(legalUrlFor(kind));
    return true;
  } catch {
    return false;
  }
}

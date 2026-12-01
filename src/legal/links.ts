// 약관·개인정보처리방침 주소는 공개 HTTPS 주소를 우선하고 저장소 페이지로 대체한다.
export const legalDefaults = {
  privacy: "https://cj84368436-spec.github.io/calorie/privacy.html",
  terms: "https://cj84368436-spec.github.io/calorie/terms.html",
} as const;

export type LegalKind = keyof typeof legalDefaults;

const httpsUrl = /^https:\/\/[^\s]+$/i;

export function legalUrl(kind: LegalKind, override?: string | null) {
  const value = override?.trim();
  return value && httpsUrl.test(value) ? value : legalDefaults[kind];
}

// Expo는 EXPO_PUBLIC_ 접두사 변수를 빌드 시 코드에 그대로 넣는다.
export function privacyUrl(override = process.env.EXPO_PUBLIC_PRIVACY_URL) {
  return legalUrl("privacy", override);
}

export function termsUrl(override = process.env.EXPO_PUBLIC_TERMS_URL) {
  return legalUrl("terms", override);
}

export function legalUrlFor(kind: LegalKind) {
  return kind === "privacy" ? privacyUrl() : termsUrl();
}

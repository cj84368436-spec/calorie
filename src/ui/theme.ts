// 화면과 셰이더에서 공유하는 색상, 크기, 글꼴, 여백을 정의한다.
import { Platform, StyleSheet } from "react-native";
export const color = {
  paper: "#FFF9F2",
  surface: "#FFFFFF",
  stage: "#FFE6C8",
  ink: "#322820",
  muted: "#706257",
  kcal: "#706257",
  line: "#E9DFD2",
  track: "#E9DED1",
  accent: "#B6380E",
  orange: "#FF6A1A",
  yellow: "#FFC24B",
  blue: "#3FA9FF",
  whiteCore: "#EAF6FF",
  char: "#2B211C",
  ash: "#888581",
  plate: "#FAF5EB",
  rim: "#DACABB",
  shadow: "#BC9E88",
  dark: "#392F33",
  scrim: "#251C1666",
  pale: "#FFEADA",
  success: "#894123",
};
export const space = { tiny: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32 };
export const size = {
  maxWidth: 580,
  header: 60,
  tap: 44,
  gauge: 10,
  tag: 17,
  caption: 12,
  cardW: 96,
  cardH: 132,
  radius: 18,
  stageRatio: 0.50,
  foodWidthRatio: 0.87,
  foodHeightRatio: 0.83,
};
// 웹은 기본값이 글자 단위 줄바꿈이라 한글 단어가 중간에서 끊긴다. 단어 단위로 끊는다.
const keepAll = Platform.OS === "web" ? ({ wordBreak: "keep-all" } as const) : null;

export const styles = StyleSheet.create({
  page: { flex: 1, width: "100%", maxWidth: size.maxWidth, alignSelf: "center", backgroundColor: color.paper },
  body: { paddingHorizontal: space.md, gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
  spread: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bar: {
    height: size.header,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space.md,
  },
  title: { letterSpacing: -0.8, fontSize: 26, fontWeight: "800", color: color.ink, ...keepAll },
  primaryValue: { letterSpacing: -1.1, fontSize: 32, fontWeight: "800", color: color.ink, ...keepAll },
  head: { fontSize: 19, fontWeight: "700", color: color.ink, ...keepAll },
  text: { fontSize: 15, color: color.ink, ...keepAll },
  tag: { fontSize: size.tag, fontWeight: "700", color: color.ink, ...keepAll },
  small: { fontSize: size.caption, color: color.kcal, ...keepAll },
  muted: { fontSize: 14, color: color.muted, ...keepAll },
  block: {
    padding: space.md,
    borderRadius: size.radius,
    backgroundColor: color.surface,
    gap: space.sm,
    borderWidth: 1,
    borderColor: color.line,
  },
  button: {
    minHeight: size.tap,
    borderRadius: size.radius,
    paddingHorizontal: space.md,
    backgroundColor: color.pale,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: color.accent, minHeight: 50 },
  buttonText: { color: color.ink, fontWeight: "700", fontSize: 15, ...keepAll },
  white: { color: color.surface },
  icon: {
    minWidth: size.tap,
    minHeight: size.tap,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: color.rim,
    borderRadius: space.sm,
    color: color.ink,
    minHeight: size.tap,
    paddingHorizontal: space.md,
  },
});
export function rgb(hex: string) {
  return [1, 3, 5]
    .map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(5))
    .join(",");
}

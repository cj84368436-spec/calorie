// 선택한 테마와 한글 글꼴로 영수증 PNG를 그린다.
import {
  ImageFormat,
  PaintStyle,
  Skia,
  type SkTypeface,
} from "@shopify/react-native-skia";
import { foodById } from "../data/foods";
import { color as palette } from "../ui/theme";
import type { ReceiptDesign } from "./designs";
import { receiptEncouragement, type ReceiptData } from "./receiptData";

export const receiptWidth = 1080;
const left = 148;
const right = receiptWidth - left;
const number = (value: number) => Math.round(value).toLocaleString("ko-KR");
const koreanDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${year}년 ${month}월 ${day}일`;
};

// 항목 수에 맞춰 종이 높이를 정해 가운데 빈 종이가 생기지 않게 한다.
export function receiptLayout(receipt: ReceiptData) {
  const compact = receipt.foods.length > 9;
  const rowCount = compact
    ? Math.ceil(receipt.foods.length / 2)
    : receipt.foods.length;
  const rowHeight = compact ? Math.min(53, 530 / Math.max(1, rowCount)) : 60;
  const rowFontSize = compact ? Math.min(30, rowHeight * 0.92) : 36;
  const rowsStart = 646;
  const rowsBottom = rowsStart + Math.max(0, rowCount - 1) * rowHeight + 42;
  const rule1 = rowsBottom + 10;
  const totalY = rule1 + 92;
  const fatY = rule1 + 167;
  const rule2 = rule1 + 205;
  const percentY = rule2 + 52;
  const stepsY = rule2 + 110;
  const stampY = rule2 + 193;
  const encouragementY = rule2 + 308;
  const noticeY = rule2 + 346;
  const paperBottom = noticeY + 46;
  return {
    compact,
    rowCount,
    rowHeight,
    rowFontSize,
    rowsStart,
    rule1,
    totalY,
    fatY,
    rule2,
    percentY,
    stepsY,
    stampY,
    encouragementY,
    noticeY,
    paperBottom,
    height: paperBottom + 156,
  };
}

export function renderReceipt(
  receipt: ReceiptData,
  typeface: SkTypeface,
  theme: ReceiptDesign = "paper",
) {
  const color =
    theme === "paper"
      ? palette
      : {
          ...palette,
          paper: palette.whiteCore,
          dark: "#193752",
          accent: "#145494",
          success: "#145494",
        };
  const layout = receiptLayout(receipt);
  const surface = Skia.Surface.MakeOffscreen(
    receiptWidth,
    layout.height,
  );
  if (!surface) throw new Error("Receipt surface unavailable");
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);

  function fill(hex: string) {
    paint.setColor(Skia.Color(hex));
  }

  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    {
      align = "left",
      ink = color.ink,
      maxWidth = Number.POSITIVE_INFINITY,
    }: {
      align?: "left" | "right" | "center";
      ink?: string;
      maxWidth?: number;
    } = {},
  ) {
    const font = Skia.Font(typeface, size);
    let advance = font
      .getGlyphWidths(font.getGlyphIDs(value))
      .reduce((sum, width) => sum + width, 0);
    if (advance > maxWidth) {
      font.setSize((size * maxWidth) / advance);
      advance = maxWidth;
    }
    fill(ink);
    canvas.drawText(
      value,
      x - (align === "right" ? advance : align === "center" ? advance / 2 : 0),
      y,
      paint,
      font,
    );
  }

  function rule(y: number) {
    fill(color.rim);
    for (let x = left; x <= right - 14; x += 26) {
      canvas.drawRect(Skia.XYWHRect(x, y, 14, 2), paint);
    }
  }

  canvas.clear(Skia.Color(color.dark));
  fill(color.paper);
  canvas.drawRect(
    Skia.XYWHRect(92, 156, 896, layout.paperBottom - 156),
    paint,
  );
  const edge = Skia.PathBuilder.Make();
  for (let x = 92; x < 988; x += 32) {
    edge
      .moveTo(x, 156)
      .lineTo(x + 16, 138)
      .lineTo(x + 32, 156)
      .close();
    edge
      .moveTo(x, layout.paperBottom)
      .lineTo(x + 16, layout.paperBottom + 18)
      .lineTo(x + 32, layout.paperBottom)
      .close();
  }
  canvas.drawPath(edge.detach(), paint);

  const center = receiptWidth / 2;
  text("칼로리", center, 261, 38, { align: "center", ink: color.accent });
  text("태우기 영수증", center, 364, 82, { align: "center" });
  text(koreanDate(receipt.date), center, 437, 37, {
    align: "center",
    ink: color.muted,
  });
  rule(496);

  text("태운 음식", left, 565, 38);
  text("kcal", right, 565, 34, { align: "right", ink: color.muted });
  rule(596);

  receipt.foods.forEach((entry, index) => {
    const secondColumn = index >= layout.rowCount;
    const y = layout.rowsStart + (index % layout.rowCount) * layout.rowHeight;
    const start = secondColumn ? center + 20 : left;
    const end =
      layout.compact && !secondColumn ? center - 20 : right;
    const label =
      foodById(entry.foodId).name + (entry.qty !== 1 ? ` x${entry.qty}` : "");
    text(label, start, y, layout.rowFontSize, {
      maxWidth: (end - start) * 0.73,
    });
    text(number(entry.kcal), end, y, layout.rowFontSize, {
      align: "right",
      maxWidth: (end - start) * 0.25,
    });
  });

  rule(layout.rule1);
  text("태운 칼로리 합계", left, layout.totalY, 43);
  text(`${number(receipt.total)} kcal`, right, layout.totalY + 2, 56, {
    align: "right",
    ink: color.accent,
  });
  text("환산 감량", left, layout.fatY, 35);
  text(`체지방 약 ${number(receipt.fatGrams)}g`, right, layout.fatY, 38, {
    align: "right",
    ink: color.accent,
    maxWidth: 490,
  });
  rule(layout.rule2);
  text("하루 태우기 진행률", left, layout.percentY, 35, { ink: color.muted });
  text(
    `${receipt.percent >= 100 ? 100 : Math.floor(receipt.percent)}%`,
    right,
    layout.percentY,
    38,
    { align: "right" },
  );
  if (receipt.steps !== null) {
    text("걸음 수", left, layout.stepsY, 35, { ink: color.muted });
    text(`${number(receipt.steps)}보`, right, layout.stepsY, 38, {
      align: "right",
    });
  }

  canvas.save();
  canvas.translate(center, layout.stampY);
  canvas.scale(0.85, 0.85);
  canvas.rotate(-7, 0, 0);
  fill(color.success);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(5);
  canvas.drawRRect(
    Skia.RRectXY(Skia.XYWHRect(-239, -53, 478, 108), 15, 15),
    paint,
  );
  paint.setStyle(PaintStyle.Fill);
  text(receipt.percent >= 100 ? "태우기 완료" : "음식 태우기 완료", 0, 22, 54, {
    align: "center",
    ink: color.success,
    maxWidth: 430,
  });
  canvas.restore();

  text(receiptEncouragement, center, layout.encouragementY, 32, {
    align: "center",
  });
  // 영수증에 포함된 한글 글꼴로 읽을 수 있도록 근삿값 기호를 풀어 쓴다.
  text(
    "체지방 1kg당 약 7,700kcal 에너지 소비 기준 추정치",
    center,
    layout.noticeY,
    26,
    { align: "center", ink: color.muted, maxWidth: right - left },
  );

  surface.flush();
  const data = surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG);
  if (!data) throw new Error("Receipt PNG unavailable");
  return data;
}

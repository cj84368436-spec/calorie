// 배달 메뉴와 기존 음식의 기준 분량을 오프라인 일러스트에 연결한다.
import type { Book } from "./rollover";

import deliveryMenus from "./deliveryFoods.json";

const baseFoods = [
  {
    id: "chicken_fried",
    name: "후라이드 치킨",
    cat: "치킨·고기",
    unit: "1조각",
    kcal: 240,
    icon: require("../../assets/foods/chicken_fried.png") as number,
  },
  {
    id: "chicken_yangnyeom",
    name: "양념치킨",
    cat: "치킨·고기",
    unit: "1조각",
    kcal: 280,
    icon: require("../../assets/foods/chicken_yangnyeom.png") as number,
  },
  {
    id: "chicken_gangjeong",
    name: "닭강정",
    cat: "치킨·고기",
    unit: "1컵(150g)",
    kcal: 380,
    icon: require("../../assets/foods/chicken_gangjeong.png") as number,
  },
  {
    id: "samgyeopsal",
    name: "삼겹살",
    cat: "치킨·고기",
    unit: "1인분(200g)",
    kcal: 660,
    icon: require("../../assets/foods/samgyeopsal.png") as number,
  },
  {
    id: "jokbal",
    name: "족발",
    cat: "치킨·고기",
    unit: "1인분(200g)",
    kcal: 520,
    icon: require("../../assets/foods/jokbal.png") as number,
  },
  {
    id: "tteokbokki",
    name: "떡볶이",
    cat: "분식",
    unit: "1인분",
    kcal: 380,
    icon: require("../../assets/foods/tteokbokki.png") as number,
  },
  {
    id: "sundae",
    name: "순대",
    cat: "분식",
    unit: "1인분",
    kcal: 330,
    icon: require("../../assets/foods/sundae.png") as number,
  },
  {
    id: "twigim",
    name: "튀김",
    cat: "분식",
    unit: "3개",
    kcal: 300,
    icon: require("../../assets/foods/twigim.png") as number,
  },
  {
    id: "gimbap",
    name: "김밥",
    cat: "분식",
    unit: "1줄",
    kcal: 480,
    icon: require("../../assets/foods/gimbap.png") as number,
  },
  {
    id: "triangle_gimbap",
    name: "삼각김밥",
    cat: "분식",
    unit: "1개",
    kcal: 190,
    icon: require("../../assets/foods/triangle_gimbap.png") as number,
  },
  {
    id: "mandu",
    name: "만두",
    cat: "분식",
    unit: "4개",
    kcal: 260,
    icon: require("../../assets/foods/mandu.png") as number,
  },
  {
    id: "ramyeon",
    name: "라면",
    cat: "면·중식",
    unit: "1봉",
    kcal: 500,
    icon: require("../../assets/foods/ramyeon.png") as number,
  },
  {
    id: "cup_ramyeon",
    name: "컵라면",
    cat: "면·중식",
    unit: "1개",
    kcal: 370,
    icon: require("../../assets/foods/cup_ramyeon.png") as number,
  },
  {
    id: "jjajang",
    name: "짜장면",
    cat: "면·중식",
    unit: "1그릇",
    kcal: 720,
    icon: require("../../assets/foods/jjajang.png") as number,
  },
  {
    id: "jjambbong",
    name: "짬뽕",
    cat: "면·중식",
    unit: "1그릇",
    kcal: 680,
    icon: require("../../assets/foods/jjambbong.png") as number,
  },
  {
    id: "malatang",
    name: "마라탕",
    cat: "면·중식",
    unit: "1인분",
    kcal: 650,
    icon: require("../../assets/foods/malatang.png") as number,
  },
  {
    id: "pizza",
    name: "피자",
    cat: "양식·패스트푸드",
    unit: "1조각",
    kcal: 280,
    icon: require("../../assets/foods/pizza.png") as number,
  },
  {
    id: "bulgogi_burger",
    name: "불고기버거",
    cat: "양식·패스트푸드",
    unit: "1개",
    kcal: 380,
    icon: require("../../assets/foods/bulgogi_burger.png") as number,
  },
  {
    id: "cheese_burger",
    name: "치즈버거",
    cat: "양식·패스트푸드",
    unit: "1개",
    kcal: 460,
    icon: require("../../assets/foods/cheese_burger.png") as number,
  },
  {
    id: "fries",
    name: "감자튀김",
    cat: "양식·패스트푸드",
    unit: "1봉(M)",
    kcal: 340,
    icon: require("../../assets/foods/fries.png") as number,
  },
  {
    id: "nugget",
    name: "치킨너겟",
    cat: "양식·패스트푸드",
    unit: "5개",
    kcal: 230,
    icon: require("../../assets/foods/nugget.png") as number,
  },
  {
    id: "hotdog",
    name: "핫도그",
    cat: "양식·패스트푸드",
    unit: "1개",
    kcal: 320,
    icon: require("../../assets/foods/hotdog.png") as number,
  },
  {
    id: "street_toast",
    name: "길거리 토스트",
    cat: "양식·패스트푸드",
    unit: "1개",
    kcal: 400,
    icon: require("../../assets/foods/street_toast.png") as number,
  },
  {
    id: "bungeoppang",
    name: "붕어빵",
    cat: "빵·디저트",
    unit: "1개",
    kcal: 150,
    icon: require("../../assets/foods/bungeoppang.png") as number,
  },
  {
    id: "donut",
    name: "도넛",
    cat: "빵·디저트",
    unit: "1개",
    kcal: 310,
    icon: require("../../assets/foods/donut.png") as number,
  },
  {
    id: "croissant",
    name: "크루아상",
    cat: "빵·디저트",
    unit: "1개",
    kcal: 290,
    icon: require("../../assets/foods/croissant.png") as number,
  },
  {
    id: "cake",
    name: "케이크",
    cat: "빵·디저트",
    unit: "1조각",
    kcal: 350,
    icon: require("../../assets/foods/cake.png") as number,
  },
  {
    id: "macaron",
    name: "마카롱",
    cat: "빵·디저트",
    unit: "1개",
    kcal: 100,
    icon: require("../../assets/foods/macaron.png") as number,
  },
  {
    id: "cookie",
    name: "쿠키",
    cat: "빵·디저트",
    unit: "2개",
    kcal: 200,
    icon: require("../../assets/foods/cookie.png") as number,
  },
  {
    id: "churros",
    name: "츄러스",
    cat: "빵·디저트",
    unit: "1개",
    kcal: 250,
    icon: require("../../assets/foods/churros.png") as number,
  },
  {
    id: "chips",
    name: "감자칩",
    cat: "과자·아이스크림",
    unit: "1봉(60g)",
    kcal: 330,
    icon: require("../../assets/foods/chips.png") as number,
  },
  {
    id: "chocolate_bar",
    name: "초콜릿바",
    cat: "과자·아이스크림",
    unit: "1개",
    kcal: 250,
    icon: require("../../assets/foods/chocolate_bar.png") as number,
  },
  {
    id: "icecream_cone",
    name: "아이스크림콘",
    cat: "과자·아이스크림",
    unit: "1개",
    kcal: 250,
    icon: require("../../assets/foods/icecream_cone.png") as number,
  },
  {
    id: "tanghulu",
    name: "탕후루",
    cat: "과자·아이스크림",
    unit: "1개",
    kcal: 210,
    icon: require("../../assets/foods/tanghulu.png") as number,
  },
  {
    id: "americano",
    name: "아메리카노(아이스)",
    cat: "음료·주류",
    unit: "1잔",
    kcal: 10,
    icon: require("../../assets/foods/americano.png") as number,
  },
  {
    id: "cafe_latte",
    name: "카페라떼",
    cat: "음료·주류",
    unit: "1잔",
    kcal: 180,
    icon: require("../../assets/foods/cafe_latte.png") as number,
  },
  {
    id: "vanilla_latte",
    name: "바닐라라떼",
    cat: "음료·주류",
    unit: "1잔",
    kcal: 250,
    icon: require("../../assets/foods/vanilla_latte.png") as number,
  },
  {
    id: "milk_tea",
    name: "밀크티",
    cat: "음료·주류",
    unit: "1잔",
    kcal: 350,
    icon: require("../../assets/foods/milk_tea.png") as number,
  },
  {
    id: "cola",
    name: "콜라",
    cat: "음료·주류",
    unit: "500ml",
    kcal: 210,
    icon: require("../../assets/foods/cola.png") as number,
  },
  {
    id: "beer",
    name: "맥주",
    cat: "음료·주류",
    unit: "500ml",
    kcal: 200,
    icon: require("../../assets/foods/beer.png") as number,
  },
];
export type Food = (typeof baseFoods)[number];
const icons = new Map(baseFoods.map((food) => [food.id, food.icon]));
// 배달 메뉴는 같은 그림을 돌려쓰지 않고 메뉴마다 자기 그림을 쓴다.
const menuIcons: Record<string, number> = {
  rose_tteokbokki: require("../../assets/foods/rose_tteokbokki.png") as number,
  cheese_balls: require("../../assets/foods/cheese_balls.png") as number,
  whole_chicken: require("../../assets/foods/whole_chicken.png") as number,
  gopchang_makchang: require("../../assets/foods/gopchang.png") as number,
  bossam: require("../../assets/foods/bossam.png") as number,
  tonkatsu: require("../../assets/foods/tonkatsu.png") as number,
  jeyuk_deopbap: require("../../assets/foods/jeyuk_deopbap.png") as number,
  guobaorou: require("../../assets/foods/guobaorou.png") as number,
  brown_sugar_bubble_tea: require("../../assets/foods/brown_sugar_bubble_tea.png") as number,
  croffle: require("../../assets/foods/croffle.png") as number,
};
const deliveryFoods = deliveryMenus.map(({ iconId, ...food }) => ({
  ...food,
  icon:
    menuIcons[food.id] ??
    icons.get(iconId) ??
    (require("../../assets/foods/custom.png") as number),
}));
export const foods: Food[] = [...deliveryFoods, ...baseFoods];
export type UnknownFood = Omit<Food, "kcal"> & { kcal: null };
export type DisplayFood = Food | UnknownFood;

const byId = new Map(foods.map((food) => [food.id, food]));

function serving(id: string, unit: string, kcal: number): Food {
  return { ...catalogFood(id), id: "starter_" + id, unit, kcal };
}

function catalogFood(id: string): Food {
  const food = byId.get(id);
  if (!food) throw new Error("Unknown catalog food: " + id);
  return food;
}

// 이전 온보딩에서 저장된 소분 메뉴도 같은 ID·분량으로 복원한다.
const legacyServings = [
  serving("chocolate_bar", "¼개", 63),
  serving("cookie", "1개", 100),
  serving("cola", "250ml", 105),
  serving("nugget", "3개", 138),
  serving("pizza", "½조각", 140),
];
for (const food of legacyServings) byId.set(food.id, food);

export const starterFoods: Food[] = [
  catalogFood("malatang"),
  ...deliveryFoods,
  catalogFood("pizza"),
];

const unknownFood: UnknownFood = {
  id: "unknown",
  name: "알 수 없는 음식",
  unit: "",
  cat: "기타",
  kcal: null,
  icon: require("../../assets/foods/unknown.png") as number,
};
const customIcon = require("../../assets/foods/custom.png") as number;
const customPrefix = "custom:";
export const customFoodNameLimit = 40;

export function makeCustomFood(rawName: string, kcal: number): Food | undefined {
  const name = rawName.trim();
  if (
    !name ||
    name.length > customFoodNameLimit ||
    !Number.isSafeInteger(kcal) ||
    kcal < 1 ||
    kcal > 9999
  )
    return undefined;
  try {
    const id = customPrefix + kcal + ":" + encodeURIComponent(name);
    return { id, name, kcal, unit: "1인분", cat: "직접 입력", icon: customIcon };
  } catch {
    return undefined;
  }
}

export function foodById(id: string): DisplayFood {
  const indexed = byId.get(id);
  if (indexed) return indexed;
  if (typeof id === "string" && id.startsWith(customPrefix)) {
    const parts = id.split(":");
    if (parts.length === 3) {
      try {
        const food = makeCustomFood(decodeURIComponent(parts[2]), Number(parts[1]));
        if (food?.id === id) return food;
      } catch {
        return unknownFood;
      }
    }
  }
  return unknownFood;
}

export function foodCalorieLabel(food: DisplayFood) {
  return food.kcal === null ? "칼로리 확인 필요" : food.kcal + " kcal";
}

// 검색어는 공백과 대소문자를 무시하고 이름 안에서 찾는다.
export function searchKey(value: string) {
  return value.normalize("NFC").toLowerCase().replace(/\s/g, "");
}

export function searchFoods<T extends { name: string }>(list: T[], query: string) {
  const term = searchKey(query);
  return term
    ? list.filter((item) => searchKey(item.name).includes(term))
    : list;
}

// 이월된 잔량 대신 실제로 마지막에 담았던 분량을 찾는다.
export function lastServing(days: Book["days"]) {
  for (const date of Object.keys(days).sort().reverse()) {
    const items = days[date].items;
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (
        item.days === 0 &&
        !item.discarded &&
        foodById(item.foodId).kcal !== null
      )
        return item;
    }
  }
}

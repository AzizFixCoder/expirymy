import { Icon, type IconName } from "../components/ui";

export type Food = {
  id: number;
  name: string;
  detail: string;
  qty: number;
  unit: string;
  price: number;
  days: number | null;
  kind: IconName;
  color: string;
};

export const initialFoods: Food[] = [
  {
    id: 1,
    name: "Roti wholemeal",
    detail: "Gardenia · Pantry",
    qty: 4,
    unit: "slices",
    price: 3.2,
    days: 1,
    kind: "bread",
    color: "bread",
  },
  {
    id: 2,
    name: "Telur kampung",
    detail: "Fresh eggs · Fridge",
    qty: 10,
    unit: "pcs",
    price: 8.5,
    days: 2,
    kind: "egg",
    color: "egg",
  },
  {
    id: 3,
    name: "Susu segar",
    detail: "Farm Fresh · Fridge",
    qty: 500,
    unit: "ml",
    price: 6.5,
    days: 3,
    kind: "milk",
    color: "milk",
  },
  {
    id: 4,
    name: "Baby spinach",
    detail: "Vegetables · Fridge",
    qty: 200,
    unit: "g",
    price: 4.9,
    days: -1,
    kind: "leaf",
    color: "green",
  },
  {
    id: 5,
    name: "Carrots",
    detail: "Vegetables · Fridge",
    qty: 3,
    unit: "pcs",
    price: 2.8,
    days: 7,
    kind: "carrot",
    color: "bread",
  },
  {
    id: 6,
    name: "Greek yogurt",
    detail: "Dairy · Fridge",
    qty: 1,
    unit: "tub",
    price: 7.9,
    days: null,
    kind: "milk",
    color: "milk",
  },
];

export const navItems: { path: string; label: string; icon: IconName }[] = [
  { path: "/dashboard", label: "Home", icon: "home" },
  { path: "/inventory", label: "Stock", icon: "stock" },
  { path: "/recipes", label: "AI Chef", icon: "chef" },
  { path: "/reports", label: "Reports", icon: "chart" },
];

export function Status({ days }: { days: number | null }) {
  return (
    <span
      className={`status ${days === null ? "review" : days < 0 ? "expired" : days <= 3 ? "soon" : "fresh"}`}
    >
      <span className="status-dot" />
      {days === null
        ? "Review later"
        : days < 0
          ? "Expired"
          : days <= 3
            ? `Expires in ${days} ${days === 1 ? "day" : "days"}`
            : "Fresh"}
    </span>
  );
}

export function FoodArt({ food }: { food: Food }) {
  return (
    <div className={`food-art ${food.color}`}>
      <Icon name={food.kind} size={38} />
    </div>
  );
}

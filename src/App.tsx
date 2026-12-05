import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { recommendRecipes, type ChefRecipe } from "./ai/chef";
import { matchFood } from "./ai/foodDictionary";
import {
  clearLearning,
  learnCooked,
  learnFromSaved,
  learningSummary,
  loadLearning,
  memoryFrom,
  saveLearning,
  type LearningData,
} from "./ai/learning";
import type { ReceiptRow } from "./ai/receiptParser";
import { askCloud, scanReceipt, type ScanResult } from "./ai/receiptScanner";
import type { ScanQuality } from "./ai/scanQuality";

/** A review row; scanId marks rows from one scan, so a re-read can replace them. */
type Row = ReceiptRow & { scanId?: number };

const emptyRow = (): Row => ({
  name: "",
  qty: "1",
  unit: "pcs",
  cost: "",
  date: "",
  unknown: true,
});

type ScanState =
  | { status: "idle" }
  | { status: "scanning"; stage: string; percent: number }
  | {
      status: "done";
      found: number;
      matched: number;
      quality: ScanQuality;
      total: number | null;
      source: "device" | "cloud";
      canAskCloud: boolean;
      cloudNote?: string;
    }
  | { status: "error"; message: string; canAskCloud?: boolean; cloudNote?: string };

type IconName =
  | "home"
  | "stock"
  | "chef"
  | "chart"
  | "leaf"
  | "plus"
  | "arrow"
  | "chevron"
  | "settings"
  | "clock"
  | "check"
  | "trash"
  | "edit"
  | "search"
  | "users"
  | "camera"
  | "upload"
  | "close"
  | "sun"
  | "help"
  | "logout"
  | "bread"
  | "egg"
  | "milk"
  | "carrot";
function Icon({
  name,
  size = 22,
  ...props
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
      </>
    ),
    stock: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M4 10h16M8 6v1m0 6v3" />
      </>
    ),
    chef: (
      <>
        <path d="M7 16v5h10v-5M7 16h10l1-5a4 4 0 1 0-2-7 4 4 0 0 0-8 0 4 4 0 1 0-2 7zM9 17h6" />
      </>
    ),
    chart: (
      <>
        <path d="M4 3v18h17M8 16v-5m5 5V7m5 9V4" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C9 2 3 6 5 14c2 8 15 7 15-11ZM4 21 15 9M9 15v-5m0 5h5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    chevron: <path d="m7 9 5 5 5-5" />,
    settings: (
      <>
        <path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 2-1 4 2 4-3v-4l2-2-2-4-3-1-1-3z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v6m4-6v6" />
      </>
    ),
    edit: (
      <>
        <path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14z" />
      </>
    ),
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="7" r="3" />
        <path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2" />
      </>
    ),
    camera: (
      <>
        <path d="m8 5 1-2h6l1 2h5v15H3V5z" />
        <circle cx="12" cy="12" r="4" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
      </>
    ),
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 8a3 3 0 0 1 6 1c0 2-3 2-3 5m0 3v.1" />
      </>
    ),
    logout: (
      <>
        <path d="M9 3H3v18h6m5-14 5 5-5 5M8 12h13" />
      </>
    ),
    bread: (
      <>
        <path d="M6 10C0 8 4 2 12 3s11 6 6 8v10H6Z" />
        <path d="m10 8 1-2m3 3 1-2" />
      </>
    ),
    egg: <path d="M19 15a7 7 0 0 1-14 0C5 9 9 2 12 2s7 7 7 13Z" />,
    milk: (
      <>
        <path d="M7 2h9v5l3 4v11H5V7zM7 7h9M5 11h14M9 15h6v4H9z" />
      </>
    ),
    carrot: (
      <>
        <path d="m6 8 10 7L3 22zm8 4 5-9m-3 10 6-6M14 6l-2-4" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

type Food = {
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
const initialFoods: Food[] = [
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
type Activity = {
  name: string;
  action: string;
  food: string;
  time: string;
  type: string;
  initials: string;
};
const initialActivity: Activity[] = [
  {
    name: "Aina",
    action: "added",
    food: "Susu segar",
    time: "10 min ago",
    type: "ADD",
    initials: "A",
  },
  {
    name: "You",
    action: "used 2 slices of",
    food: "Roti wholemeal",
    time: "1 hour ago",
    type: "CONSUME",
    initials: "Y",
  },
  {
    name: "Ayah",
    action: "added",
    food: "Telur kampung",
    time: "2 hours ago",
    type: "ADD",
    initials: "A",
  },
];
const navItems: { path: string; label: string; icon: IconName }[] = [
  { path: "/dashboard", label: "Home", icon: "home" },
  { path: "/inventory", label: "Stock", icon: "stock" },
  { path: "/recipes", label: "AI Chef", icon: "chef" },
  { path: "/reports", label: "Reports", icon: "chart" },
];
function Status({ days }: { days: number | null }) {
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
function FoodArt({ food }: { food: Food }) {
  return (
    <div className={`food-art ${food.color}`}>
      <Icon name={food.kind} size={38} />
    </div>
  );
}
function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: string;
  className?: string;
  type?: "button" | "submit";
}) {
  return (
    <button type={type} onClick={onClick} className={`button ${variant} ${className}`}>
      {children}
    </button>
  );
}
function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const el = ref.current;
    el?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && el) {
        const items = el.querySelectorAll<HTMLElement>(
          'button, input, select, a[href], [tabindex="0"]',
        );
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-heading">
          <h2>{title}</h2>
          <button className="text-button" onClick={onClose}>
            <Icon name="close" size={18} /> Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState(
    window.location.pathname === "/" ? "/dashboard" : window.location.pathname,
  );
  const [foods, setFoods] = useState(initialFoods);
  const [activity, setActivity] = useState(initialActivity);
  const [kitchen, setKitchen] = useState("Rumah Kita");
  const [kitchens, setKitchens] = useState(["Rumah Kita", "My personal kitchen"]);
  const [switcher, setSwitcher] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState<
    "use" | "discard" | "edit" | "cook" | "create" | "join" | null
  >(null);
  const [selected, setSelected] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [editName, setEditName] = useState("");
  const [newKitchen, setNewKitchen] = useState("");
  const [openRecipe, setOpenRecipe] = useState("");
  const [cooking, setCooking] = useState<ChefRecipe | null>(null);
  const [time, setTime] = useState("All recipes");
  const [importMode, setImportMode] = useState("Scan receipt");
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const lastScan = useRef<{ id: number; file: File; result: ScanResult } | null>(null);
  const [fileName, setFileName] = useState("");
  const [scan, setScan] = useState<ScanState>({ status: "idle" });
  const [learning, setLearning] = useState<LearningData>(() => loadLearning());
  const updateLearning = (next: LearningData) => {
    saveLearning(next);
    setLearning(next);
  };
  const [used, setUsed] = useState<Record<number, number>>({});
  const [savedTotals, setSavedTotals] = useState({
    consumed: 18,
    wasted: 2,
    value: 42.8,
    wasteValue: 5.6,
  });
  const uploadRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const fn = () => setPage(window.location.pathname);
    window.addEventListener("popstate", fn);
    return () => window.removeEventListener("popstate", fn);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(id);
  }, [toast]);
  const navigate = (path: string) => {
    window.history.pushState({}, "", path);
    setPage(path);
    setSwitcher(false);
    window.scrollTo(0, 0);
  };
  const soon = foods
    .filter((f) => f.days !== null && f.days >= 0 && f.days <= 3)
    .sort((a, b) => a.days! - b.days!);
  const log = (action: string, food: string, type: string) =>
    setActivity((a) => [
      { name: "You", action, food, time: "Just now", type, initials: "Y" },
      ...a,
    ]);
  const openAction = (food: Food, action: "use" | "discard" | "edit") => {
    setSelected(food);
    setQuantity(action === "use" ? Math.min(1, food.qty) : food.qty);
    setEditName(food.name);
    setModal(action);
  };
  const saveStock = () => {
    if (!selected || quantity <= 0 || (modal !== "edit" && quantity > selected.qty)) return;
    if (modal === "edit") {
      if (!editName.trim()) return;
      setFoods((fs) =>
        fs.map((f) => (f.id === selected.id ? { ...f, name: editName.trim(), qty: quantity } : f)),
      );
      setToast("Item updated");
    } else {
      const isUse = modal === "use";
      setFoods((fs) =>
        fs
          .map((f) => (f.id === selected.id ? { ...f, qty: f.qty - quantity } : f))
          .filter((f) => f.qty > 0),
      );
      log(
        `${isUse ? "used" : "discarded"} ${quantity} ${selected.unit} of`,
        selected.name,
        isUse ? "CONSUME" : "DISCARD",
      );
      setSavedTotals((t) => ({
        ...t,
        [isUse ? "consumed" : "wasted"]: t[isUse ? "consumed" : "wasted"] + 1,
        [isUse ? "value" : "wasteValue"]:
          t[isUse ? "value" : "wasteValue"] + (selected.price * quantity) / selected.qty,
      }));
      setToast(`${selected.name} ${isUse ? "used" : "discarded"}. Stock updated.`);
    }
    setModal(null);
  };
  // AI Chef: ranks the recipe dataset against the kitchen, soonest-to-expire first.
  const recipes = useMemo(
    () => recommendRecipes(foods, 6, { cooked: learning.cooked }),
    [foods, learning.cooked],
  );
  const maxMinutes = time === "15 min or less" ? 15 : time === "30 min or less" ? 30 : Infinity;
  const shownRecipes = recipes.filter((r) => r.minutes <= maxMinutes);
  const startCook = (r: ChefRecipe) => {
    setCooking(r);
    setUsed(
      Object.fromEntries(
        r.ingredients
          .filter((i) => i.foodId !== null)
          .map((i) => [i.foodId!, Math.min(i.qty, foods.find((f) => f.id === i.foodId)?.qty ?? 0)]),
      ),
    );
    setModal("cook");
  };
  /** Show a scan's rows for review, replacing rows from an earlier reading of the same photo. */
  const showScan = (file: File, result: ScanResult) => {
    const previous = lastScan.current?.file === file ? lastScan.current.id : undefined;
    const id = Date.now();
    lastScan.current = { id, file, result };
    if (!result.rows.length) {
      setScan({
        status: "error",
        message:
          "We couldn’t find any groceries on this receipt. Try a sharper, flatter photo in good light, or add the items yourself.",
        canAskCloud: result.source === "device",
      });
      return;
    }
    // Keep items typed by hand and from other receipts; drop the blank starter row.
    setRows((rs) => [
      ...rs.filter((r) => r.name.trim() && (previous === undefined || r.scanId !== previous)),
      ...result.rows.map((r) => ({ ...r, scanId: id })),
    ]);
    setScan({
      status: "done",
      found: result.rows.length,
      matched: result.rows.filter((r) => !r.unknown).length,
      quality: result.quality,
      total: result.total.matches ? result.total.receipt : null,
      source: result.source,
      canAskCloud: result.source === "device" && result.quality.needsSecondOpinion,
    });
  };
  const handleReceipt = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setScan({ status: "scanning", stage: "Preparing photo", percent: 0 });
    try {
      const result = await scanReceipt(
        file,
        (p) => setScan({ status: "scanning", ...p }),
        memoryFrom(learning),
      );
      showScan(file, result);
      if (result.rows.length) {
        setToast(`${result.rows.length} items found. Please check each one before saving.`);
      }
    } catch (err) {
      setScan({
        status: "error",
        message: err instanceof Error ? err.message : "Something went wrong reading this photo.",
      });
    } finally {
      input.value = ""; // allow choosing the same photo again
    }
  };
  /** Second opinion from the free cloud reader; the on-device result stays if it can't help. */
  const askCloudNow = async () => {
    const last = lastScan.current;
    if (!last || (scan.status !== "done" && scan.status !== "error")) return;
    const before = scan;
    setScan({ status: "scanning", stage: "Asking the cloud reader", percent: 60 });
    try {
      const result = await askCloud(last.file, last.result, memoryFrom(learning));
      if (result === last.result) {
        setScan({
          ...before,
          canAskCloud: false,
          cloudNote: "The cloud reader didn’t find anything better. Please check the items below.",
        });
      } else {
        showScan(last.file, result);
        setToast("The cloud reader double-checked this receipt.");
      }
    } catch (err) {
      setScan({
        ...before,
        canAskCloud: false,
        cloudNote: err instanceof Error ? err.message : "The cloud reader isn’t available right now.",
      });
    }
  };
  const confirmCook = () => {
    if (!cooking) return;
    const deductions = Object.entries(used).filter(
      ([id, q]) => q > 0 && foods.some((f) => f.id === +id && q <= f.qty),
    );
    if (!deductions.length) {
      setToast("Enter at least one quantity used.");
      return;
    }
    if (
      Object.entries(used).some(
        ([id, q]) => q < 0 || q > (foods.find((f) => f.id === +id)?.qty ?? 0),
      )
    )
      return;
    setFoods((fs) =>
      fs.map((f) => ({ ...f, qty: f.qty - (used[f.id] || 0) })).filter((f) => f.qty > 0),
    );
    log("cooked", cooking.title, "CONSUME");
    updateLearning(learnCooked(learning, cooking.id));
    setSavedTotals((t) => ({
      ...t,
      consumed: t.consumed + deductions.length,
      value:
        t.value +
        deductions.reduce((sum, [id, q]) => {
          const f = foods.find((f) => f.id === +id)!;
          return sum + (f.price * q) / f.qty;
        }, 0),
    }));
    setModal(null);
    setToast("Meal made, waste saved! Your stock is updated.");
  };
  const saveAll = () => {
    if (rows.some((r) => !r.name.trim() || +r.qty <= 0 || +r.cost < 0 || (!r.unknown && !r.date))) {
      setToast(
        "Please complete each item with a name, quantity, and expiry date or “Review later”.",
      );
      return;
    }
    const added: Food[] = rows.map((r, i) => {
      const entry = matchFood(r.name)?.entry;
      return {
        id: Date.now() + i,
        name: r.name.trim(),
        detail: entry ? `${entry.category} · ${entry.storage}` : "Just added · Kitchen",
        qty: +r.qty,
        unit: r.unit,
        price: +r.cost || 0,
        // Parse as local midnight: "YYYY-MM-DD" alone is read as UTC, which is
        // a day off in Malaysia (UTC+8).
        days: r.unknown
          ? null
          : Math.round(
              (new Date(`${r.date}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) /
                86400000,
            ),
        kind: entry?.icon ?? "stock",
        color: entry?.color ?? "green",
      };
    });
    setFoods((fs) => [...fs, ...added]);
    added.forEach((f) => log("added", f.name, "ADD"));
    // Remember the user's corrections so the next scan gets them right.
    updateLearning(
      learnFromSaved(
        learning,
        rows.map((r, i) => ({
          raw: r.ai?.raw,
          suggested: r.ai?.suggested,
          name: r.name,
          unit: r.unit,
          days: added[i].days,
        })),
      ),
    );
    setRows([emptyRow()]);
    setScan({ status: "idle" });
    setFileName("");
    setToast(`${added.length} ${added.length === 1 ? "item" : "items"} added to your kitchen`);
    navigate("/inventory");
  };
  const activityList = (full = false) => (
    <div className="activity-list">
      {activity.slice(0, full ? 30 : 3).map((a, i) => (
        <div className="activity-item" key={i}>
          <span className={`avatar avatar-${a.initials}`}>{a.initials}</span>
          <div>
            <p>
              <strong>{a.name}</strong> {a.action} <strong>{a.food}</strong>
            </p>
            <span className="activity-time">
              {a.time}
              {full && ` · ${a.type}`}
            </span>
          </div>
          {!full && (
            <span className={`activity-marker ${a.type.toLowerCase()}`}>
              <Icon
                name={a.type === "ADD" ? "plus" : a.type === "DISCARD" ? "trash" : "check"}
                size={15}
              />
            </span>
          )}
        </div>
      ))}
    </div>
  );
  const sectionHead = (title: string, subtitle?: string, action?: ReactNode) => (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
  const isHome =
    page === "/dashboard" ||
    !["/inventory", "/recipes", "/reports", "/settings", "/add"].includes(page);
  return (
    <div className="app">
      <aside className="sidebar">
        <a
          href="/dashboard"
          onClick={(e) => {
            e.preventDefault();
            navigate("/dashboard");
          }}
          className="brand"
          aria-label="ExpiryMY home"
        >
          <img
            className="brand-logo"
            src="/images/expirymy-logo.png"
            alt="ExpiryMY"
            width="720"
            height="160"
          />
          <small>A little care. Less waste.</small>
        </a>
        <span className="nav-caption">YOUR KITCHEN, CONNECTED</span>
        <nav className="side-nav" aria-label="Main navigation">
          {navItems.map((n) => (
            <a
              key={n.path}
              href={n.path}
              className={page === n.path || (isHome && n.path === "/dashboard") ? "active" : ""}
              onClick={(e) => {
                e.preventDefault();
                navigate(n.path);
              }}
            >
              <Icon name={n.icon} />
              <span>{n.label}</span>
              {n.path === "/inventory" && <span className="nav-count">{foods.length}</span>}
              {n.path === "/recipes" && <span className="ai-label">AI</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="little-care">
            <span className="care-icon">
              <Icon name="leaf" size={26} />
            </span>
            <h3>
              Good food deserves
              <br />a second thought.
            </h3>
            <p>
              A little planning makes a<br />
              big difference.
            </p>
            <div className="care-line" />
          </div>
          <button
            className={`sidebar-settings ${page === "/settings" ? "active" : ""}`}
            onClick={() => navigate("/settings")}
          >
            <Icon name="settings" /> Kitchen settings
          </button>
          <div className="sidebar-profile">
            <span className="avatar avatar-Y">N</span>
            <div>
              <strong>Nadia Ahmad</strong>
              <small>Home cook, waste saver</small>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>
      <div className="app-body">
        <a
          className="mobile-brand"
          href="/dashboard"
          aria-label="ExpiryMY home"
          onClick={(e) => {
            e.preventDefault();
            navigate("/dashboard");
          }}
        >
          <img src="/images/expirymy-logo.png" alt="ExpiryMY" width="720" height="160" />
        </a>
        <header className="topbar">
          <div className="kitchen-control">
            <button
              className="kitchen-switch"
              aria-expanded={switcher}
              onClick={() => setSwitcher(!switcher)}
            >
              <Icon name="users" size={19} />
              <span>{kitchen}</span>
              <Icon name="chevron" size={16} />
            </button>
            <span className="header-family">A shared kitchen. A little less waste.</span>
            {switcher && (
              <div className="kitchen-menu">
                {kitchens.map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      setKitchen(k);
                      setSwitcher(false);
                      setToast(`Viewing ${k}${k !== "Rumah Kita" ? " · sample inventory" : ""}`);
                    }}
                  >
                    {k}
                    {k === kitchen && <Icon name="check" size={18} />}
                  </button>
                ))}
                <button onClick={() => navigate("/settings")}>
                  <Icon name="plus" size={18} /> Manage kitchens
                </button>
              </div>
            )}
          </div>
          <button className="header-settings" onClick={() => navigate("/settings")}>
            <Icon name="settings" size={19} />
            <span>Kitchen / Settings</span>
          </button>
        </header>
        <main>
          {isHome && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <Icon name="sun" size={16} /> A FRESH START, EVERY DAY
                  </div>
                  <h1>
                    A happy kitchen starts here<span className="heading-dot">.</span>
                  </h1>
                  <p>A little care for your food. A lot of good for your home.</p>
                </div>
                <span className="date-label">
                  Monday, 12 May <span>Made for your everyday</span>
                </span>
              </div>
              <div className="overview-grid">
                <button
                  className="overview-card amber"
                  onClick={() => {
                    setFilter("Expiring soon");
                    navigate("/inventory");
                  }}
                >
                  <div className="stat-label">
                    <span>Expiring soon</span>
                    <span className="stat-icon">
                      <Icon name="clock" size={21} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {soon.length.toString().padStart(2, "0")}
                    <span>items</span>
                  </div>
                  <div className="stat-foot">
                    A little attention today <Icon name="arrow" size={17} />
                  </div>
                </button>
                <button
                  className="overview-card red"
                  onClick={() => {
                    setFilter("Expired");
                    navigate("/inventory");
                  }}
                >
                  <div className="stat-label">
                    <span>Expired</span>
                    <span className="stat-icon">
                      <Icon name="stock" size={21} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {foods
                      .filter((f) => f.days !== null && f.days < 0)
                      .length.toString()
                      .padStart(2, "0")}
                    <span>item</span>
                  </div>
                  <div className="stat-foot">
                    Time for a kitchen check <Icon name="arrow" size={17} />
                  </div>
                </button>
                <button
                  className="overview-card white"
                  onClick={() => {
                    setFilter("All");
                    navigate("/inventory");
                  }}
                >
                  <div className="stat-label">
                    <span>Total stock</span>
                    <span className="stat-icon">
                      <Icon name="stock" size={21} />
                    </span>
                  </div>
                  <div className="stat-number">
                    {foods.length.toString().padStart(2, "0")}
                    <span>items</span>
                  </div>
                  <div className="stat-foot">
                    Good things in your kitchen <Icon name="arrow" size={17} />
                  </div>
                </button>
              </div>
              <div className="dashboard-columns">
                <div className="dashboard-left">
                  <section>
                    {sectionHead(
                      "Use these first",
                      "Small saves, starting with what’s closest.",
                      <button
                        className="text-button"
                        onClick={() => {
                          setFilter("Expiring soon");
                          navigate("/inventory");
                        }}
                      >
                        View stock <Icon name="arrow" size={17} />
                      </button>,
                    )}
                    <div className="priority-list">
                      {soon.slice(0, 3).map((food) => (
                        <article className="priority-card" key={food.id}>
                          <FoodArt food={food} />
                          <div className="priority-info">
                            <h3>{food.name}</h3>
                            <p>
                              {food.qty} {food.unit}
                              <span className="dot-separator">·</span>
                              {food.detail.split(" · ")[1]}
                            </p>
                            <Status days={food.days} />
                          </div>
                          <div className="priority-actions">
                            <Button variant="outline" onClick={() => openAction(food, "use")}>
                              <Icon name="check" size={17} />
                              Use
                            </Button>
                            <Button
                              variant="sage"
                              onClick={() => {
                                setTime("All recipes");
                                navigate("/recipes");
                              }}
                            >
                              <Icon name="chef" size={18} />
                              Cook
                            </Button>
                          </div>
                        </article>
                      ))}
                      {soon.length === 0 && (
                        <div className="empty-state">
                          <Icon name="check" size={32} />
                          <h3>All fresh, all good.</h3>
                          <p>Nothing needs using soon.</p>
                        </div>
                      )}
                    </div>
                  </section>
                  <div className="waste-note">
                    <span className="note-icon">
                      <Icon name="leaf" size={22} />
                    </span>
                    <p>
                      Every ingredient used is a little win.
                      <br />
                      <strong>You’re making room for less waste.</strong>
                    </p>
                    <span className="note-sprig">
                      <Icon name="leaf" size={46} />
                    </span>
                  </div>
                </div>
                <div className="dashboard-right">
                  <section className="quick-actions">
                    {sectionHead("What’s cooking today?", "Less planning. More enjoying.")}
                    <Button className="large-action" onClick={() => navigate("/add")}>
                      <span className="action-icon">
                        <Icon name="plus" size={24} />
                      </span>
                      <span>
                        Add groceries<small>Scan a receipt or add them yourself</small>
                      </span>
                      <Icon name="arrow" size={20} />
                    </Button>
                    <Button
                      variant="terracotta"
                      className="large-action"
                      onClick={() => navigate("/recipes")}
                    >
                      <span className="action-icon">
                        <Icon name="chef" size={25} />
                      </span>
                      <span>
                        Cook with AI Chef<small>A good meal from what you have</small>
                      </span>
                      <Icon name="arrow" size={20} />
                    </Button>
                  </section>
                  <section className="recipe-feature">
                    <img
                      src="/images/french-toast.png"
                      alt="Golden French toast with banana and blueberries on a ceramic plate"
                    />
                    <div className="recipe-feature-overlay">
                      <span className="feature-tag">
                        <Icon name="chef" size={14} /> A LITTLE INSPIRATION
                      </span>
                      <h3>
                        Good morning,
                        <br />
                        golden toast.
                      </h3>
                      <p>Your roti’s next delicious chapter.</p>
                      <button
                        onClick={() => {
                          setOpenRecipe("french-toast");
                          navigate("/recipes");
                        }}
                      >
                        Let’s make it <Icon name="arrow" size={17} />
                      </button>
                    </div>
                    <span className="recipe-time">
                      <Icon name="clock" size={14} />
                      15 min
                    </span>
                  </section>
                </div>
              </div>
              <section className="recent-section">
                {sectionHead(
                  "A kitchen we care for, together",
                  undefined,
                  <button className="text-button" onClick={() => navigate("/reports")}>
                    All activity <Icon name="arrow" size={17} />
                  </button>,
                )}
                <div className="recent-panel">
                  <div className="recent-intro">
                    <div className="avatar-stack">
                      <span className="avatar avatar-Y">N</span>
                      <span className="avatar avatar-A">A</span>
                      <span className="avatar avatar-third">R</span>
                    </div>
                    <h3>
                      Little updates.
                      <br />
                      One shared kitchen.
                    </h3>
                    <span>Here’s what’s been happening.</span>
                  </div>
                  {activityList()}
                </div>
              </section>
            </>
          )}
          {page === "/inventory" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">KNOW WHAT YOU HAVE</div>
                  <h1>
                    Your kitchen stock<span className="heading-dot">.</span>
                  </h1>
                  <p>Everything in its place. Nothing forgotten.</p>
                </div>
                <Button onClick={() => navigate("/add")}>
                  <Icon name="plus" size={20} />
                  Add groceries
                </Button>
              </div>
              <div className="search-field">
                <Icon name="search" />
                <input
                  aria-label="Search food"
                  placeholder="Search food..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <span>{foods.length} items in your kitchen</span>
              </div>
              <div className="filter-row">
                {["All", "Expiring soon", "Expired", "Review later"].map((f) => (
                  <button
                    className={`filter-chip ${filter === f ? "selected" : ""}`}
                    onClick={() => setFilter(f)}
                    key={f}
                  >
                    {f}
                    {f === "All" && <span>{foods.length}</span>}
                  </button>
                ))}
              </div>
              <div className="inventory-grid">
                {foods
                  .filter(
                    (f) =>
                      f.name.toLowerCase().includes(search.toLowerCase()) &&
                      (filter === "All" ||
                        (filter === "Expiring soon" &&
                          f.days !== null &&
                          f.days >= 0 &&
                          f.days <= 3) ||
                        (filter === "Expired" && f.days !== null && f.days < 0) ||
                        (filter === "Review later" && f.days === null)),
                  )
                  .map((f) => (
                    <article className="inventory-card" key={f.id}>
                      <div className="inventory-top">
                        <FoodArt food={f} />
                        <Status days={f.days} />
                      </div>
                      <h3>{f.name}</h3>
                      <p>{f.detail}</p>
                      <div className="stock-details">
                        <strong>
                          {f.qty} {f.unit}
                        </strong>
                        <span>RM {f.price.toFixed(2)}</span>
                      </div>
                      <div className="expiry-date">
                        <Icon name="clock" size={16} />
                        {f.days === null
                          ? "Expiry date not set"
                          : `Expiry: ${new Date(Date.now() + f.days * 86400000).toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric" })}`}
                      </div>
                      <div className="stock-actions">
                        <Button variant="sage" onClick={() => openAction(f, "use")}>
                          <Icon name="check" size={17} /> Use
                        </Button>
                        <Button variant="outline" onClick={() => openAction(f, "discard")}>
                          <Icon name="trash" size={16} /> Discard
                        </Button>
                        <Button variant="outline" onClick={() => openAction(f, "edit")}>
                          <Icon name="edit" size={16} /> Edit
                        </Button>
                      </div>
                    </article>
                  ))}
              </div>
              {!foods.some(
                (f) =>
                  f.name.toLowerCase().includes(search.toLowerCase()) &&
                  (filter === "All" ||
                    (filter === "Expiring soon" && f.days !== null && f.days >= 0 && f.days <= 3) ||
                    (filter === "Expired" && f.days !== null && f.days < 0) ||
                    (filter === "Review later" && f.days === null)),
              ) && (
                <div className="empty-state">
                  <Icon name="stock" size={35} />
                  <h3>No items here</h3>
                  <p>Try another search or add some groceries.</p>
                </div>
              )}
            </>
          )}
          {page === "/recipes" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow terracotta-text">
                    <Icon name="chef" size={17} /> A LITTLE KITCHEN MAGIC
                  </div>
                  <h1>
                    Good food, already in your kitchen<span className="heading-dot">.</span>
                  </h1>
                  <p>Simple recipes. Familiar ingredients. Less food waste.</p>
                </div>
                <span className="powered-label">Your AI Chef</span>
              </div>
              <div className="chef-ingredients">
                <Icon name="leaf" size={24} />
                <div>
                  <strong>Let’s give these ingredients a delicious next chapter</strong>
                  <div className="ingredient-chips">
                    {soon.map((f) => (
                      <span key={f.id}>
                        {f.name} <small>· {f.days}d left</small>
                      </span>
                    ))}
                    {!soon.length && <span>No ingredients expiring soon</span>}
                  </div>
                </div>
              </div>
              <div className="filter-row">
                {["All recipes", "15 min or less", "30 min or less"].map((t) => (
                  <button
                    className={`filter-chip ${time === t ? "selected" : ""}`}
                    key={t}
                    onClick={() => setTime(t)}
                  >
                    {t !== "All recipes" && <Icon name="clock" size={16} />}
                    {t}
                  </button>
                ))}
              </div>
              <div className="recipes-grid">
                {shownRecipes.map((r) => {
                  const art = matchFood(r.ingredients[0]?.name ?? "")?.entry;
                  return (
                    <article className="recipe-card" key={r.id}>
                      {r.id === "french-toast" ? (
                        <img
                          className="recipe-photo"
                          src="/images/french-toast.png"
                          alt="French toast with banana and blueberries"
                        />
                      ) : (
                        <div
                          className={`recipe-illustration ${art?.color === "egg" ? "egg" : "bread"}`}
                        >
                          <Icon name={art?.icon ?? "chef"} size={64} />
                          <span>Simple food, made with care</span>
                        </div>
                      )}
                      <div className="recipe-content">
                        <div className="recipe-meta">
                          <span>
                            <Icon name="clock" size={16} />
                            {r.minutes} min
                          </span>
                          <span>{r.servings} servings</span>
                        </div>
                        <h2>{r.title}</h2>
                        <p>{r.subtitle}</p>
                        <p className="chef-reason">
                          <Icon name="leaf" size={15} />
                          {r.reason}
                        </p>
                        <h4>FROM YOUR KITCHEN</h4>
                        <ul className="recipe-ingredients">
                          {r.ingredients.map((item) => (
                            <li key={`${item.foodId ?? "missing"}-${item.name}`}>
                              <span>
                                {item.name}
                                {item.optional && <small> (optional)</small>}
                              </span>
                              <strong>
                                {item.qty} {item.unit}
                              </strong>
                              {item.soon && <span className="tiny-soon">Use first</span>}
                              {item.foodId === null ? (
                                <span className="missing-label">Not in kitchen</span>
                              ) : (
                                !item.enough && <span className="missing-label">Need more</span>
                              )}
                            </li>
                          ))}
                        </ul>
                        {r.staples.length > 0 && (
                          <p className="chef-staples">Also uses: {r.staples.join(", ")}</p>
                        )}
                        <details open={r.id === openRecipe}>
                          <summary>
                            Let’s make it <Icon name="chevron" size={16} />
                          </summary>
                          <ol>
                            {r.steps.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ol>
                        </details>
                        <Button variant="terracotta" onClick={() => startCook(r)}>
                          <Icon name="check" size={18} />I cooked this
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
              {!shownRecipes.length && (
                <div className="empty-state">
                  <Icon name="chef" size={35} />
                  <h3>Nothing to cook just yet</h3>
                  <p>
                    {recipes.length
                      ? "Try a longer cooking time."
                      : "Add a few groceries and your AI Chef will suggest something."}
                  </p>
                </div>
              )}
              <p className="small-note">
                Recipe ideas are illustrative. Check ingredients for allergies and always follow
                food safety guidance.
              </p>
            </>
          )}
          {page === "/add" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">A WELL-STOCKED START</div>
                  <h1>
                    A little more goodness<span className="heading-dot">.</span>
                  </h1>
                  <p>Add your groceries. We’ll help you keep track.</p>
                </div>
                <button className="text-button" onClick={() => navigate("/inventory")}>
                  Back to stock <Icon name="arrow" size={18} />
                </button>
              </div>
              <div className="import-container">
                <div className="segmented-control">
                  {["Scan receipt", "Manual entry"].map((mode) => (
                    <button
                      className={importMode === mode ? "selected" : ""}
                      onClick={() => setImportMode(mode)}
                      key={mode}
                    >
                      <Icon name={mode === "Scan receipt" ? "camera" : "edit"} size={19} />
                      {mode}
                    </button>
                  ))}
                </div>
                {importMode === "Scan receipt" && (
                  <div className="upload-box">
                    <span className="upload-icon">
                      <Icon name="camera" size={32} />
                    </span>
                    <h2>A receipt is all you need</h2>
                    <p>Snap a clear, flat photo. We’ll read it and list your groceries below.</p>
                    <input
                      ref={uploadRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      onChange={handleReceipt}
                    />
                    {scan.status === "scanning" ? (
                      <div className="scan-progress" role="status" aria-live="polite">
                        <div className="scan-bar">
                          <span style={{ width: `${scan.percent}%` }} />
                        </div>
                        <span>
                          {scan.stage}… {scan.percent}%
                        </span>
                      </div>
                    ) : (
                      <Button variant="outline" onClick={() => uploadRef.current?.click()}>
                        <Icon name="upload" size={18} />
                        {fileName ? "Scan another receipt" : "Scan receipt"}
                      </Button>
                    )}
                    {fileName && <p className="file-name">{fileName}</p>}
                    {scan.status === "done" && (
                      <div className={`scan-summary ${scan.quality.level}`} role="status">
                        <p>
                          {scan.source === "cloud" && "Read by the cloud reader. "}
                          Found <strong>{scan.found}</strong> items · recognised{" "}
                          <strong>{scan.matched}</strong>.
                          {scan.total !== null &&
                            ` Prices add up to the receipt total (RM ${scan.total.toFixed(2)}).`}
                        </p>
                        {scan.quality.reasons.length > 0 && (
                          <ul>
                            {scan.quality.reasons.map((r) => (
                              <li key={r}>{r}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                    {scan.status === "error" && (
                      <p className="scan-error" role="alert">
                        {scan.message}
                      </p>
                    )}
                    {(scan.status === "done" || scan.status === "error") && (
                      <>
                        {scan.cloudNote && <p className="scan-note">{scan.cloudNote}</p>}
                        {scan.canAskCloud && (
                          <div className="cloud-offer">
                            <Button variant="outline" onClick={askCloudNow}>
                              <Icon name="search" size={17} />
                              Ask cloud AI to double-check
                            </Button>
                            <span className="small-note">
                              Sends this photo to Google Gemini to read. ExpiryMY doesn’t keep it.
                            </span>
                          </div>
                        )}
                      </>
                    )}
                    <span className="small-note">
                      JPG or PNG · Read on your device. The photo is only sent to the cloud if you
                      ask.
                    </span>
                  </div>
                )}
                <section className="review-section">
                  {sectionHead(
                    importMode === "Manual entry" ? "Add your items" : "Review your items",
                    "You know your groceries best. Check each detail before saving.",
                  )}
                  {rows.map((row, i) => (
                    <div className="entry-card" key={i}>
                      <div className="entry-heading">
                        <strong>
                          Item {i + 1}
                          {row.ai &&
                            (row.ai.learned ? (
                              <span className="ai-badge">Learned from you</span>
                            ) : row.unknown ? (
                              <span className="ai-badge check">Please check</span>
                            ) : (
                              <span className="ai-badge">
                                AI · {Math.round(row.ai.confidence * 100)}% match
                              </span>
                            ))}
                        </strong>
                        {rows.length > 1 && (
                          <button
                            className="text-button danger-text"
                            onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                          >
                            <Icon name="trash" size={16} />
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="entry-fields">
                        {(
                          [
                            {
                              key: "name",
                              label: "Item name",
                              type: "text",
                              placeholder: "e.g. Susu segar",
                            },
                            { key: "qty", label: "Quantity", type: "number", placeholder: "1" },
                            { key: "unit", label: "Unit", type: "text", placeholder: "pcs, ml, g" },
                            {
                              key: "cost",
                              label: "Cost (RM)",
                              type: "number",
                              placeholder: "0.00",
                            },
                          ] as const
                        ).map((field) => (
                          <label key={field.key}>
                            {field.label}
                            <input
                              type={field.type}
                              placeholder={field.placeholder}
                              min={field.key === "qty" ? "0.01" : "0"}
                              step="any"
                              value={row[field.key]}
                              onChange={(e) =>
                                setRows((rs) =>
                                  rs.map((r, idx) =>
                                    idx === i ? { ...r, [field.key]: e.target.value } : r,
                                  ),
                                )
                              }
                            />
                          </label>
                        ))}
                        <label>
                          Expiry date
                          <input
                            type="date"
                            disabled={row.unknown}
                            value={row.date}
                            onChange={(e) =>
                              setRows((rs) =>
                                rs.map((r, idx) =>
                                  idx === i ? { ...r, date: e.target.value } : r,
                                ),
                              )
                            }
                          />
                        </label>
                      </div>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={row.unknown}
                          onChange={(e) =>
                            setRows((rs) =>
                              rs.map((r, idx) =>
                                idx === i ? { ...r, unknown: e.target.checked } : r,
                              ),
                            )
                          }
                        />
                        Review later (unknown date)
                      </label>
                      {row.ai && <p className="receipt-raw">From receipt: “{row.ai.raw}”</p>}
                      <p className="small-note">
                        {row.ai?.shelfDays && !row.unknown
                          ? `Estimated date: ${row.ai.storage} items like this usually last about ${row.ai.shelfDays} days. Please check the date on the pack.`
                          : "Not sure? That’s okay. Tick “Review later” and set it when you can."}
                      </p>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    onClick={() => setRows((rs) => [...rs, emptyRow()])}
                  >
                    <Icon name="plus" size={18} />
                    Add another item
                  </Button>
                </section>
                <div className="save-bar">
                  <span>
                    {rows.length} {rows.length === 1 ? "item" : "items"} to add to {kitchen}
                  </span>
                  <Button onClick={saveAll}>
                    <Icon name="check" size={19} />
                    Save all items
                  </Button>
                </div>
              </div>
            </>
          )}
          {page === "/reports" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">SMALL ACTIONS. REAL IMPACT.</div>
                  <h1>
                    A little less waste, together<span className="heading-dot">.</span>
                  </h1>
                  <p>A look at the good your kitchen is doing.</p>
                </div>
                <span className="period-label">
                  <Icon name="clock" size={17} />
                  This month
                </span>
              </div>
              <div className="reports-summary">
                <div className="report-card consumed">
                  <span>
                    <Icon name="leaf" />
                    Food enjoyed
                  </span>
                  <strong>
                    {savedTotals.consumed}
                    <small>items consumed</small>
                  </strong>
                  <p>
                    Estimated value <b>RM {savedTotals.value.toFixed(2)}</b>
                  </p>
                </div>
                <div className="report-card wasted">
                  <span>
                    <Icon name="trash" />
                    Food wasted
                  </span>
                  <strong>
                    {savedTotals.wasted}
                    <small>items discarded</small>
                  </strong>
                  <p>
                    Estimated value <b>RM {savedTotals.wasteValue.toFixed(2)}</b>
                  </p>
                </div>
                <div className="report-message">
                  <Icon name="leaf" size={35} />
                  <h2>Progress, not perfection.</h2>
                  <p>
                    Every meal made from what you have is a step toward a happier, less wasteful
                    kitchen.
                  </p>
                </div>
              </div>
              <section className="activity-panel">
                {sectionHead(
                  "Your household, in action",
                  "A shared story of what comes in and what gets enjoyed.",
                )}
                {activityList(true)}
              </section>
              <p className="small-note">
                Demo household data · RM values are estimates based on the cost and quantity
                recorded.
              </p>
            </>
          )}
          {page === "/settings" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">BETTER, TOGETHER</div>
                  <h1>
                    A kitchen for everyone<span className="heading-dot">.</span>
                  </h1>
                  <p>Your people. Your groceries. All in one place.</p>
                </div>
              </div>
              <div className="settings-grid">
                <section className="settings-card">
                  {sectionHead("Your kitchens", "A place for every part of your life.")}
                  <div className="kitchen-list">
                    {kitchens.map((k) => (
                      <button
                        key={k}
                        onClick={() => {
                          setKitchen(k);
                          setToast(`Switched to ${k} · demo kitchen`);
                        }}
                      >
                        <span className="kitchen-list-icon">
                          <Icon name={k === "My personal kitchen" ? "home" : "users"} />
                        </span>
                        <span>
                          <strong>{k}</strong>
                          <small>
                            {k === "Rumah Kita" ? "Family kitchen · 3 members" : "Your kitchen"}
                          </small>
                        </span>
                        {k === kitchen ? (
                          <span className="status fresh">Active</span>
                        ) : (
                          <Icon name="arrow" size={19} />
                        )}
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setNewKitchen("");
                      setModal("create");
                    }}
                  >
                    <Icon name="plus" size={18} />
                    Create family kitchen
                  </Button>
                  <Button
                    variant="sage"
                    onClick={() => {
                      setNewKitchen("");
                      setModal("join");
                    }}
                  >
                    <Icon name="users" size={18} />
                    Join via invite code
                  </Button>
                </section>
                <section className="settings-card invite-card">
                  <span className="invite-icon">
                    <Icon name="users" size={32} />
                  </span>
                  <h2>Good things are better shared.</h2>
                  <p>
                    Bring your family into {kitchen}. Share this code to get everyone cooking
                    together.
                  </p>
                  <div className="invite-code">
                    RUMAH24<span>Demo invite code</span>
                  </div>
                  <Button
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText("RUMAH24")
                        .then(() => setToast("Invite code copied: RUMAH24"))
                        .catch(() => setToast("Your invite code is RUMAH24"));
                    }}
                  >
                    <Icon name="users" size={18} />
                    Copy invite code
                  </Button>
                </section>
                <section className="settings-card members-card">
                  {sectionHead("Around your kitchen table", "Everyone has a part to play.")}
                  {[
                    { name: "Nadia Ahmad (You)", role: "Owner", letter: "N" },
                    { name: "Aina Ahmad", role: "Member", letter: "A" },
                    { name: "Rahman (Ayah)", role: "Member", letter: "R" },
                  ].map((m, i) => (
                    <div className="member" key={m.name}>
                      <span className={`avatar ${i === 1 ? "avatar-A" : "avatar-Y"}`}>
                        {m.letter}
                      </span>
                      <strong>{m.name}</strong>
                      <span className="member-role">{m.role}</span>
                    </div>
                  ))}
                </section>
                <section className="settings-card">
                  {sectionHead(
                    "What your AI Chef has learned",
                    "From your corrections, kept only on this device.",
                  )}
                  {(() => {
                    const s = learningSummary(learning);
                    return (
                      <ul className="learning-list">
                        <li>
                          <strong>{s.names}</strong> receipt names you corrected
                        </li>
                        <li>
                          <strong>{s.foods}</strong> foods with your own shelf life
                        </li>
                        <li>
                          <strong>{s.meals}</strong> meals cooked, to suggest favourites
                        </li>
                      </ul>
                    );
                  })()}
                  <Button
                    variant="outline"
                    onClick={() => {
                      setLearning(clearLearning());
                      setToast("Your AI Chef has forgotten what it learned on this device.");
                    }}
                  >
                    <Icon name="trash" size={16} />
                    Forget what it learned
                  </Button>
                </section>
              </div>
              <p className="small-note">
                Interactive UI demo · Kitchen and inventory changes last for this session only.
              </p>
            </>
          )}
          <footer className="page-footer">
            <span>
              <Icon name="leaf" size={15} />A little care goes a long way.
            </span>
            <span>Made for Malaysian kitchens.</span>
          </footer>
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navItems.map((n) => (
          <a
            href={n.path}
            className={page === n.path || (isHome && n.path === "/dashboard") ? "active" : ""}
            key={n.path}
            onClick={(e) => {
              e.preventDefault();
              navigate(n.path);
            }}
          >
            <Icon name={n.icon} size={23} />
            <span>{n.label}</span>
          </a>
        ))}
      </nav>
      {toast && (
        <div className="toast" role="status">
          <Icon name="check" size={20} />
          {toast}
          <button aria-label="Dismiss notification" onClick={() => setToast("")}>
            Dismiss
          </button>
        </div>
      )}
      {modal && (
        <Modal
          title={
            modal === "cook"
              ? "A good meal. A little less waste."
              : modal === "create"
                ? "Create a family kitchen"
                : modal === "join"
                  ? "Join a kitchen"
                  : `${modal === "use" ? "Use" : modal === "discard" ? "Discard" : "Edit"} ${selected?.name}`
          }
          onClose={() => setModal(null)}
        >
          {["use", "discard", "edit"].includes(modal) && selected && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveStock();
              }}
            >
              <p className="modal-description">
                {modal === "edit"
                  ? "Keep your kitchen details up to date."
                  : `You have ${selected.qty} ${selected.unit} in your kitchen. ${modal === "discard" ? "Only discard food that is no longer safe to eat." : "How much did you use?"}`}
              </p>
              {modal === "edit" && (
                <label className="form-label">
                  Item name
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} required />
                </label>
              )}
              <label className="form-label">
                {modal === "edit" ? "Quantity in stock" : "Quantity"} ({selected.unit})
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  max={modal === "edit" ? undefined : selected.qty}
                  value={quantity}
                  onChange={(e) => setQuantity(+e.target.value)}
                  required
                />
              </label>
              {modal !== "edit" && (
                <div className="remaining-stock">
                  After this:{" "}
                  <strong>
                    {Math.max(0, selected.qty - quantity)} {selected.unit} left
                  </strong>
                </div>
              )}
              <Button
                type="submit"
                variant={modal === "discard" ? "danger" : "primary"}
                className="full-width"
              >
                <Icon name={modal === "discard" ? "trash" : "check"} size={19} />
                {modal === "edit"
                  ? "Save changes"
                  : modal === "use"
                    ? "Confirm & update stock"
                    : "Confirm discard"}
              </Button>
            </form>
          )}
          {modal === "cook" && cooking && (
            <>
              <p className="modal-description">
                You made {cooking.title.toLowerCase()}. Check how much you actually used,
                and we’ll update your kitchen.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  confirmCook();
                }}
              >
                <div className="cook-table">
                  <div className="cook-table-head">
                    <span>Ingredient</span>
                    <span>Before</span>
                    <span>Used</span>
                    <span>After</span>
                  </div>
                  {cooking.ingredients.map((item) => {
                    const f = foods.find((f) => f.id === item.foodId);
                    if (!f) return null;
                    return (
                      <div className="cook-table-row" key={f.id}>
                        <span>
                          <strong>{f.name}</strong>
                          <small>{f.unit}</small>
                        </span>
                        <span>{f.qty}</span>
                        <input
                          aria-label={`${f.name} quantity used`}
                          type="number"
                          min="0"
                          max={f.qty}
                          step="any"
                          value={used[f.id] ?? 0}
                          onChange={(e) => setUsed((u) => ({ ...u, [f.id]: +e.target.value }))}
                        />
                        <strong>{Math.max(0, f.qty - (used[f.id] || 0))}</strong>
                      </div>
                    );
                  })}
                </div>
                <p className="small-note">
                  Only available ingredients are deducted. Missing ingredients won’t change your
                  stock.
                </p>
                <Button type="submit" className="full-width">
                  <Icon name="check" size={19} />
                  Confirm & deduct stock
                </Button>
              </form>
            </>
          )}
          {(modal === "create" || modal === "join") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (modal === "join") {
                  if (newKitchen.toUpperCase() !== "RUMAH24") {
                    setToast("Try the demo invite code RUMAH24.");
                    return;
                  }
                  setKitchen("Rumah Kita");
                  setToast("You’re already a member of Rumah Kita.");
                  setModal(null);
                  return;
                }
                if (!newKitchen.trim()) return;
                setKitchens((ks) => [...ks, newKitchen.trim()]);
                setKitchen(newKitchen.trim());
                setModal(null);
                setToast("Your demo kitchen is ready.");
              }}
            >
              <p className="modal-description">
                {modal === "create"
                  ? "Give your shared kitchen a name that feels like home."
                  : "Ask your family for their kitchen’s invite code. Try RUMAH24 in this demo."}
              </p>
              <label className="form-label">
                {modal === "create" ? "Kitchen name" : "Invite code"}
                <input
                  value={newKitchen}
                  onChange={(e) => setNewKitchen(e.target.value)}
                  placeholder={modal === "create" ? "e.g. Our happy kitchen" : "Enter invite code"}
                  required
                />
              </label>
              <Button type="submit" className="full-width">
                {modal === "create" ? "Create kitchen" : "Join kitchen"}
                <Icon name="arrow" size={19} />
              </Button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}

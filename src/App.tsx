import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { recommendRecipes, type ChefRecipe } from "./ai/chef";
import { matchFood } from "./ai/foodDictionary";
import {
  clearLearning,
  learnCooked,
  learnFromSaved,
  loadLearning,
  memoryFrom,
  saveLearning,
  type LearningData,
} from "./ai/learning";
import { askCloud, scanReceipt, type ScanResult } from "./ai/receiptScanner";
import { FoodArt } from "./components/FoodCard";
import { selectAllOnFocus } from "./components/inputBehaviors";
import { Button, Icon, Modal, type IconName } from "./components/ui";
import { makeActivity, normalizeActivity, reportTotals, type Activity } from "./lib/activity";
import { byUrgency, expiry, navItems, rm, type Food } from "./lib/foods";
import { emptyRow, dateIn, rowInvalid, type Row, type ScanState } from "./lib/rows";
import { daysUntil, loadSaved, STORE, SYNC_USER, withDays } from "./lib/store";
import { googleEnabled, supabase } from "./lib/supabase";
import { decideSync, mergeDocs, pullDoc, pushDoc, type SyncDoc } from "./lib/sync";
import { AddPage } from "./pages/AddPage";
import { DashboardPage } from "./pages/DashboardPage";
import { InventoryPage } from "./pages/InventoryPage";
import { RecipesPage } from "./pages/RecipesPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  const [page, setPage] = useState(
    window.location.pathname === "/" ? "/dashboard" : window.location.pathname,
  );
  const [saved] = useState(loadSaved);
  const [allFoods, setFoods] = useState<Food[]>(saved.foods);
  const [allActivity, setActivity] = useState<Activity[]>(saved.activity);
  const [kitchen, setKitchen] = useState(saved.kitchen);
  const [kitchens, setKitchens] = useState(saved.kitchens);
  // Each kitchen has its own stock and history.
  const foods = useMemo(() => allFoods.filter((f) => f.kitchen === kitchen), [allFoods, kitchen]);
  const activity = useMemo(
    () => allActivity.filter((a) => a.kitchen === kitchen),
    [allActivity, kitchen],
  );
  const [undo, setUndo] = useState<{ toast: string; foods: Food[]; activity: Activity[] } | null>(
    null,
  );
  const [switcher, setSwitcher] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState<
    "item" | "use" | "discard" | "edit" | "cook" | "create" | "login" | "signout" | null
  >(null);
  const [selected, setSelected] = useState<Food | null>(null);
  // Raw text while typing, so "0." or "" isn't coerced to 0 between keystrokes.
  const [quantityText, setQuantityText] = useState("1");
  const quantity = Number.parseFloat(quantityText) || 0;
  const setQuantity = (next: number | ((q: number) => number)) =>
    setQuantityText(String(typeof next === "function" ? next(quantity) : next));
  const [editName, setEditName] = useState("");
  const [newKitchen, setNewKitchen] = useState("");
  const [openRecipe, setOpenRecipe] = useState("");
  const [cooking, setCooking] = useState<ChefRecipe | null>(null);
  const [importMode, setImportMode] = useState("Scan receipt");
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [triedSave, setTriedSave] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const lastScan = useRef<{ id: number; file: File; result: ScanResult } | null>(null);
  const [fileName, setFileName] = useState("");
  const [scan, setScan] = useState<ScanState>({ status: "idle" });
  const [learning, setLearning] = useState<LearningData>(() => loadLearning());
  const updateLearning = (next: LearningData) => {
    saveLearning(next);
    setLearning(next);
  };
  const [used, setUsed] = useState<Record<number, number>>({});
  const [usedText, setUsedText] = useState<Record<number, string>>({});

  // ---- Account and cloud sync (only when Supabase is configured) ----
  const [user, setUser] = useState<User | null>(null);
  const [sync, setSync] = useState<"off" | "syncing" | "synced" | "offline">("off");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const updatedAt = useRef(saved.updatedAt);
  /** Content last saved; only a real change bumps updatedAt (StrictMode runs effects twice). */
  const lastJson = useRef<string | null>(null);
  const applyingRemote = useRef<number | null>(null);
  const userRef = useRef<User | null>(null);
  const syncReady = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  type Doc = SyncDoc<Food, Activity>;
  const docRef = useRef<Doc | null>(null);
  docRef.current = {
    foods: allFoods,
    activity: allActivity.slice(0, 300),
    kitchens,
    kitchen,
    learning,
    updatedAt: updatedAt.current,
  };
  const applyDoc = (d: Doc) => {
    const ks = d.kitchens?.length ? d.kitchens : ["My kitchen"];
    applyingRemote.current = d.updatedAt;
    setFoods(withDays(d.foods ?? []));
    setActivity(normalizeActivity(d.activity ?? [], ks[0]));
    setKitchens(ks);
    setKitchen(ks.includes(d.kitchen) ? d.kitchen : ks[0]);
    if (d.learning) updateLearning(d.learning);
  };
  const pushLater = () => {
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => {
      const u = userRef.current;
      if (!u || !syncReady.current || !docRef.current) return;
      setSync("syncing");
      pushDoc(u.id, docRef.current).then(
        () => setSync("synced"),
        () => setSync("offline"),
      );
    }, 1200);
  };
  const syncNow = async (uid: string) => {
    setSync("syncing");
    try {
      const remote = await pullDoc<Food, Activity>(uid);
      const device = docRef.current!;
      const action = decideSync(device, remote, localStorage.getItem(SYNC_USER) !== uid);
      if (action === "pull") applyDoc(remote!);
      else if (action === "push") await pushDoc(uid, device);
      else if (action === "merge") {
        const merged = { ...mergeDocs(device, remote!), updatedAt: Date.now() };
        applyDoc(merged);
        await pushDoc(uid, merged);
      }
      localStorage.setItem(SYNC_USER, uid);
      syncReady.current = true;
      setSync("synced");
    } catch {
      setSync("offline");
    }
  };
  // Save on this device after every change, and push it to the account a moment later.
  useEffect(() => {
    const json = JSON.stringify([allFoods, allActivity, kitchens, kitchen, learning]);
    if (applyingRemote.current !== null) {
      updatedAt.current = applyingRemote.current;
      applyingRemote.current = null;
    } else if (lastJson.current !== null && json !== lastJson.current) {
      updatedAt.current = Date.now();
      pushLater();
    }
    lastJson.current = json;
    try {
      localStorage.setItem(
        STORE,
        JSON.stringify({
          foods: allFoods,
          activity: allActivity.slice(0, 300),
          kitchens,
          kitchen,
          updatedAt: updatedAt.current,
        }),
      );
    } catch {
      // Storage full or blocked (private mode): the app still works for this visit.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allFoods, allActivity, kitchens, kitchen, learning]);
  // Follow the signed-in user.
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    userRef.current = user;
    syncReady.current = false;
    if (!user) {
      setSync("off");
      return;
    }
    syncNow(user.id);
    // Re-read the account when the app comes back, e.g. after using another device.
    const onShow = () => {
      if (document.visibilityState === "visible" && syncReady.current) syncNow(user.id);
    };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  const openLogin = () => {
    setAuthMode("signin");
    setAuthPassword("");
    setShowPassword(false);
    setAuthError("");
    setModal("login");
  };
  const friendlyAuthError = (message: string) =>
    /invalid login credentials/i.test(message)
      ? "Wrong email or password."
      : /already registered|already exists/i.test(message)
        ? "This email already has an account. Sign in instead."
        : /email not confirmed/i.test(message)
          ? "This email isn’t confirmed yet."
          : /password/i.test(message) && /least|short|characters/i.test(message)
            ? "Password needs at least 6 characters."
            : /rate limit|too many|security purposes/i.test(message)
              ? "Too many tries. Please wait a few minutes."
              : /fetch|network/i.test(message)
                ? "No connection. Check your internet."
                : message;
  /** Sign in, or create the account, with email and password. */
  const submitAuth = async () => {
    if (!supabase) return;
    const email = authEmail.trim();
    if (authPassword.length < 6) {
      setAuthError("Password needs at least 6 characters.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    const { data, error } =
      authMode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password: authPassword })
        : await supabase.auth.signUp({ email, password: authPassword });
    setAuthBusy(false);
    if (error) {
      setAuthError(friendlyAuthError(error.message));
      return;
    }
    if (!data.session) {
      // "Confirm email" is still on in Supabase: the account waits for its email link.
      setAuthError("Account created. Confirm it from the email we sent, then sign in.");
      setAuthMode("signin");
      return;
    }
    setAuthPassword("");
    setModal(null);
    setToast(authMode === "signin" ? "Signed in" : "Account created");
  };
  const signInWithGoogle = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/settings` },
    });
    if (error) setAuthError(friendlyAuthError(error.message));
  };
  /** Sign out: save to the account first, then clear this device so the next person starts fresh. */
  const signOut = async () => {
    const u = userRef.current;
    if (!supabase || !u) return;
    clearTimeout(pushTimer.current);
    if (syncReady.current && docRef.current) {
      try {
        await pushDoc(u.id, docRef.current);
      } catch {
        setToast("Can’t reach your account. Connect to the internet and try again.");
        setModal(null);
        return;
      }
    }
    userRef.current = null;
    syncReady.current = false;
    await supabase.auth.signOut();
    localStorage.removeItem(SYNC_USER);
    setFoods([]);
    setActivity([]);
    setKitchens(["My kitchen"]);
    setKitchen("My kitchen");
    setLearning(clearLearning());
    setModal(null);
    setToast("Signed out");
  };
  const initial = (user?.email ?? "").charAt(0).toUpperCase();
  const totals = useMemo(() => reportTotals(activity), [activity]);
  const uploadRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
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
  // Close the kitchen menu on any click outside it, or Escape.
  useEffect(() => {
    if (!switcher) return;
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !(e.target as Element).closest(".kitchen-control")
      )
        setSwitcher(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [switcher]);
  const previousPage = useRef("/dashboard");
  const navigate = (path: string) => {
    if (path !== page && page !== "/add") previousPage.current = page;
    window.history.pushState({}, "", path);
    setPage(path);
    setSwitcher(false);
    window.scrollTo(0, 0);
  };
  const soon = foods
    .filter((f) => f.days !== null && f.days >= 0 && f.days <= 3)
    .sort((a, b) => a.days! - b.days!);
  const expiredCount = foods.filter((f) => f.days !== null && f.days < 0).length;
  const stockValue = foods.reduce((sum, f) => sum + f.price, 0);
  /** Items per category, largest first, with how many need using soon. */
  const categoryStats = useMemo(() => {
    const by = new Map<string, { name: string; icon: IconName; count: number; soon: number }>();
    for (const f of foods) {
      const c = by.get(f.category) ?? { name: f.category, icon: f.kind, count: 0, soon: 0 };
      c.count++;
      if (f.days !== null && f.days <= 3) c.soon++;
      by.set(f.category, c);
    }
    return [...by.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [foods]);
  const log = (action: string, food: string, type: Activity["type"], qty = 1, value = 0) =>
    setActivity((a) => [makeActivity("You", action, food, type, { qty, value, kitchen }), ...a]);
  /** One tap on a card: use one unit, with Undo in the toast. */
  const quickUse = (f: Food) => {
    const q = Math.min(1, f.qty);
    const message = `${f.name} −${q} ${f.unit}`;
    setUndo({ toast: message, foods: allFoods, activity: allActivity });
    setFoods((fs) =>
      fs
        .map((x) => (x.id === f.id ? { ...x, qty: +(x.qty - q).toFixed(3) } : x))
        .filter((x) => x.qty > 0),
    );
    log(`used ${q} ${f.unit} of`, f.name, "CONSUME", 1, (f.price * q) / f.qty);
    setToast(message);
    navigator.vibrate?.(12); // a tiny tap on Android; ignored elsewhere
  };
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
        1,
        (selected.price * quantity) / selected.qty,
      );
      setToast(`${selected.name} ${isUse ? "used" : "discarded"}`);
    }
    setModal(null);
  };
  // AI Chef: ranks the recipe dataset against the kitchen, soonest-to-expire first.
  const recipes = useMemo(
    () => recommendRecipes(foods, 6, { cooked: learning.cooked }),
    [foods, learning.cooked],
  );
  const startCook = (r: ChefRecipe) => {
    setCooking(r);
    const initial = Object.fromEntries(
      r.ingredients
        .filter((i) => i.foodId !== null)
        .map((i) => [i.foodId!, Math.min(i.qty, foods.find((f) => f.id === i.foodId)?.qty ?? 0)]),
    );
    setUsed(initial);
    setUsedText(Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, String(v)])));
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
        setToast(`${result.rows.length} items found`);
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
          cloudNote: "Cloud AI found nothing better. Please check the items.",
        });
      } else {
        showScan(last.file, result);
        setToast("The cloud reader double-checked this receipt.");
      }
    } catch (err) {
      setScan({
        ...before,
        canAskCloud: false,
        cloudNote:
          err instanceof Error ? err.message : "The cloud reader isn’t available right now.",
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
    log(
      "cooked",
      cooking.title,
      "CONSUME",
      deductions.length,
      deductions.reduce((sum, [id, q]) => {
        const f = foods.find((f) => f.id === +id)!;
        return sum + (f.price * q) / f.qty;
      }, 0),
    );
    updateLearning(learnCooked(learning, cooking.id));
    setModal(null);
    setToast("Stock updated");
  };
  const saveAll = () => {
    if (rows.some(rowInvalid)) {
      setTriedSave(true);
      setToast("Fill in the items marked in red");
      setTimeout(
        () =>
          document
            .querySelector(".entry.invalid")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        0,
      );
      return;
    }
    setTriedSave(false);
    const added: Food[] = rows.map((r, i) => {
      const entry = matchFood(r.name)?.entry;
      // Parse as local midnight: "YYYY-MM-DD" alone is read as UTC, which is
      // a day off in Malaysia (UTC+8).
      const expires = r.unknown ? null : new Date(`${r.date}T00:00:00`).getTime();
      return {
        expires,
        kitchen,
        id: Date.now() + i,
        name: r.name.trim(),
        category: entry?.category ?? "Other",
        storage: entry?.storage ?? "Kitchen",
        qty: +r.qty,
        unit: r.unit,
        price: +r.cost || 0,
        days: daysUntil(expires),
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
    setToast(`${added.length} ${added.length === 1 ? "item" : "items"} added`);
    navigate("/inventory");
  };
  const setRow = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  /** After a name is typed, suggest the unit and expiry the way a scan would. */
  const suggestFor = (i: number) => {
    const r = rows[i];
    if (!r || r.ai || (r.date && !r.est)) return;
    const entry = matchFood(r.name)?.entry;
    if (!entry) return;
    const days = memoryFrom(learning).shelfDays(entry.key) ?? entry.shelfDays;
    setRow(i, {
      date: dateIn(days),
      unknown: false,
      est: true,
      unit: r.unit === "pcs" ? entry.unit : r.unit,
    });
  };
  const openItem = (food: Food) => {
    setSelected(food);
    setModal("item");
  };
  const categories = useMemo(() => {
    const seen = new Map<string, IconName>();
    for (const f of foods) if (!seen.has(f.category)) seen.set(f.category, f.kind);
    return [...seen];
  }, [foods]);
  const matchesFilter = (f: Food) =>
    filter === "All" ||
    (filter === "Expiring" && f.days !== null && f.days >= 0 && f.days <= 3) ||
    (filter === "Expired" && f.days !== null && f.days < 0) ||
    (filter === "No date" && f.days === null) ||
    filter === `cat:${f.category}`;
  const stockList = foods
    .filter((f) => f.name.toLowerCase().includes(search.toLowerCase()) && matchesFilter(f))
    .sort(byUrgency);
  const showStock = (f: string) => {
    setFilter(f);
    setSearch("");
    navigate("/inventory");
  };
  const startScan = () => {
    setImportMode("Scan receipt");
    navigate("/add");
  };
  const startManual = () => {
    setImportMode("Manual");
    navigate("/add");
  };
  const pageKnown = ["/inventory", "/recipes", "/settings", "/add"].includes(page);
  const isHome = !pageKnown;
  const selectedExpiry = selected ? expiry(selected.days) : null;

  return (
    <div className="app">
      <header className="topbar">
        {page === "/add" ? (
          <button
            className="icon-btn"
            aria-label="Back"
            onClick={() => navigate(previousPage.current)}
          >
            <Icon name="arrow" size={22} className="flip" />
          </button>
        ) : (
          <button
            className="icon-btn"
            aria-label="Search stock"
            onClick={() => {
              showStock("All");
              setTimeout(() => searchRef.current?.focus(), 50);
            }}
          >
            <Icon name="search" size={22} />
          </button>
        )}
        <div className="kitchen-control">
          <img
            className="app-logo"
            src="/images/expirymy-mark.png?v=3"
            alt="ExpiryMY"
            width={36}
            height={36}
          />
          <button
            className="kitchen-switch"
            aria-expanded={switcher}
            onClick={() => setSwitcher(!switcher)}
          >
            <small>Kitchen</small>
            <span>
              {kitchen} <Icon name="chevron" size={14} />
            </span>
          </button>
          {switcher && (
            <div className="menu">
              {kitchens.map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    setKitchen(k);
                    setSwitcher(false);
                  }}
                >
                  {k}
                  {k === kitchen && <Icon name="check" size={16} />}
                </button>
              ))}
              <button onClick={() => navigate("/settings")}>
                <Icon name="plus" size={16} /> New kitchen
              </button>
            </div>
          )}
        </div>
        <button className="avatar" aria-label="Profile" onClick={() => navigate("/settings")}>
          {initial || <Icon name="users" size={20} />}
          {user && <span className={`sync-dot ${sync}`} />}
        </button>
      </header>

      <main>
        {isHome && (
          <DashboardPage
            foods={foods}
            soon={soon}
            expiredCount={expiredCount}
            stockValue={stockValue}
            categories={categories}
            categoryStats={categoryStats}
            recipes={recipes}
            totals={totals}
            activity={activity}
            showAllActivity={showAllActivity}
            setShowAllActivity={setShowAllActivity}
            showStock={showStock}
            startScan={startScan}
            startManual={startManual}
            navigate={navigate}
            openItem={openItem}
            quickUse={quickUse}
            setOpenRecipe={setOpenRecipe}
          />
        )}
        {page === "/inventory" && (
          <InventoryPage
            foods={foods}
            stockList={stockList}
            categories={categories}
            search={search}
            setSearch={setSearch}
            searchRef={searchRef}
            filter={filter}
            setFilter={setFilter}
            openItem={openItem}
            quickUse={quickUse}
            startScan={startScan}
          />
        )}
        {page === "/recipes" && (
          <RecipesPage recipes={recipes} openRecipe={openRecipe} startCook={startCook} />
        )}
        {page === "/add" && (
          <AddPage
            importMode={importMode}
            setImportMode={setImportMode}
            uploadRef={uploadRef}
            handleReceipt={handleReceipt}
            scan={scan}
            fileName={fileName}
            askCloudNow={askCloudNow}
            rows={rows}
            setRows={setRows}
            setRow={setRow}
            suggestFor={suggestFor}
            triedSave={triedSave}
            saveAll={saveAll}
          />
        )}
        {page === "/settings" && (
          <SettingsPage
            user={user}
            initial={initial}
            sync={sync}
            openLogin={openLogin}
            kitchens={kitchens}
            kitchen={kitchen}
            setKitchen={setKitchen}
            setNewKitchen={setNewKitchen}
            setModal={setModal}
            learning={learning}
            setLearning={setLearning}
            setToast={setToast}
          />
        )}
      </main>

      <nav className="tabbar" aria-label="Main navigation">
        {navItems.map((n, i) => (
          <Fragment key={n.path}>
            {i === 2 && (
              <button className="tab-add" aria-label="Add groceries" onClick={startScan}>
                <Icon name="plus" size={26} />
              </button>
            )}
            <a
              href={n.path}
              className={page === n.path || (isHome && n.path === "/dashboard") ? "active" : ""}
              onClick={(e) => {
                e.preventDefault();
                navigate(n.path);
              }}
            >
              <Icon name={n.icon} size={22} />
              <span>{n.label}</span>
            </a>
          </Fragment>
        ))}
      </nav>

      {toast && (
        <div className="toast" role="status">
          {toast}
          {undo?.toast === toast && (
            <button
              className="toast-undo"
              onClick={() => {
                setFoods(undo.foods);
                setActivity(undo.activity);
                setUndo(null);
                setToast("");
              }}
            >
              Undo
            </button>
          )}
          <button aria-label="Dismiss" className="icon-btn" onClick={() => setToast("")}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}

      {modal && (
        <Modal
          title={
            modal === "cook"
              ? (cooking?.title ?? "Cooked")
              : modal === "create"
                ? "New kitchen"
                : modal === "login"
                  ? "Sign in"
                  : modal === "signout"
                    ? "Sign out?"
                    : modal === "item"
                      ? (selected?.name ?? "")
                      : `${modal === "use" ? "Use" : modal === "discard" ? "Discard" : "Edit"} ${selected?.name}`
          }
          onClose={() => setModal(null)}
        >
          {modal === "item" && selected && selectedExpiry && (
            <>
              <div className="item-head">
                <FoodArt
                  name={selected.name}
                  kind={selected.kind}
                  color={selected.color}
                  size={40}
                />
                <div>
                  <span className={`pill ${selectedExpiry.tone}`}>{selectedExpiry.text}</span>
                  <p className="muted">
                    {selected.category} · {selected.storage}
                  </p>
                </div>
              </div>
              <div className="facts">
                <div>
                  <small>Qty</small>
                  <strong>
                    {selected.qty} {selected.unit}
                  </strong>
                </div>
                <div>
                  <small>Price</small>
                  <strong>{rm(selected.price)}</strong>
                </div>
                <div>
                  <small>Expiry</small>
                  <strong>
                    {selected.expires === null
                      ? "—"
                      : new Date(selected.expires).toLocaleDateString("en-MY", {
                          day: "numeric",
                          month: "short",
                        })}
                  </strong>
                </div>
              </div>
              <div className="actions">
                <Button onClick={() => openAction(selected, "use")}>
                  <Icon name="check" size={18} /> Use
                </Button>
                <Button variant="outline" onClick={() => openAction(selected, "edit")}>
                  <Icon name="edit" size={18} /> Edit
                </Button>
                <Button variant="danger" onClick={() => openAction(selected, "discard")}>
                  <Icon name="trash" size={18} /> Discard
                </Button>
              </div>
            </>
          )}
          {(modal === "use" || modal === "discard" || modal === "edit") && selected && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveStock();
              }}
            >
              {modal === "edit" && (
                <label className="field">
                  Name
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onFocus={selectAllOnFocus}
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                  />
                </label>
              )}
              <div className="field">
                <span>
                  {modal === "edit" ? "In stock" : "Quantity"} ({selected.unit})
                </span>
                <div className="stepper">
                  <button
                    type="button"
                    aria-label="Less"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, +(q - 1).toFixed(3)))}
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Quantity"
                    min="0.01"
                    step="any"
                    max={modal === "edit" ? undefined : selected.qty}
                    value={quantityText}
                    onChange={(e) => setQuantityText(e.target.value)}
                    onFocus={selectAllOnFocus}
                    required
                  />
                  <button
                    type="button"
                    aria-label="More"
                    disabled={modal !== "edit" && quantity + 1 > selected.qty}
                    onClick={() => setQuantity((q) => +(q + 1).toFixed(3))}
                  >
                    +
                  </button>
                </div>
                {modal !== "edit" && selected.qty > 1 && (
                  <button
                    type="button"
                    className="link all-link"
                    onClick={() => setQuantity(selected.qty)}
                  >
                    All {selected.qty} {selected.unit}
                  </button>
                )}
              </div>
              {modal !== "edit" && (
                <p className="muted note">
                  {Math.max(0, selected.qty - quantity)} {selected.unit} left after this
                </p>
              )}
              <Button
                type="submit"
                variant={modal === "discard" ? "danger" : "primary"}
                className="full"
              >
                {modal === "edit" ? "Save" : modal === "use" ? "Use" : "Discard"}
              </Button>
            </form>
          )}
          {modal === "cook" && cooking && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                confirmCook();
              }}
            >
              <div className="cook-table">
                {cooking.ingredients.map((item) => {
                  const f = foods.find((f) => f.id === item.foodId);
                  if (!f) return null;
                  return (
                    <label className="cook-row" key={f.id}>
                      <span>
                        <strong>{f.name}</strong>
                        <small className="muted">
                          {f.qty} {f.unit} in stock
                        </small>
                      </span>
                      <input
                        aria-label={`${f.name} quantity used`}
                        type="text"
                        inputMode="decimal"
                        onFocus={selectAllOnFocus}
                        value={usedText[f.id] ?? String(used[f.id] ?? 0)}
                        onChange={(e) => {
                          setUsedText((u) => ({ ...u, [f.id]: e.target.value }));
                          const parsed = Number.parseFloat(e.target.value);
                          setUsed((u) => ({ ...u, [f.id]: Number.isFinite(parsed) ? parsed : 0 }));
                        }}
                      />
                    </label>
                  );
                })}
              </div>
              <Button type="submit" className="full">
                <Icon name="check" size={18} /> Update stock
              </Button>
            </form>
          )}
          {modal === "login" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!authBusy) submitAuth();
              }}
            >
              <div className="segmented">
                {(
                  [
                    ["signin", "Sign in"],
                    ["signup", "Create account"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    type="button"
                    key={mode}
                    className={authMode === mode ? "selected" : ""}
                    onClick={() => {
                      setAuthMode(mode);
                      setAuthError("");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="field">
                Email
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@email.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                Password
                <span className="password">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete={authMode === "signin" ? "current-password" : "new-password"}
                    placeholder={authMode === "signup" ? "At least 6 characters" : ""}
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="show-password"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </span>
              </label>
              {authError && (
                <p className="error" role="alert">
                  {authError}
                </p>
              )}
              <Button type="submit" className="full">
                {authBusy ? "Please wait…" : authMode === "signin" ? "Sign in" : "Create account"}
              </Button>
              {googleEnabled && (
                <>
                  <div className="or">or</div>
                  <Button variant="outline" className="full" onClick={signInWithGoogle}>
                    <span className="g-logo" aria-hidden="true">
                      G
                    </span>
                    Continue with Google
                  </Button>
                </>
              )}
            </form>
          )}
          {modal === "signout" && (
            <>
              <p className="muted">
                Your kitchen is saved to your account and removed from this device.
              </p>
              <Button variant="danger" className="full" onClick={signOut}>
                Sign out
              </Button>
            </>
          )}
          {modal === "create" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = newKitchen.trim();
                if (!name) return;
                if (kitchens.includes(name)) {
                  setToast(`${name} already exists`);
                  return;
                }
                setKitchens((ks) => [...ks, name]);
                setKitchen(name);
                setModal(null);
              }}
            >
              <label className="field">
                Name
                <input
                  value={newKitchen}
                  onChange={(e) => setNewKitchen(e.target.value)}
                  placeholder="e.g. Rumah"
                  required
                />
              </label>
              <Button type="submit" className="full">
                Create
              </Button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}

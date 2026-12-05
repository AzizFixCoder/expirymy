import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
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
import { selectAllOnFocus } from "./components/inputBehaviors";
import {
  Icon,
  Button,
  Modal,
} from "./components/ui";
import { initialFoods, navItems, type Food } from "./lib/foods";
import { emptyRow, type Row, type ScanState } from "./lib/rows";
import {
  type Activity,
  loadActivity,
  saveActivity,
  addActivity,
  ensureHousehold,
  pushActivity,
  fetchActivity,
} from "./lib/activity";
import { DashboardPage } from "./pages/DashboardPage";
import { InventoryPage } from "./pages/InventoryPage";
import { RecipesPage } from "./pages/RecipesPage";
import { AddPage } from "./pages/AddPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  const [page, setPage] = useState(
    window.location.pathname === "/" ? "/dashboard" : window.location.pathname,
  );
  const [foods, setFoods] = useState(initialFoods);
  const [activity, setActivity] = useState<Activity[]>(() => loadActivity());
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
  // Raw text of the quantity field while typing, so intermediate input like
  // "0." or "" isn't coerced to NaN/0 between keystrokes.
  const [quantityText, setQuantityText] = useState("1");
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
  // Raw text of each "used" field while typing; avoids "0." being coerced to 0 mid-typing.
  const [usedText, setUsedText] = useState<Record<number, string>>({});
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
  const log = (
    action: string,
    food: string,
    type: Activity["type"],
    extra?: { qty?: number; value?: number },
  ) => setActivity((a) => addActivity(a, "You", action, food, type, extra));
  // Supabase: resolve the household once, push each new entry, pull remote history.
  const householdRef = useRef<string | null>(null);
  const pushedIdsRef = useRef<Set<string>>(new Set());
  const pushedInitialRef = useRef(false);
  useEffect(() => {
    ensureHousehold("Rumah Kita").then((id) => {
      if (!id) return;
      householdRef.current = id;
      fetchActivity(id).then((remote) => {
        if (remote?.length && !pushedInitialRef.current) {
          pushedInitialRef.current = true;
          remote.forEach((r) => pushedIdsRef.current.add(r.id));
          setActivity((a) => {
            const localIds = new Set(a.map((x) => x.id));
            return [...a, ...remote.filter((r) => !localIds.has(r.id))]
              .sort((x, y) => y.at.localeCompare(x.at))
              .slice(0, 100);
          });
        }
      });
    });
  }, []);
  useEffect(() => {
    const id = householdRef.current;
    if (!id || pushedInitialRef.current) return;
    const pending = activity.filter((a) => !pushedIdsRef.current.has(a.id));
    pending.forEach((a) => {
      pushedIdsRef.current.add(a.id);
      pushActivity(a, id);
    });
  }, [activity]);
  useEffect(() => {
    saveActivity(activity);
  }, [activity]);
  const openAction = (food: Food, action: "use" | "discard" | "edit") => {
    setSelected(food);
    const initial = action === "use" ? Math.min(1, food.qty) : food.qty;
    setQuantity(initial);
    setQuantityText(String(initial));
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
        // weight/volume amounts (g, ml) are partial use of one pack; count each action as 1 item
        { qty: isUse ? quantity : 1, value: (selected.price * quantity) / selected.qty },
      );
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
    log("cooked", cooking.title, "CONSUME", {
      qty: deductions.length,
      value: deductions.reduce((sum, [id, q]) => {
        const f = foods.find((f) => f.id === +id)!;
        return sum + (f.price * q) / f.qty;
      }, 0),
    });
    updateLearning(learnCooked(learning, cooking.id));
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
            <Icon name="settings" size={19} />
            <span>Kitchen settings</span>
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
            <DashboardPage
              soon={soon}
              foods={foods}
              activity={activity}
              navigate={navigate}
              setFilter={setFilter}
              setTime={setTime}
              setOpenRecipe={setOpenRecipe}
              openAction={openAction}
            />
          )}
          {page === "/inventory" && (
            <InventoryPage
              foods={foods}
              search={search}
              setSearch={setSearch}
              filter={filter}
              setFilter={setFilter}
              navigate={navigate}
              openAction={openAction}
            />
          )}
          {page === "/recipes" && (
            <RecipesPage
              recipes={recipes}
              shownRecipes={shownRecipes}
              soon={soon}
              time={time}
              setTime={setTime}
              openRecipe={openRecipe}
              startCook={startCook}
            />
          )}
          {page === "/add" && (
            <AddPage
              kitchen={kitchen}
              importMode={importMode}
              setImportMode={setImportMode}
              rows={rows}
              setRows={setRows}
              fileName={fileName}
              scan={scan}
              handleReceipt={handleReceipt}
              askCloudNow={askCloudNow}
              saveAll={saveAll}
              navigate={navigate}
            />
          )}
          {page === "/reports" && <ReportsPage activity={activity} />}
          {page === "/settings" && (
            <SettingsPage
              kitchen={kitchen}
              kitchens={kitchens}
              learning={learning}
              setKitchen={setKitchen}
              setModal={setModal}
              setNewKitchen={setNewKitchen}
              setLearning={setLearning}
              setToast={setToast}
            />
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
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} onFocus={selectAllOnFocus} autoCapitalize="off" autoCorrect="off" spellCheck={false} required />
                </label>
              )}
              <label className="form-label">
                {modal === "edit" ? "Quantity in stock" : "Quantity"} ({selected.unit})
                <input
                  type="text"
                  inputMode="decimal"
                  onFocus={selectAllOnFocus}
                  min="0.01"
                  step="any"
                  max={modal === "edit" ? undefined : selected.qty}
                  value={quantityText}
                  onChange={(e) => {
                    setQuantityText(e.target.value);
                    const parsed = Number.parseFloat(e.target.value);
                    setQuantity(Number.isFinite(parsed) ? parsed : 0);
                  }}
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
                          type="text"
                          inputMode="decimal"
                          onFocus={selectAllOnFocus}
                          min="0"
                          max={f.qty}
                          step="any"
                          value={usedText[f.id] ?? String(used[f.id] ?? 0)}
                          onChange={(e) => {
                            setUsedText((u) => ({ ...u, [f.id]: e.target.value }));
                            const parsed = Number.parseFloat(e.target.value);
                            setUsed((u) => ({
                              ...u,
                              [f.id]: Number.isFinite(parsed) ? parsed : 0,
                            }));
                          }}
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
                    onFocus={selectAllOnFocus}
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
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

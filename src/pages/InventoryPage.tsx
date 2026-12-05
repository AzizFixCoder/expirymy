import { Icon, Button } from "../components/ui";
import { selectAllOnFocus } from "../components/inputBehaviors";
import { FoodArt, Status, type Food } from "../lib/foods";

export function InventoryPage({
  foods,
  search,
  setSearch,
  filter,
  setFilter,
  navigate,
  openAction,
}: {
  foods: Food[];
  search: string;
  setSearch: (s: string) => void;
  filter: string;
  setFilter: (f: string) => void;
  navigate: (path: string) => void;
  openAction: (food: Food, action: "use" | "discard" | "edit") => void;
}) {
  const matches = (f: Food) =>
    f.name.toLowerCase().includes(search.toLowerCase()) &&
    (filter === "All" ||
      (filter === "Expiring soon" && f.days !== null && f.days >= 0 && f.days <= 3) ||
      (filter === "Expired" && f.days !== null && f.days < 0) ||
      (filter === "Review later" && f.days === null));
  const visible = foods.filter(matches);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">KNOW WHAT YOU HAVE</div>
          <h1>
            Your kitchen stock<span className="heading-dot">.</span>
          </h1>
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
          onFocus={selectAllOnFocus}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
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
        {visible.map((f) => (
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
      {!visible.length && (
        <div className="empty-state">
          <Icon name="stock" size={35} />
          <h3>No items here</h3>
          <p>Try another search or add some groceries.</p>
        </div>
      )}
    </>
  );
}

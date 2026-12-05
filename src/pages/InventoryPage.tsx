import type { RefObject } from "react";
import { FoodCard } from "../components/FoodCard";
import { Button, Icon, type IconName } from "../components/ui";
import { STOCK_FILTERS, type Food } from "../lib/foods";

export function InventoryPage({
  foods,
  stockList,
  categories,
  search,
  setSearch,
  searchRef,
  filter,
  setFilter,
  openItem,
  quickUse,
  startScan,
}: {
  foods: Food[];
  stockList: Food[];
  categories: [string, IconName][];
  search: string;
  setSearch: (value: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  filter: string;
  setFilter: (value: string) => void;
  openItem: (food: Food) => void;
  quickUse: (food: Food) => void;
  startScan: () => void;
}) {
  return (
    <>
      <h1 className="page-title">Stock</h1>
      <label className="search">
        <Icon name="search" size={20} />
        <input
          ref={searchRef}
          aria-label="Search food"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="chips">
        {STOCK_FILTERS.map((f) => (
          <button
            className={`chip ${filter === f ? "selected" : ""}`}
            key={f}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
        {categories.map(([c, icon]) => (
          <button
            className={`chip ${filter === `cat:${c}` ? "selected" : ""}`}
            key={c}
            onClick={() => setFilter(`cat:${c}`)}
          >
            <Icon name={icon} size={18} />
            {c}
          </button>
        ))}
      </div>
      {stockList.length ? (
        <div className="grid">
          {stockList.map((f) => (
            <FoodCard key={f.id} food={f} onOpen={() => openItem(f)} onUse={() => quickUse(f)} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Icon name="stock" size={30} />
          <p>{foods.length ? "No items here" : "Your kitchen is empty"}</p>
          <Button onClick={startScan}>
            <Icon name="plus" size={18} /> Add groceries
          </Button>
        </div>
      )}
    </>
  );
}

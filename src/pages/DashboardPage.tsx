import type { Dispatch, SetStateAction } from "react";
import type { ChefRecipe } from "../ai/chef";
import { ActivityList } from "../components/ActivityList";
import { FoodCard, RecipeArt } from "../components/FoodCard";
import { Icon, SectionHead, type IconName } from "../components/ui";
import type { Activity, ReportTotals } from "../lib/activity";
import { byUrgency, rm, type Food, type Tone } from "../lib/foods";

export function DashboardPage({
  foods,
  soon,
  expiredCount,
  stockValue,
  categories,
  categoryStats,
  recipes,
  totals,
  activity,
  showAllActivity,
  setShowAllActivity,
  showStock,
  startScan,
  startManual,
  navigate,
  openItem,
  quickUse,
  setOpenRecipe,
}: {
  foods: Food[];
  soon: Food[];
  expiredCount: number;
  stockValue: number;
  categories: [string, IconName][];
  categoryStats: { name: string; icon: IconName; count: number; soon: number }[];
  recipes: ChefRecipe[];
  totals: ReportTotals;
  activity: Activity[];
  showAllActivity: boolean;
  setShowAllActivity: Dispatch<SetStateAction<boolean>>;
  showStock: (filter: string) => void;
  startScan: () => void;
  startManual: () => void;
  navigate: (path: string) => void;
  openItem: (food: Food) => void;
  quickUse: (food: Food) => void;
  setOpenRecipe: (id: string) => void;
}) {
  return (
    <>
      {(() => {
        const total = foods.length;
        const fresh = total - soon.length - expiredCount;
        const a = total ? (100 * fresh) / total : 0;
        const b = total ? (100 * (fresh + soon.length)) / total : 0;
        const legend: [Tone, string, number, string][] = [
          ["fresh", "Fresh", fresh, "All"],
          ["soon", "Use soon", soon.length, "Expiring"],
          ["expired", "Expired", expiredCount, "Expired"],
        ];
        return (
          <section className="hero" aria-label="Kitchen health">
            <div className="hero-top">
              <span className="hero-label">Kitchen health</span>
              <span className="hero-meta">
                {total} items · {rm(stockValue)}
              </span>
            </div>
            <div className="hero-body">
              <div
                className="ring"
                role="img"
                aria-label={total ? `${Math.round(a)}% of your food is fresh` : "No food yet"}
                style={
                  total
                    ? {
                        background: `conic-gradient(var(--fresh) 0 ${a}%, var(--soon) ${a}% ${b}%, var(--expired) ${b}% 100%)`,
                      }
                    : undefined
                }
              >
                <div className="ring-inner">
                  <strong>{total ? `${Math.round(a)}%` : "0"}</strong>
                  <small>{total ? "fresh" : "items"}</small>
                </div>
              </div>
              <div className="hero-legend">
                {legend.map(([tone, label, n, f]) => (
                  <button key={tone} onClick={() => showStock(f)} disabled={!total}>
                    <i className={`lg ${tone}`} />
                    <span>{label}</span>
                    <b>{n}</b>
                  </button>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      <div className="quick-actions">
        <button className="qa primary" onClick={startScan}>
          <span className="qa-icon">
            <Icon name="camera" size={22} />
          </span>
          Scan
        </button>
        <button className="qa" onClick={startManual}>
          <span className="qa-icon">
            <Icon name="edit" size={22} />
          </span>
          Manual
        </button>
        <button className="qa" onClick={() => navigate("/recipes")}>
          <span className="qa-icon">
            <Icon name="chef" size={22} />
          </span>
          AI Chef
        </button>
      </div>

      {foods.length > 0 && (
        <>
          <SectionHead title="Use first" action="view all" onAction={() => showStock("All")} />
          {categories.length > 1 && (
            <div className="chips">
              {categories.map(([c, icon]) => (
                <button className="chip" key={c} onClick={() => showStock(`cat:${c}`)}>
                  <Icon name={icon} size={18} />
                  {c}
                </button>
              ))}
            </div>
          )}
          <div className="grid">
            {[...foods]
              .sort(byUrgency)
              .slice(0, 4)
              .map((f) => (
                <FoodCard
                  key={f.id}
                  food={f}
                  onOpen={() => openItem(f)}
                  onUse={() => quickUse(f)}
                />
              ))}
          </div>
        </>
      )}

      {recipes.length > 0 && (
        <>
          <SectionHead title="AI Chef" action="view all" onAction={() => navigate("/recipes")} />
          <div className="grid">
            {recipes.slice(0, 2).map((r) => (
              <button
                className="card mini-recipe"
                key={r.id}
                onClick={() => {
                  setOpenRecipe(r.id);
                  navigate("/recipes");
                }}
              >
                <RecipeArt recipe={r} size={44} />
                <span className="card-name">{r.title}</span>
                <span className="card-foot">
                  <span>
                    <Icon name="clock" size={14} /> {r.minutes} min
                  </span>
                  {r.ingredients.some((i) => i.soon) && (
                    <span className="pill soon">Use first</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <SectionHead title="Insights" />
      <div className="bento">
        <div className="tile good">
          <span className="tile-icon">
            <Icon name="check" size={18} />
          </span>
          <small>Used</small>
          <strong>{rm(totals.value)}</strong>
          <span>{totals.consumed} items</span>
        </div>
        <div className="tile bad">
          <span className="tile-icon">
            <Icon name="trash" size={18} />
          </span>
          <small>Wasted</small>
          <strong>{rm(totals.wasteValue)}</strong>
          <span>{totals.wasted} items</span>
        </div>
        {totals.consumed + totals.wasted > 0 &&
          (() => {
            const usedPct = Math.round((100 * totals.consumed) / (totals.consumed + totals.wasted));
            return (
              <div className="tile wide">
                <div className="split-head">
                  <strong>{usedPct}%</strong>
                  <span className="muted">used, not wasted</span>
                </div>
                <div
                  className="split-bar"
                  role="img"
                  aria-label={`${usedPct}% used, ${100 - usedPct}% wasted`}
                >
                  <span style={{ width: `${usedPct}%` }} />
                </div>
              </div>
            );
          })()}
        {categoryStats.length > 0 && (
          <div className="tile wide breakdown">
            <div className="split-head">
              <strong>{categoryStats.length}</strong>
              <span className="muted">
                {categoryStats.length === 1 ? "category" : "categories"}
              </span>
            </div>
            {categoryStats.map((c) => (
              <button
                className="breakdown-row"
                key={c.name}
                onClick={() => showStock(`cat:${c.name}`)}
              >
                <span className="breakdown-label">
                  <Icon name={c.icon} size={16} />
                  {c.name}
                </span>
                <span className="breakdown-bar">
                  <span style={{ width: `${(100 * c.count) / categoryStats[0].count}%` }} />
                  {c.soon > 0 && (
                    <span
                      className="soon"
                      style={{ width: `${(100 * c.soon) / categoryStats[0].count}%` }}
                    />
                  )}
                </span>
                <span className="muted">{c.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <SectionHead
        title="Activity"
        action={activity.length > 5 ? (showAllActivity ? "less" : "view all") : undefined}
        onAction={() => setShowAllActivity((v) => !v)}
      />
      <ActivityList activity={activity} limit={showAllActivity ? 50 : 5} />
    </>
  );
}

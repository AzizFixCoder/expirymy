import { Icon, Button } from "../components/ui";
import { matchFood } from "../ai/foodDictionary";
import type { ChefRecipe } from "../ai/chef";
import type { Food } from "../lib/foods";

export function RecipesPage({
  recipes,
  shownRecipes,
  soon,
  time,
  setTime,
  openRecipe,
  startCook,
}: {
  recipes: ChefRecipe[];
  shownRecipes: ChefRecipe[];
  soon: Food[];
  time: string;
  setTime: (t: string) => void;
  openRecipe: string;
  startCook: (r: ChefRecipe) => void;
}) {
  return (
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
                <div className={`recipe-illustration ${art?.color === "egg" ? "egg" : "bread"}`}>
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
        Recipe ideas are illustrative. Check ingredients for allergies and always follow food
        safety guidance.
      </p>
    </>
  );
}

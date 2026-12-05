import type { ChefRecipe } from "../ai/chef";
import { RecipeArt } from "../components/FoodCard";
import { Button, Icon } from "../components/ui";

export function RecipesPage({
  recipes,
  openRecipe,
  startCook,
}: {
  recipes: ChefRecipe[];
  openRecipe: string;
  startCook: (recipe: ChefRecipe) => void;
}) {
  return (
    <>
      <h1 className="page-title">AI Chef</h1>
      {recipes.length ? (
        <div className="recipe-list">
          {recipes.map((r) => (
            <article className="card recipe-card" key={r.id}>
              <RecipeArt recipe={r} size={72} />
              <div className="recipe-body">
                <h3>{r.title}</h3>
                <span className="muted meta">
                  <Icon name="clock" size={14} /> {r.minutes} min · {r.servings} servings
                </span>
                <ul className="ingredients">
                  {r.ingredients.map((item) => (
                    <li key={`${item.foodId ?? "missing"}-${item.name}`}>
                      <span>{item.name}</span>
                      {item.soon && <span className="pill soon">Use first</span>}
                      {item.foodId === null ? (
                        <span className="pill expired">Missing</span>
                      ) : (
                        !item.enough && <span className="pill soon">Low</span>
                      )}
                      <span className="muted qty">
                        {item.qty} {item.unit}
                      </span>
                    </li>
                  ))}
                </ul>
                <details open={r.id === openRecipe}>
                  <summary>
                    Steps <Icon name="chevron" size={16} />
                  </summary>
                  <ol>
                    {r.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </details>
                <Button onClick={() => startCook(r)}>
                  <Icon name="check" size={18} /> Cooked
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty">
          <Icon name="chef" size={30} />
          <p>Add groceries to get recipes</p>
        </div>
      )}
    </>
  );
}

import type { ChefRecipe } from "../ai/chef";
import { matchFood } from "../ai/foodDictionary";
import { expiry, rm, type Food } from "../lib/foods";
import { Icon } from "./ui";

export function FoodCard({
  food,
  onOpen,
  onUse,
}: {
  food: Food;
  onOpen: () => void;
  onUse: () => void;
}) {
  const e = expiry(food.days);
  return (
    <div className="card food-card">
      <button className="card-open" onClick={onOpen} aria-label={`${food.name}, ${e.text}`} />
      <span className={`pill ${e.tone}`}>{e.text}</span>
      <button className="quick" onClick={onUse} aria-label={`Use 1 ${food.unit} of ${food.name}`}>
        <Icon name="check" size={17} />
      </button>
      <span className={`art ${food.color}`}>
        <Icon name={food.kind} size={44} />
      </span>
      <span className="card-name">{food.name}</span>
      <span className="card-foot">
        <strong>{rm(food.price)}</strong>
        <span>
          {food.qty} {food.unit}
        </span>
      </span>
    </div>
  );
}
export function RecipeArt({ recipe, size = 56 }: { recipe: ChefRecipe; size?: number }) {
  if (recipe.id === "french-toast") {
    return <img className="recipe-art" src="/images/french-toast.png" alt="" />;
  }
  const entry = matchFood(recipe.ingredients[0]?.name ?? "")?.entry;
  return (
    <span className={`recipe-art art ${entry?.color ?? "green"}`}>
      <Icon name={entry?.icon ?? "chef"} size={size} />
    </span>
  );
}

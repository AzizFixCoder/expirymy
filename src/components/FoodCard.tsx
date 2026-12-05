import type { ChefRecipe } from "../ai/chef";
import { matchFood } from "../ai/foodDictionary";
import { expiry, rm, type Food } from "../lib/foods";
import { dishPhoto, foodPhoto } from "../lib/foodPhotos";
import { Icon, type IconName } from "./ui";

/** A real photo of the food on its tinted tile, or its icon when there is no photo. */
export function FoodArt({
  name,
  kind,
  color,
  size = 44,
  className = "",
}: {
  name: string;
  kind: IconName;
  color: string;
  size?: number;
  className?: string;
}) {
  const photo = foodPhoto(name);
  return (
    <span
      className={`art ${color} ${photo ? "has-photo" : ""} ${photo?.fill ? "fill" : ""} ${className}`}
    >
      {photo ? <img src={photo.src} alt="" loading="lazy" /> : <Icon name={kind} size={size} />}
    </span>
  );
}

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
      <FoodArt name={food.name} kind={food.kind} color={food.color} />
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
  const dish = dishPhoto(recipe.id);
  if (dish) return <img className="recipe-art" src={dish} alt="" loading="lazy" />;
  const main = recipe.ingredients[0]?.name ?? "";
  const entry = matchFood(main)?.entry;
  return (
    <FoodArt
      name={main}
      kind={entry?.icon ?? "chef"}
      color={entry?.color ?? "green"}
      size={size}
      className="recipe-art"
    />
  );
}

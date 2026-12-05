import { matchFood } from "../ai/foodDictionary";

// Real photos bundled in public/images, so they work offline. Every food in
// the dictionary has one. Cut-outs (PNG, transparent) sit on the tinted tile;
// the rest are full photos (JPG) that fill it. Credits: public/images/CREDITS.md
const CUTOUTS = new Set([
  "ayam",
  "bawang_besar",
  "bawang_merah",
  "bawang_putih",
  "bayam",
  "brokoli",
  "cendawan",
  "cili",
  "daging",
  "daun_bawang",
  "epal",
  "halia",
  "ikan",
  "kacang_panjang",
  "keju",
  "kentang",
  "kobis",
  "labu",
  "limau",
  "lobak_merah",
  "minyak",
  "oren",
  "pisang",
  "roti",
  "roti_canai",
  "sardin",
  "sawi",
  "serai",
  "susu",
  "telur",
  "terung",
  "timun",
  "tomato",
  "tuna",
  "udang",
]);

const DISH_PHOTOS: Record<string, string> = {
  "french-toast": "/images/french-toast.png",
  "mee-goreng": "/images/dishes/mee-goreng.jpg",
  "nasi-goreng": "/images/dishes/nasi-goreng.jpg",
  "telur-dadar": "/images/dishes/telur-dadar.jpg",
  "kari-dal": "/images/dishes/kari-dal.jpg",
};

export type FoodPhoto = { src: string; fill: boolean };

/** Photo for a food the user named, or null when the name is not a known food. */
export function foodPhoto(name: string): FoodPhoto | null {
  const key = matchFood(name)?.entry.key;
  if (!key) return null;
  return CUTOUTS.has(key)
    ? { src: `/images/food/${key}.png`, fill: false }
    : { src: `/images/food/${key}.jpg`, fill: true };
}

/** Photo of the finished dish, if there is one. */
export function dishPhoto(recipeId: string): string | null {
  return DISH_PHOTOS[recipeId] ?? null;
}

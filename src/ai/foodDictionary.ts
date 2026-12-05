// Kamus barang runcit Malaysia.
// Each entry maps the many ways an item appears on a Malaysian receipt or in a
// kitchen (Malay, English, brand names, receipt abbreviations) to one canonical
// ingredient, with a typical shelf life used to estimate the expiry date.
//
// Shelf lives are conservative home-storage estimates for unopened products,
// not food-safety guarantees. Users always review them before saving.

export type FoodIcon = "bread" | "egg" | "milk" | "carrot" | "leaf" | "stock";
export type Storage = "Fridge" | "Pantry" | "Freezer";

export type FoodEntry = {
  /** Canonical key, referenced by recipes. */
  key: string;
  /** Display name used in the app. */
  name: string;
  category: string;
  storage: Storage;
  /** Typical days until expiry from purchase. */
  shelfDays: number;
  /** Default unit when the receipt gives no pack size. */
  unit: string;
  icon: FoodIcon;
  color: "bread" | "egg" | "milk" | "green";
  /** Lowercase words or phrases that identify this item. */
  aliases: string[];
};

export const FOOD_DICTIONARY: FoodEntry[] = [
  // Roti & bijirin
  { key: "roti", name: "Roti", category: "Bakery", storage: "Pantry", shelfDays: 4, unit: "slices", icon: "bread", color: "bread",
    aliases: ["roti", "bread", "gardenia", "massimo", "high 5", "hi5", "wholemeal", "roti putih", "roti gandum", "rt ptih", "rt", "toast"] },
  { key: "roti_canai", name: "Roti canai beku", category: "Frozen", storage: "Freezer", shelfDays: 90, unit: "pcs", icon: "bread", color: "bread",
    aliases: ["roti canai", "kawan", "paratha", "roti paratha", "rt canai"] },
  { key: "beras", name: "Beras", category: "Grains", storage: "Pantry", shelfDays: 365, unit: "kg", icon: "stock", color: "bread",
    aliases: ["beras", "rice", "jasmine", "faiza", "jati", "beras wangi", "basmathi", "basmati", "brs"] },
  { key: "mee", name: "Mee kuning", category: "Noodles", storage: "Fridge", shelfDays: 5, unit: "g", icon: "stock", color: "bread",
    aliases: ["mee kuning", "yellow noodle", "mee basah", "mi kuning"] },
  { key: "mee_segera", name: "Mee segera", category: "Noodles", storage: "Pantry", shelfDays: 240, unit: "pcs", icon: "stock", color: "bread",
    aliases: ["maggi", "mee segera", "instant noodle", "cintan", "mamee", "ibumie", "indomie", "mi sedap"] },
  { key: "bihun", name: "Bihun", category: "Noodles", storage: "Pantry", shelfDays: 365, unit: "g", icon: "stock", color: "bread",
    aliases: ["bihun", "beehoon", "bee hoon", "rice vermicelli", "mihun"] },
  { key: "kuey_teow", name: "Kuey teow", category: "Noodles", storage: "Fridge", shelfDays: 3, unit: "g", icon: "stock", color: "bread",
    aliases: ["kuey teow", "kway teow", "koay teow", "kuetiau", "flat rice noodle"] },
  { key: "tepung", name: "Tepung gandum", category: "Baking", storage: "Pantry", shelfDays: 240, unit: "kg", icon: "stock", color: "bread",
    aliases: ["tepung", "flour", "tepung gandum", "blue key", "cap sauh", "tpg"] },
  { key: "oat", name: "Oat", category: "Grains", storage: "Pantry", shelfDays: 270, unit: "g", icon: "stock", color: "bread",
    aliases: ["oat", "oats", "quaker", "captain oats", "oatmeal"] },

  // Telur, tenusu
  { key: "telur", name: "Telur", category: "Eggs", storage: "Fridge", shelfDays: 21, unit: "pcs", icon: "egg", color: "egg",
    aliases: ["telur", "egg", "eggs", "telur ayam", "telur kampung", "telur gred", "tlr", "omega egg", "lay hong", "ql egg"] },
  { key: "susu", name: "Susu segar", category: "Dairy", storage: "Fridge", shelfDays: 7, unit: "ml", icon: "milk", color: "milk",
    aliases: ["susu", "milk", "susu segar", "fresh milk", "farm fresh", "dutch lady", "dl", "goodday", "good day", "marigold", "fm milk", "full cream"] },
  { key: "susu_pekat", name: "Susu pekat", category: "Dairy", storage: "Pantry", shelfDays: 365, unit: "can", icon: "milk", color: "milk",
    aliases: ["susu pekat", "condensed milk", "pekat manis", "evaporated", "susu cair", "ideal milk", "f&n pekat", "teapot"] },
  { key: "yogurt", name: "Yogurt", category: "Dairy", storage: "Fridge", shelfDays: 14, unit: "tub", icon: "milk", color: "milk",
    aliases: ["yogurt", "yoghurt", "dairy champ", "greek yogurt", "yoplait", "nestle yogurt"] },
  { key: "keju", name: "Keju", category: "Dairy", storage: "Fridge", shelfDays: 30, unit: "pcs", icon: "milk", color: "milk",
    aliases: ["keju", "cheese", "cheddar", "mozzarella", "chesdale", "kraft single", "slice cheese"] },
  { key: "mentega", name: "Mentega", category: "Dairy", storage: "Fridge", shelfDays: 60, unit: "g", icon: "milk", color: "milk",
    aliases: ["mentega", "butter", "planta", "buttercup", "anchor butter", "golden churn", "marjerin", "margarine"] },
  { key: "santan", name: "Santan", category: "Pantry", storage: "Fridge", shelfDays: 2, unit: "ml", icon: "milk", color: "milk",
    aliases: ["santan", "coconut milk", "kara", "santan segar", "ayam brand santan", "krim kelapa", "coconut cream"] },

  // Protein
  { key: "ayam", name: "Ayam", category: "Meat", storage: "Fridge", shelfDays: 2, unit: "g", icon: "stock", color: "green",
    aliases: ["ayam", "chicken", "ayam segar", "drumstick", "kepak", "wing", "dada ayam", "chicken breast", "peha ayam", "ayam bersih", "ayam standard", "chkn"] },
  { key: "daging", name: "Daging lembu", category: "Meat", storage: "Fridge", shelfDays: 3, unit: "g", icon: "stock", color: "green",
    aliases: ["daging", "beef", "daging lembu", "batang pinang", "daging cincang", "minced beef", "topside"] },
  { key: "ikan", name: "Ikan", category: "Seafood", storage: "Fridge", shelfDays: 2, unit: "g", icon: "stock", color: "green",
    aliases: ["ikan", "fish", "kembung", "selar", "tilapia", "siakap", "tenggiri", "kerisi", "cencaru", "bawal", "pari"] },
  { key: "udang", name: "Udang", category: "Seafood", storage: "Fridge", shelfDays: 2, unit: "g", icon: "stock", color: "green",
    aliases: ["udang", "prawn", "shrimp", "udang putih", "udang galah"] },
  { key: "sotong", name: "Sotong", category: "Seafood", storage: "Fridge", shelfDays: 2, unit: "g", icon: "stock", color: "green",
    aliases: ["sotong", "squid", "calamari"] },
  { key: "ikan_bilis", name: "Ikan bilis", category: "Dried", storage: "Pantry", shelfDays: 90, unit: "g", icon: "stock", color: "green",
    aliases: ["ikan bilis", "bilis", "anchovy", "anchovies", "ikn bilis"] },
  { key: "sardin", name: "Sardin tin", category: "Canned", storage: "Pantry", shelfDays: 730, unit: "can", icon: "stock", color: "green",
    aliases: ["sardin", "sardine", "ayam brand sardin", "ligo", "king cup"] },
  { key: "tuna", name: "Tuna tin", category: "Canned", storage: "Pantry", shelfDays: 730, unit: "can", icon: "stock", color: "green",
    aliases: ["tuna", "tuna flakes", "tuna chunk"] },
  { key: "sosej", name: "Sosej", category: "Frozen", storage: "Freezer", shelfDays: 60, unit: "pcs", icon: "stock", color: "green",
    aliases: ["sosej", "sausage", "frankfurter", "ramly", "cheesy sausage", "hotdog", "nugget", "ayamas", "nuget"] },
  { key: "tauhu", name: "Tauhu", category: "Soy", storage: "Fridge", shelfDays: 4, unit: "pcs", icon: "stock", color: "green",
    aliases: ["tauhu", "tofu", "taukua", "tauhu goreng", "fucuk", "fu chuk"] },
  { key: "tempe", name: "Tempe", category: "Soy", storage: "Fridge", shelfDays: 4, unit: "pcs", icon: "stock", color: "green",
    aliases: ["tempe", "tempeh"] },

  // Sayur
  { key: "bayam", name: "Bayam", category: "Vegetables", storage: "Fridge", shelfDays: 3, unit: "g", icon: "leaf", color: "green",
    aliases: ["bayam", "spinach", "baby spinach", "bayam merah", "bayam hijau"] },
  { key: "kangkung", name: "Kangkung", category: "Vegetables", storage: "Fridge", shelfDays: 2, unit: "g", icon: "leaf", color: "green",
    aliases: ["kangkung", "water spinach", "morning glory"] },
  { key: "sawi", name: "Sawi", category: "Vegetables", storage: "Fridge", shelfDays: 4, unit: "g", icon: "leaf", color: "green",
    aliases: ["sawi", "choy sum", "caisim", "pak choy", "bok choy", "sawi manis", "sawi pahit"] },
  { key: "kobis", name: "Kubis", category: "Vegetables", storage: "Fridge", shelfDays: 10, unit: "g", icon: "leaf", color: "green",
    aliases: ["kobis", "kubis", "cabbage", "kobis bulat", "kobis cina", "napa cabbage"] },
  { key: "brokoli", name: "Brokoli", category: "Vegetables", storage: "Fridge", shelfDays: 5, unit: "g", icon: "leaf", color: "green",
    aliases: ["brokoli", "broccoli", "bunga kobis", "cauliflower"] },
  { key: "lobak_merah", name: "Lobak merah", category: "Vegetables", storage: "Fridge", shelfDays: 14, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["lobak merah", "carrot", "carrots", "lobak"] },
  { key: "kentang", name: "Kentang", category: "Vegetables", storage: "Pantry", shelfDays: 21, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["kentang", "potato", "potatoes", "ubi kentang"] },
  { key: "tomato", name: "Tomato", category: "Vegetables", storage: "Fridge", shelfDays: 6, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["tomato", "tomatoes", "tomato cameron"] },
  { key: "timun", name: "Timun", category: "Vegetables", storage: "Fridge", shelfDays: 6, unit: "pcs", icon: "leaf", color: "green",
    aliases: ["timun", "cucumber", "timun jepun"] },
  { key: "terung", name: "Terung", category: "Vegetables", storage: "Fridge", shelfDays: 5, unit: "pcs", icon: "leaf", color: "green",
    aliases: ["terung", "brinjal", "eggplant", "terung panjang"] },
  { key: "bendi", name: "Bendi", category: "Vegetables", storage: "Fridge", shelfDays: 3, unit: "g", icon: "leaf", color: "green",
    aliases: ["bendi", "okra", "lady finger", "ladies finger"] },
  { key: "kacang_panjang", name: "Kacang panjang", category: "Vegetables", storage: "Fridge", shelfDays: 4, unit: "g", icon: "leaf", color: "green",
    aliases: ["kacang panjang", "long bean", "long beans", "kacang buncis", "french bean", "buncis"] },
  { key: "taugeh", name: "Taugeh", category: "Vegetables", storage: "Fridge", shelfDays: 2, unit: "g", icon: "leaf", color: "green",
    aliases: ["taugeh", "tauge", "bean sprout", "bean sprouts", "taugé"] },
  { key: "jagung", name: "Jagung", category: "Vegetables", storage: "Fridge", shelfDays: 3, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["jagung", "corn", "sweet corn", "jagung manis"] },
  { key: "labu", name: "Labu", category: "Vegetables", storage: "Pantry", shelfDays: 30, unit: "g", icon: "carrot", color: "bread",
    aliases: ["labu", "pumpkin", "labu manis", "butternut"] },
  { key: "cendawan", name: "Cendawan", category: "Vegetables", storage: "Fridge", shelfDays: 4, unit: "g", icon: "leaf", color: "green",
    aliases: ["cendawan", "mushroom", "mushrooms", "shimeji", "enoki", "button mushroom", "cendawan tiram"] },

  // Perasa segar
  { key: "bawang_merah", name: "Bawang merah", category: "Aromatics", storage: "Pantry", shelfDays: 30, unit: "g", icon: "carrot", color: "bread",
    aliases: ["bawang merah", "shallot", "shallots", "red onion", "bwg merah"] },
  { key: "bawang_putih", name: "Bawang putih", category: "Aromatics", storage: "Pantry", shelfDays: 60, unit: "g", icon: "carrot", color: "bread",
    aliases: ["bawang putih", "garlic", "bwg putih"] },
  { key: "bawang_besar", name: "Bawang besar", category: "Aromatics", storage: "Pantry", shelfDays: 30, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["bawang besar", "big onion", "onion", "bawang holland", "bwg besar"] },
  { key: "cili", name: "Cili", category: "Aromatics", storage: "Fridge", shelfDays: 7, unit: "g", icon: "carrot", color: "bread",
    aliases: ["cili", "chili", "chilli", "cili merah", "cili padi", "cili hijau", "chilli padi"] },
  { key: "cili_kering", name: "Cili kering", category: "Dried", storage: "Pantry", shelfDays: 180, unit: "g", icon: "carrot", color: "bread",
    aliases: ["cili kering", "dried chilli", "cili boh", "chili paste", "cili giling"] },
  { key: "halia", name: "Halia", category: "Aromatics", storage: "Fridge", shelfDays: 21, unit: "g", icon: "carrot", color: "bread",
    aliases: ["halia", "ginger"] },
  { key: "serai", name: "Serai", category: "Aromatics", storage: "Fridge", shelfDays: 14, unit: "g", icon: "leaf", color: "green",
    aliases: ["serai", "lemongrass", "lemon grass"] },
  { key: "daun_bawang", name: "Daun bawang", category: "Aromatics", storage: "Fridge", shelfDays: 5, unit: "g", icon: "leaf", color: "green",
    aliases: ["daun bawang", "spring onion", "scallion", "daun sup", "celery"] },
  { key: "limau", name: "Limau", category: "Fruit", storage: "Fridge", shelfDays: 14, unit: "pcs", icon: "leaf", color: "green",
    aliases: ["limau", "lime", "limau nipis", "limau kasturi", "lemon", "calamansi"] },

  // Buah
  { key: "pisang", name: "Pisang", category: "Fruit", storage: "Pantry", shelfDays: 4, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["pisang", "banana", "bananas", "pisang berangan", "pisang emas", "cavendish"] },
  { key: "epal", name: "Epal", category: "Fruit", storage: "Fridge", shelfDays: 21, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["epal", "apple", "apples", "fuji", "gala", "granny smith"] },
  { key: "betik", name: "Betik", category: "Fruit", storage: "Pantry", shelfDays: 4, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["betik", "papaya"] },
  { key: "tembikai", name: "Tembikai", category: "Fruit", storage: "Fridge", shelfDays: 7, unit: "pcs", icon: "leaf", color: "green",
    aliases: ["tembikai", "watermelon"] },
  { key: "oren", name: "Oren", category: "Fruit", storage: "Fridge", shelfDays: 14, unit: "pcs", icon: "carrot", color: "bread",
    aliases: ["oren", "orange", "oranges", "mandarin", "limau mandarin"] },

  // Pantri (bahan asas)
  { key: "minyak", name: "Minyak masak", category: "Pantry", storage: "Pantry", shelfDays: 365, unit: "L", icon: "stock", color: "bread",
    aliases: ["minyak", "cooking oil", "minyak masak", "buruh", "saji", "seri murni", "knife", "vesawit", "palm oil"] },
  { key: "gula", name: "Gula", category: "Pantry", storage: "Pantry", shelfDays: 730, unit: "kg", icon: "stock", color: "bread",
    aliases: ["gula", "sugar", "gula pasir", "csr", "prai", "gula perang"] },
  { key: "garam", name: "Garam", category: "Pantry", storage: "Pantry", shelfDays: 1095, unit: "g", icon: "stock", color: "bread",
    aliases: ["garam", "salt"] },
  { key: "kicap", name: "Kicap", category: "Sauces", storage: "Pantry", shelfDays: 365, unit: "ml", icon: "stock", color: "bread",
    aliases: ["kicap", "soy sauce", "kicap manis", "kicap masin", "habhal", "jalen", "kipas udang", "kicap lemak", "tamin"] },
  { key: "sos_tiram", name: "Sos tiram", category: "Sauces", storage: "Pantry", shelfDays: 365, unit: "ml", icon: "stock", color: "bread",
    aliases: ["sos tiram", "oyster sauce", "lee kum kee", "lkk"] },
  { key: "sos_cili", name: "Sos cili", category: "Sauces", storage: "Pantry", shelfDays: 365, unit: "ml", icon: "stock", color: "bread",
    aliases: ["sos cili", "chili sauce", "chilli sauce", "life sos", "kimball", "maggi chili", "sos tomato", "tomato sauce", "ketchup"] },
  { key: "belacan", name: "Belacan", category: "Pantry", storage: "Pantry", shelfDays: 365, unit: "g", icon: "stock", color: "bread",
    aliases: ["belacan", "shrimp paste", "budu", "cincalok"] },
  { key: "rempah_kari", name: "Serbuk kari", category: "Spices", storage: "Pantry", shelfDays: 365, unit: "g", icon: "stock", color: "bread",
    aliases: ["serbuk kari", "curry powder", "baba's", "babas", "adabi", "rempah kari", "kari ikan", "kari daging"] },
  { key: "kacang_dal", name: "Kacang dal", category: "Pantry", storage: "Pantry", shelfDays: 365, unit: "g", icon: "stock", color: "bread",
    aliases: ["kacang dal", "dhal", "dal", "lentil", "lentils"] },
];

const BY_KEY = new Map(FOOD_DICTIONARY.map((e) => [e.key, e]));

export function getFoodEntry(key: string): FoodEntry | undefined {
  return BY_KEY.get(key);
}

/** Lowercase, strip accents and punctuation, collapse spaces. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9&' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function bigrams(s: string): string[] {
  const t = ` ${s} `;
  const out: string[] = [];
  for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
  return out;
}

/** Sørensen–Dice similarity on character bigrams, 0..1. Tolerates OCR typos. */
export function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const A = bigrams(a);
  const B = bigrams(b);
  const counts = new Map<string, number>();
  for (const g of A) counts.set(g, (counts.get(g) ?? 0) + 1);
  let hits = 0;
  for (const g of B) {
    const n = counts.get(g) ?? 0;
    if (n > 0) {
      hits++;
      counts.set(g, n - 1);
    }
  }
  return (2 * hits) / (A.length + B.length);
}

export type FoodMatch = { entry: FoodEntry; confidence: number };

/**
 * Find the dictionary entry that best matches free text such as a receipt line
 * ("GDNIA RT PTH 400G") or an inventory name ("Telur kampung").
 * Returns null when nothing matches well enough.
 */
export function matchFood(text: string, minConfidence = 0.6): FoodMatch | null {
  const q = normalize(text);
  if (!q) return null;
  const qWords = q.split(" ");
  let best: FoodMatch | null = null;

  for (const entry of FOOD_DICTIONARY) {
    for (const alias of entry.aliases) {
      const a = normalize(alias);
      let score = 0;
      // Whole alias appears as words in the text: strongest signal. Longer
      // aliases are more specific, so "telur kampung" beats "telur".
      if (` ${q} `.includes(` ${a} `)) {
        score = 0.85 + Math.min(0.15, a.length / 100);
      } else if (a.length >= 4) {
        // Fuzzy: compare the alias against every window of the same word count.
        const n = a.split(" ").length;
        for (let i = 0; i + n <= qWords.length; i++) {
          const window = qWords.slice(i, i + n).join(" ");
          score = Math.max(score, similarity(window, a) * 0.9);
        }
      }
      if (score > (best?.confidence ?? 0)) best = { entry, confidence: score };
    }
  }
  return best && best.confidence >= minConfidence ? best : null;
}

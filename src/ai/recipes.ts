// Resepi rumah Malaysia: everyday dishes that use the groceries Malaysian
// households commonly have. Each ingredient points to a key in
// foodDictionary.ts. Amounts are for 2 servings.
//
// `amount` gives the quantity per unit, because different kitchens record the
// same food differently (eggs in pcs, bread in slices, milk in ml).
// Staples (salt, oil, sugar, soy sauce...) are assumed to be in the kitchen and
// are not deducted from stock.

export type RecipeIngredient = {
  key: string;
  amount: Record<string, number>;
  /** Nice to have, not required to make the dish. */
  optional?: boolean;
};

export type Recipe = {
  id: string;
  title: string;
  subtitle: string;
  minutes: number;
  servings: number;
  ingredients: RecipeIngredient[];
  staples: string[];
  steps: string[];
  tags: string[];
};

const g = (n: number) => ({ g: n, kg: n / 1000, pcs: 1, ikat: 1, pack: 1 });
const ml = (n: number) => ({ ml: n, L: n / 1000, l: n / 1000, can: 1, pack: 1, carton: 1 });
const pcs = (n: number) => ({ pcs: n, biji: n, g: n * 50, slices: n, pack: 1, tub: 1, can: 1 });

export const RECIPES: Recipe[] = [
  {
    id: "french-toast",
    title: "Roti telur (French toast)",
    subtitle: "A little less waste. A lovely breakfast.",
    minutes: 15,
    servings: 2,
    ingredients: [
      { key: "roti", amount: { slices: 4, pcs: 4, g: 120 } },
      { key: "telur", amount: pcs(2) },
      { key: "susu", amount: ml(100), optional: true },
      { key: "mentega", amount: { g: 15, pcs: 1, tub: 1 }, optional: true },
    ],
    staples: ["gula", "minyak"],
    steps: [
      "Pukul telur dengan susu dan sedikit gula.",
      "Celup roti di kedua-dua belah.",
      "Goreng dengan sedikit mentega atau minyak hingga keperangan. Hidang panas.",
    ],
    tags: ["breakfast", "quick"],
  },
  {
    id: "telur-dadar",
    title: "Telur dadar",
    subtitle: "Ten minutes, and nothing goes to waste.",
    minutes: 10,
    servings: 2,
    ingredients: [
      { key: "telur", amount: pcs(3) },
      { key: "bawang_besar", amount: pcs(0.5), optional: true },
      { key: "cili", amount: g(10), optional: true },
      { key: "daun_bawang", amount: g(10), optional: true },
      { key: "tomato", amount: pcs(1), optional: true },
    ],
    staples: ["garam", "minyak"],
    steps: [
      "Hiris bawang, cili dan daun bawang.",
      "Pukul telur bersama hirisan dan secubit garam.",
      "Goreng dalam minyak panas, terbalikkan sekali hingga masak.",
    ],
    tags: ["quick", "budget"],
  },
  {
    id: "scrambled-eggs",
    title: "Telur hancur berkrim",
    subtitle: "Simple, comforting, and ready in minutes.",
    minutes: 10,
    servings: 2,
    ingredients: [
      { key: "telur", amount: pcs(3) },
      { key: "susu", amount: ml(50) },
      { key: "roti", amount: { slices: 2, pcs: 2, g: 60 }, optional: true },
    ],
    staples: ["garam", "mentega"],
    steps: [
      "Pukul telur dengan susu dan secubit garam.",
      "Panaskan kuali tidak melekat dengan api perlahan.",
      "Kacau perlahan hingga telur baru masak. Hidang bersama roti bakar.",
    ],
    tags: ["breakfast", "quick"],
  },
  {
    id: "nasi-goreng",
    title: "Nasi goreng kampung",
    subtitle: "Yesterday's rice, today's favourite.",
    minutes: 20,
    servings: 2,
    ingredients: [
      { key: "beras", amount: { g: 300, kg: 0.3, pcs: 1, pack: 1 } },
      { key: "telur", amount: pcs(2) },
      { key: "ikan_bilis", amount: g(30), optional: true },
      { key: "kangkung", amount: g(100), optional: true },
      { key: "cili", amount: g(15), optional: true },
      { key: "bawang_merah", amount: g(30), optional: true },
      { key: "bawang_putih", amount: g(10), optional: true },
    ],
    staples: ["minyak", "garam", "kicap"],
    steps: [
      "Tumbuk cili, bawang merah dan bawang putih.",
      "Tumis bahan tumbuk dan ikan bilis hingga garing.",
      "Masukkan telur, kacau, kemudian nasi dan sayur. Perasakan dengan garam dan kicap.",
    ],
    tags: ["leftovers", "dinner"],
  },
  {
    id: "maggi-goreng",
    title: "Maggi goreng",
    subtitle: "The mamak classic, made at home.",
    minutes: 15,
    servings: 2,
    ingredients: [
      { key: "mee_segera", amount: pcs(2) },
      { key: "telur", amount: pcs(2) },
      { key: "sawi", amount: g(100), optional: true },
      { key: "ayam", amount: g(100), optional: true },
      { key: "taugeh", amount: g(50), optional: true },
      { key: "tauhu", amount: pcs(1), optional: true },
    ],
    staples: ["minyak", "kicap", "sos_cili"],
    steps: [
      "Celur mee separuh masak, toskan.",
      "Tumis bawang putih, masukkan ayam atau tauhu dan telur.",
      "Masukkan mee, sayur, kicap dan sos cili. Goreng dengan api besar.",
    ],
    tags: ["quick", "dinner"],
  },
  {
    id: "mee-goreng",
    title: "Mee goreng mamak",
    subtitle: "Bold, smoky, and full of good things.",
    minutes: 20,
    servings: 2,
    ingredients: [
      { key: "mee", amount: g(300) },
      { key: "telur", amount: pcs(1) },
      { key: "sawi", amount: g(100), optional: true },
      { key: "taugeh", amount: g(80), optional: true },
      { key: "tauhu", amount: pcs(1), optional: true },
      { key: "kentang", amount: pcs(1), optional: true },
      { key: "udang", amount: g(100), optional: true },
    ],
    staples: ["minyak", "kicap", "sos_cili"],
    steps: [
      "Tumis bawang putih dan cili boh.",
      "Masukkan udang, tauhu dan kentang rebus, kemudian telur.",
      "Masukkan mee, sayur, kicap dan sos. Gaul rata dan hidang dengan limau.",
    ],
    tags: ["dinner"],
  },
  {
    id: "bihun-goreng",
    title: "Bihun goreng",
    subtitle: "Light, quick, and easy to share.",
    minutes: 20,
    servings: 2,
    ingredients: [
      { key: "bihun", amount: g(150) },
      { key: "telur", amount: pcs(1), optional: true },
      { key: "kobis", amount: g(100), optional: true },
      { key: "lobak_merah", amount: pcs(1), optional: true },
      { key: "ayam", amount: g(100), optional: true },
      { key: "taugeh", amount: g(50), optional: true },
    ],
    staples: ["minyak", "kicap", "sos_tiram"],
    steps: [
      "Rendam bihun hingga lembut, toskan.",
      "Tumis bawang putih, masukkan ayam, lobak merah dan kobis.",
      "Masukkan bihun, kicap dan sos tiram. Gaul hingga rata.",
    ],
    tags: ["dinner"],
  },
  {
    id: "sayur-campur",
    title: "Sayur campur goreng",
    subtitle: "Every vegetable in the fridge, in one pan.",
    minutes: 15,
    servings: 2,
    ingredients: [
      { key: "kobis", amount: g(150), optional: true },
      { key: "lobak_merah", amount: pcs(1), optional: true },
      { key: "brokoli", amount: g(150), optional: true },
      { key: "cendawan", amount: g(100), optional: true },
      { key: "jagung", amount: pcs(1), optional: true },
      { key: "sawi", amount: g(100), optional: true },
      { key: "udang", amount: g(100), optional: true },
    ],
    staples: ["minyak", "sos_tiram", "bawang_putih"],
    steps: [
      "Potong semua sayur yang ada, saiz yang sama.",
      "Tumis bawang putih, masukkan sayur keras dahulu (lobak, brokoli).",
      "Masukkan sayur lembut dan sos tiram. Masak sekejap supaya sayur masih rangup.",
    ],
    tags: ["vegetables", "quick"],
  },
  {
    id: "kangkung-belacan",
    title: "Kangkung goreng belacan",
    subtitle: "Two minutes in a hot wok.",
    minutes: 10,
    servings: 2,
    ingredients: [
      { key: "kangkung", amount: g(250) },
      { key: "cili", amount: g(15), optional: true },
      { key: "bawang_merah", amount: g(20), optional: true },
      { key: "udang", amount: g(80), optional: true },
    ],
    staples: ["minyak", "belacan", "bawang_putih"],
    steps: [
      "Tumbuk cili, bawang dan belacan.",
      "Tumis hingga wangi, masukkan udang jika ada.",
      "Masukkan kangkung, goreng dengan api besar sekejap sahaja.",
    ],
    tags: ["vegetables", "quick"],
  },
  {
    id: "bayam-air",
    title: "Sayur bayam air",
    subtitle: "Gentle, nourishing, and very Malaysian.",
    minutes: 15,
    servings: 2,
    ingredients: [
      { key: "bayam", amount: g(200) },
      { key: "ikan_bilis", amount: g(20), optional: true },
      { key: "telur", amount: pcs(1), optional: true },
      { key: "jagung", amount: pcs(1), optional: true },
    ],
    staples: ["bawang_putih", "garam"],
    steps: [
      "Tumis bawang putih dan ikan bilis.",
      "Masukkan air dan biarkan mendidih.",
      "Masukkan bayam, kemudian pecahkan telur dan kacau perlahan. Perasakan.",
    ],
    tags: ["vegetables", "soup"],
  },
  {
    id: "sup-sayur",
    title: "Sup sayur lobak",
    subtitle: "Make something good from what you have.",
    minutes: 30,
    servings: 2,
    ingredients: [
      { key: "lobak_merah", amount: pcs(2) },
      { key: "kentang", amount: pcs(1), optional: true },
      { key: "kobis", amount: g(100), optional: true },
      { key: "ayam", amount: g(150), optional: true },
      { key: "tomato", amount: pcs(1), optional: true },
      { key: "daun_bawang", amount: g(10), optional: true },
    ],
    staples: ["garam", "bawang_putih"],
    steps: [
      "Rebus ayam dengan bawang putih untuk dapatkan stok.",
      "Masukkan lobak dan kentang, masak hingga lembut.",
      "Masukkan kobis dan tomato. Perasakan dan tabur daun bawang.",
    ],
    tags: ["soup", "dinner"],
  },
  {
    id: "carrot-soup",
    title: "Sup lobak merah berkrim",
    subtitle: "Silky, sweet, and kind to old carrots.",
    minutes: 30,
    servings: 2,
    ingredients: [
      { key: "lobak_merah", amount: pcs(3) },
      { key: "susu", amount: ml(150) },
      { key: "bawang_besar", amount: pcs(0.5), optional: true },
      { key: "kentang", amount: pcs(1), optional: true },
    ],
    staples: ["garam", "mentega"],
    steps: [
      "Kupas, potong dan rebus lobak (dan kentang) hingga lembut.",
      "Kisar bersama sedikit air rebusan hingga licin.",
      "Masukkan susu, perasakan dan panaskan perlahan.",
    ],
    tags: ["soup"],
  },
  {
    id: "ayam-masak-kicap",
    title: "Ayam masak kicap",
    subtitle: "Sweet, savoury, and loved by everyone.",
    minutes: 35,
    servings: 2,
    ingredients: [
      { key: "ayam", amount: g(400) },
      { key: "bawang_besar", amount: pcs(1), optional: true },
      { key: "kentang", amount: pcs(1), optional: true },
      { key: "cili", amount: g(10), optional: true },
      { key: "halia", amount: g(10), optional: true },
    ],
    staples: ["kicap", "minyak", "bawang_putih", "gula"],
    steps: [
      "Gaul ayam dengan garam dan kunyit, goreng separuh masak.",
      "Tumis bawang, bawang putih dan halia hingga layu.",
      "Masukkan ayam, kentang, kicap dan sedikit air. Masak hingga kuah pekat.",
    ],
    tags: ["dinner", "protein"],
  },
  {
    id: "ayam-goreng-kunyit",
    title: "Ayam goreng kunyit",
    subtitle: "Crispy, golden, and simple.",
    minutes: 30,
    servings: 2,
    ingredients: [
      { key: "ayam", amount: g(400) },
      { key: "halia", amount: g(10), optional: true },
      { key: "serai", amount: g(10), optional: true },
    ],
    staples: ["garam", "minyak"],
    steps: [
      "Perap ayam dengan kunyit, garam, halia dan serai selama 15 minit.",
      "Goreng dalam minyak panas dengan api sederhana.",
      "Angkat bila keemasan dan masak sepenuhnya.",
    ],
    tags: ["dinner", "protein"],
  },
  {
    id: "ikan-goreng",
    title: "Ikan goreng kunyit",
    subtitle: "Fresh fish deserves to be eaten today.",
    minutes: 20,
    servings: 2,
    ingredients: [
      { key: "ikan", amount: { g: 400, kg: 0.4, pcs: 2, ekor: 2 } },
      { key: "limau", amount: pcs(1), optional: true },
    ],
    staples: ["garam", "minyak"],
    steps: [
      "Bersihkan ikan, toreh di kedua-dua belah.",
      "Gaul dengan kunyit dan garam.",
      "Goreng hingga garing. Hidang dengan perahan limau.",
    ],
    tags: ["dinner", "protein"],
  },
  {
    id: "masak-lemak",
    title: "Sayur masak lemak",
    subtitle: "Use up the santan before it turns.",
    minutes: 25,
    servings: 2,
    ingredients: [
      { key: "santan", amount: ml(200) },
      { key: "kobis", amount: g(150), optional: true },
      { key: "labu", amount: g(150), optional: true },
      { key: "lobak_merah", amount: pcs(1), optional: true },
      { key: "kacang_panjang", amount: g(100), optional: true },
      { key: "udang", amount: g(100), optional: true },
      { key: "ikan_bilis", amount: g(20), optional: true },
    ],
    staples: ["garam", "bawang_merah"],
    steps: [
      "Tumbuk bawang, cili padi dan kunyit.",
      "Rebus bahan tumbuk dengan sedikit air, masukkan udang atau ikan bilis.",
      "Masukkan sayur dan santan. Kacau perlahan supaya santan tak pecah.",
    ],
    tags: ["vegetables", "dinner"],
  },
  {
    id: "kari-dal",
    title: "Kari dal sayur",
    subtitle: "Hearty, cheap, and full of vegetables.",
    minutes: 35,
    servings: 2,
    ingredients: [
      { key: "kacang_dal", amount: g(150) },
      { key: "terung", amount: pcs(1), optional: true },
      { key: "kentang", amount: pcs(1), optional: true },
      { key: "lobak_merah", amount: pcs(1), optional: true },
      { key: "tomato", amount: pcs(1), optional: true },
      { key: "bendi", amount: g(80), optional: true },
    ],
    staples: ["rempah_kari", "minyak", "bawang_besar", "garam"],
    steps: [
      "Rebus dal hingga lembut.",
      "Tumis bawang dan serbuk kari hingga naik bau.",
      "Masukkan sayur dan dal, masak hingga sayur empuk.",
    ],
    tags: ["vegetables", "dinner"],
  },
  {
    id: "bubur-nasi",
    title: "Bubur nasi ayam",
    subtitle: "Comfort in a bowl, from a little rice.",
    minutes: 40,
    servings: 2,
    ingredients: [
      { key: "beras", amount: { g: 150, kg: 0.15, pcs: 1, pack: 1 } },
      { key: "ayam", amount: g(150), optional: true },
      { key: "halia", amount: g(10), optional: true },
      { key: "daun_bawang", amount: g(10), optional: true },
      { key: "lobak_merah", amount: pcs(1), optional: true },
    ],
    staples: ["garam", "bawang_putih"],
    steps: [
      "Rebus beras dengan banyak air dan halia hingga kembang.",
      "Masukkan ayam dan lobak, masak hingga empuk.",
      "Perasakan dan tabur daun bawang serta bawang goreng.",
    ],
    tags: ["soup", "comfort"],
  },
  {
    id: "sardin-sambal",
    title: "Sambal sardin",
    subtitle: "Pantry hero for busy nights.",
    minutes: 15,
    servings: 2,
    ingredients: [
      { key: "sardin", amount: { can: 1, pcs: 1, g: 425 } },
      { key: "bawang_besar", amount: pcs(1), optional: true },
      { key: "tomato", amount: pcs(1), optional: true },
      { key: "cili", amount: g(10), optional: true },
      { key: "limau", amount: pcs(1), optional: true },
    ],
    staples: ["minyak", "garam"],
    steps: [
      "Tumis bawang dan cili hingga layu.",
      "Masukkan sardin dan tomato, hancurkan sedikit.",
      "Masak sekejap, perah limau dan hidang dengan nasi.",
    ],
    tags: ["quick", "budget"],
  },
  {
    id: "tauhu-sumbat",
    title: "Tauhu goreng kicap",
    subtitle: "Soft inside, crisp outside.",
    minutes: 20,
    servings: 2,
    ingredients: [
      { key: "tauhu", amount: pcs(2) },
      { key: "taugeh", amount: g(80), optional: true },
      { key: "timun", amount: pcs(1), optional: true },
      { key: "cili", amount: g(10), optional: true },
    ],
    staples: ["minyak", "kicap"],
    steps: [
      "Goreng tauhu hingga garing di luar.",
      "Celur taugeh, hiris timun.",
      "Hidang tauhu bersama sayur dan kuah kicap cili.",
    ],
    tags: ["quick", "vegetables"],
  },
  {
    id: "cucur-pisang",
    title: "Cucur pisang",
    subtitle: "Overripe bananas make the best cucur.",
    minutes: 20,
    servings: 2,
    ingredients: [
      { key: "pisang", amount: pcs(4) },
      { key: "tepung", amount: { g: 100, kg: 0.1, pcs: 1, pack: 1 } },
      { key: "telur", amount: pcs(1), optional: true },
    ],
    staples: ["gula", "garam", "minyak"],
    steps: [
      "Lenyekkan pisang, campurkan tepung, gula dan secubit garam.",
      "Masukkan sedikit air hingga adunan pekat.",
      "Sudukan ke dalam minyak panas, goreng hingga keperangan.",
    ],
    tags: ["snack", "sweet"],
  },
  {
    id: "smoothie",
    title: "Smoothie pisang susu",
    subtitle: "Five minutes, two glasses, zero waste.",
    minutes: 5,
    servings: 2,
    ingredients: [
      { key: "pisang", amount: pcs(2) },
      { key: "susu", amount: ml(300) },
      { key: "yogurt", amount: { tub: 0.5, pcs: 1, g: 100, ml: 100 }, optional: true },
      { key: "oat", amount: g(30), optional: true },
    ],
    staples: ["gula"],
    steps: [
      "Masukkan pisang, susu, yogurt dan oat ke dalam pengisar.",
      "Kisar hingga licin, tambah gula atau ais jika suka.",
      "Hidang segera.",
    ],
    tags: ["breakfast", "quick", "sweet"],
  },
  {
    id: "oat-yogurt",
    title: "Oat yogurt buah",
    subtitle: "Breakfast that rescues your fruit bowl.",
    minutes: 5,
    servings: 2,
    ingredients: [
      { key: "yogurt", amount: { tub: 1, pcs: 2, g: 200, ml: 200 } },
      { key: "oat", amount: g(60), optional: true },
      { key: "pisang", amount: pcs(1), optional: true },
      { key: "epal", amount: pcs(1), optional: true },
      { key: "betik", amount: pcs(0.5), optional: true },
    ],
    staples: [],
    steps: [
      "Potong buah yang ada.",
      "Lapiskan yogurt, oat dan buah dalam mangkuk.",
      "Hidang sejuk.",
    ],
    tags: ["breakfast", "quick"],
  },
];

// Common foods database. Macros are per serving.
// serving: human label, grams: serving size in grams (approx), calories, protein(g), carbs(g), fiber(g)
import { EXTRA_FOODS } from "./extraFoods.js";

const CORE_FOODS = [
  // Proteins
  { id: "chicken-breast", name: "Chicken Breast (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 165, protein: 31, carbs: 0, fiber: 0 },
  { id: "chicken-thigh", name: "Chicken Thigh (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 209, protein: 26, carbs: 0, fiber: 0 },
  { id: "egg-whole", name: "Egg (whole, large)", category: "Protein", serving: "1 large (50 g)", grams: 50, calories: 72, protein: 6, carbs: 0.4, fiber: 0 },
  { id: "egg-white", name: "Egg Whites", category: "Protein", serving: "100 g", grams: 100, calories: 52, protein: 11, carbs: 0.7, fiber: 0 },
  { id: "salmon", name: "Salmon (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 206, protein: 22, carbs: 0, fiber: 0 },
  { id: "tuna-canned", name: "Tuna (canned in water)", category: "Protein", serving: "100 g", grams: 100, calories: 116, protein: 26, carbs: 0, fiber: 0 },
  { id: "turkey-breast", name: "Turkey Breast (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 135, protein: 29, carbs: 0, fiber: 0 },
  { id: "lean-beef", name: "Lean Beef (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 250, protein: 26, carbs: 0, fiber: 0 },
  { id: "pork-loin", name: "Pork Loin (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 143, protein: 26, carbs: 0, fiber: 0 },
  { id: "shrimp", name: "Shrimp (cooked)", category: "Protein", serving: "100 g", grams: 100, calories: 99, protein: 24, carbs: 0.2, fiber: 0 },
  { id: "tofu-firm", name: "Tofu (firm)", category: "Protein", serving: "100 g", grams: 100, calories: 76, protein: 8, carbs: 1.9, fiber: 0.3 },
  { id: "tempeh", name: "Tempeh", category: "Protein", serving: "100 g", grams: 100, calories: 192, protein: 20, carbs: 7.6, fiber: 5 },
  { id: "greek-yogurt", name: "Greek Yogurt (plain, nonfat)", category: "Protein", serving: "170 g (1 cup)", grams: 170, calories: 100, protein: 17, carbs: 6, fiber: 0 },
  { id: "cottage-cheese", name: "Cottage Cheese (low-fat)", category: "Protein", serving: "100 g", grams: 100, calories: 98, protein: 11, carbs: 3.4, fiber: 0 },
  { id: "whey-protein", name: "Whey Protein Powder", category: "Protein", serving: "1 scoop (30 g)", grams: 30, calories: 120, protein: 24, carbs: 3, fiber: 1 },

  // Carbs / Grains
  { id: "white-rice", name: "White Rice (cooked)", category: "Grains", serving: "1 cup (158 g)", grams: 158, calories: 206, protein: 4.3, carbs: 45, fiber: 0.6 },
  { id: "brown-rice", name: "Brown Rice (cooked)", category: "Grains", serving: "1 cup (195 g)", grams: 195, calories: 216, protein: 5, carbs: 45, fiber: 3.5 },
  { id: "oats", name: "Oats (dry)", category: "Grains", serving: "1/2 cup (40 g)", grams: 40, calories: 150, protein: 5, carbs: 27, fiber: 4 },
  { id: "quinoa", name: "Quinoa (cooked)", category: "Grains", serving: "1 cup (185 g)", grams: 185, calories: 222, protein: 8, carbs: 39, fiber: 5 },
  { id: "whole-wheat-bread", name: "Whole Wheat Bread", category: "Grains", serving: "1 slice (28 g)", grams: 28, calories: 81, protein: 4, carbs: 14, fiber: 2 },
  { id: "white-bread", name: "White Bread", category: "Grains", serving: "1 slice (25 g)", grams: 25, calories: 66, protein: 2, carbs: 13, fiber: 0.6 },
  { id: "pasta", name: "Pasta (cooked)", category: "Grains", serving: "1 cup (140 g)", grams: 140, calories: 220, protein: 8, carbs: 43, fiber: 2.5 },
  { id: "sweet-potato", name: "Sweet Potato (baked)", category: "Grains", serving: "1 medium (130 g)", grams: 130, calories: 112, protein: 2, carbs: 26, fiber: 3.9 },
  { id: "potato", name: "Potato (boiled)", category: "Grains", serving: "1 medium (150 g)", grams: 150, calories: 131, protein: 3, carbs: 30, fiber: 2.7 },
  { id: "tortilla", name: "Whole Wheat Tortilla", category: "Grains", serving: "1 medium (45 g)", grams: 45, calories: 120, protein: 4, carbs: 20, fiber: 3 },

  // Fruits
  { id: "banana", name: "Banana", category: "Fruit", serving: "1 medium (118 g)", grams: 118, calories: 105, protein: 1.3, carbs: 27, fiber: 3.1 },
  { id: "apple", name: "Apple", category: "Fruit", serving: "1 medium (182 g)", grams: 182, calories: 95, protein: 0.5, carbs: 25, fiber: 4.4 },
  { id: "orange", name: "Orange", category: "Fruit", serving: "1 medium (131 g)", grams: 131, calories: 62, protein: 1.2, carbs: 15, fiber: 3.1 },
  { id: "blueberries", name: "Blueberries", category: "Fruit", serving: "1 cup (148 g)", grams: 148, calories: 84, protein: 1.1, carbs: 21, fiber: 3.6 },
  { id: "strawberries", name: "Strawberries", category: "Fruit", serving: "1 cup (152 g)", grams: 152, calories: 49, protein: 1, carbs: 12, fiber: 3 },
  { id: "avocado", name: "Avocado", category: "Fruit", serving: "1/2 avocado (100 g)", grams: 100, calories: 160, protein: 2, carbs: 9, fiber: 7 },
  { id: "mango", name: "Mango", category: "Fruit", serving: "1 cup (165 g)", grams: 165, calories: 99, protein: 1.4, carbs: 25, fiber: 2.6 },
  { id: "grapes", name: "Grapes", category: "Fruit", serving: "1 cup (151 g)", grams: 151, calories: 104, protein: 1.1, carbs: 27, fiber: 1.4 },

  // Vegetables
  { id: "broccoli", name: "Broccoli (cooked)", category: "Vegetable", serving: "1 cup (156 g)", grams: 156, calories: 55, protein: 3.7, carbs: 11, fiber: 5.1 },
  { id: "spinach", name: "Spinach (raw)", category: "Vegetable", serving: "2 cups (60 g)", grams: 60, calories: 14, protein: 1.7, carbs: 2.2, fiber: 1.3 },
  { id: "mixed-salad", name: "Mixed Salad Greens", category: "Vegetable", serving: "2 cups (85 g)", grams: 85, calories: 15, protein: 1.5, carbs: 2.5, fiber: 1.5 },
  { id: "carrots", name: "Carrots (raw)", category: "Vegetable", serving: "1 medium (61 g)", grams: 61, calories: 25, protein: 0.6, carbs: 6, fiber: 1.7 },
  { id: "tomato", name: "Tomato", category: "Vegetable", serving: "1 medium (123 g)", grams: 123, calories: 22, protein: 1.1, carbs: 4.8, fiber: 1.5 },
  { id: "cucumber", name: "Cucumber", category: "Vegetable", serving: "1 cup sliced (104 g)", grams: 104, calories: 16, protein: 0.7, carbs: 3.8, fiber: 0.5 },
  { id: "bell-pepper", name: "Bell Pepper", category: "Vegetable", serving: "1 medium (119 g)", grams: 119, calories: 31, protein: 1.2, carbs: 7.2, fiber: 2.5 },
  { id: "onion", name: "Onion (raw)", category: "Vegetable", serving: "1/2 cup (80 g)", grams: 80, calories: 32, protein: 0.9, carbs: 7.5, fiber: 1.4 },
  { id: "mushrooms", name: "Mushrooms (cooked)", category: "Vegetable", serving: "1 cup (156 g)", grams: 156, calories: 44, protein: 3.4, carbs: 8, fiber: 3.4 },
  { id: "asparagus", name: "Asparagus (cooked)", category: "Vegetable", serving: "6 spears (90 g)", grams: 90, calories: 20, protein: 2.2, carbs: 3.7, fiber: 1.8 },

  // Dairy & fats
  { id: "milk-whole", name: "Milk (whole)", category: "Dairy", serving: "1 cup (244 ml)", grams: 244, calories: 149, protein: 8, carbs: 12, fiber: 0 },
  { id: "milk-skim", name: "Milk (skim)", category: "Dairy", serving: "1 cup (245 ml)", grams: 245, calories: 83, protein: 8, carbs: 12, fiber: 0 },
  { id: "cheddar", name: "Cheddar Cheese", category: "Dairy", serving: "1 oz (28 g)", grams: 28, calories: 113, protein: 7, carbs: 0.4, fiber: 0 },
  { id: "mozzarella", name: "Mozzarella (part-skim)", category: "Dairy", serving: "1 oz (28 g)", grams: 28, calories: 72, protein: 7, carbs: 0.8, fiber: 0 },
  { id: "butter", name: "Butter", category: "Dairy", serving: "1 tbsp (14 g)", grams: 14, calories: 102, protein: 0.1, carbs: 0, fiber: 0 },
  { id: "olive-oil", name: "Olive Oil", category: "Fats", serving: "1 tbsp (14 g)", grams: 14, calories: 119, protein: 0, carbs: 0, fiber: 0 },
  { id: "almonds", name: "Almonds", category: "Fats", serving: "1 oz (28 g)", grams: 28, calories: 164, protein: 6, carbs: 6, fiber: 3.5 },
  { id: "peanut-butter", name: "Peanut Butter", category: "Fats", serving: "2 tbsp (32 g)", grams: 32, calories: 188, protein: 8, carbs: 6, fiber: 2 },
  { id: "walnuts", name: "Walnuts", category: "Fats", serving: "1 oz (28 g)", grams: 28, calories: 185, protein: 4.3, carbs: 3.9, fiber: 1.9 },
  { id: "chia-seeds", name: "Chia Seeds", category: "Fats", serving: "2 tbsp (24 g)", grams: 24, calories: 116, protein: 4, carbs: 10, fiber: 8 },

  // Legumes
  { id: "lentils", name: "Lentils (cooked)", category: "Legumes", serving: "1 cup (198 g)", grams: 198, calories: 230, protein: 18, carbs: 40, fiber: 16 },
  { id: "chickpeas", name: "Chickpeas (cooked)", category: "Legumes", serving: "1 cup (164 g)", grams: 164, calories: 269, protein: 14.5, carbs: 45, fiber: 12.5 },
  { id: "black-beans", name: "Black Beans (cooked)", category: "Legumes", serving: "1 cup (172 g)", grams: 172, calories: 227, protein: 15, carbs: 41, fiber: 15 },
  { id: "kidney-beans", name: "Kidney Beans (cooked)", category: "Legumes", serving: "1 cup (177 g)", grams: 177, calories: 225, protein: 15, carbs: 40, fiber: 13 },
  { id: "edamame", name: "Edamame (shelled)", category: "Legumes", serving: "1 cup (155 g)", grams: 155, calories: 188, protein: 18, carbs: 14, fiber: 8 },

  // Common meals / snacks
  { id: "protein-shake-milk", name: "Protein Shake (with milk)", category: "Meals", serving: "1 shake (350 ml)", grams: 350, calories: 280, protein: 35, carbs: 18, fiber: 2 },
  { id: "paneer", name: "Paneer", category: "Protein", serving: "100 g", grams: 100, calories: 265, protein: 18, carbs: 6, fiber: 0 },
  { id: "dal-cooked", name: "Dal (cooked lentil curry)", category: "Meals", serving: "1 cup (200 g)", grams: 200, calories: 180, protein: 12, carbs: 28, fiber: 8 },
  { id: "roti", name: "Roti / Chapati", category: "Grains", serving: "1 medium (40 g)", grams: 40, calories: 120, protein: 3.5, carbs: 22, fiber: 3 },
  { id: "idli", name: "Idli", category: "Grains", serving: "2 pieces (100 g)", grams: 100, calories: 116, protein: 4, carbs: 24, fiber: 2 },
  { id: "dosa-plain", name: "Plain Dosa", category: "Meals", serving: "1 medium (100 g)", grams: 100, calories: 168, protein: 4, carbs: 30, fiber: 2 },
  { id: "curd", name: "Curd / Dahi (plain)", category: "Dairy", serving: "100 g", grams: 100, calories: 60, protein: 3.5, carbs: 4.7, fiber: 0 },
  { id: "hummus", name: "Hummus", category: "Snacks", serving: "2 tbsp (30 g)", grams: 30, calories: 70, protein: 2, carbs: 5, fiber: 1.5 },
  { id: "dark-chocolate", name: "Dark Chocolate (70%)", category: "Snacks", serving: "30 g", grams: 30, calories: 170, protein: 2.2, carbs: 13, fiber: 3 },
  { id: "granola", name: "Granola", category: "Snacks", serving: "1/2 cup (50 g)", grams: 50, calories: 220, protein: 5, carbs: 35, fiber: 4 },
];

// Merge core + extended foods, skipping any duplicate ids or names.
// Core foods get common alternate names too so searches like "kela" or "dahi" find them first.
const CORE_KEYWORDS = {
  "chicken-breast": "murgh",
  "chicken-thigh": "murgh",
  "egg-whole": "anda",
  "egg-white": "anda",
  "greek-yogurt": "dahi yogurt",
  "whey-protein": "shake",
  "white-rice": "chawal",
  "brown-rice": "chawal",
  "white-bread": "toast",
  "whole-wheat-bread": "toast",
  "sweet-potato": "shakarkandi",
  potato: "aloo",
  roti: "chapati phulka",
  idli: "idly",
  "dosa-plain": "dose",
  "dal-cooked": "daal",
  banana: "kela",
  apple: "seb",
  orange: "santra",
  mango: "aam",
  grapes: "angoor",
  "bell-pepper": "capsicum shimla mirch",
  onion: "pyaz",
  tomato: "tamatar",
  carrots: "gajar",
  cucumber: "kheera",
  spinach: "palak",
  mushrooms: "khumb",
  "milk-whole": "doodh",
  "milk-skim": "doodh",
  curd: "dahi yogurt",
  butter: "makhan",
  almonds: "badam",
  walnuts: "akhrot",
  "peanut-butter": "spread",
  "olive-oil": "oil",
  paneer: "cottage cheese",
  hummus: "dip",
};

const coreWithKeywords = CORE_FOODS.map((food) =>
  food.keywords
    ? food
    : { ...food, keywords: (CORE_KEYWORDS[food.id] || "").split(/\s+/).filter(Boolean) }
);

const seenIds = new Set(coreWithKeywords.map((f) => f.id));
const seenNames = new Set(coreWithKeywords.map((f) => f.name.toLowerCase()));
const uniqueExtras = EXTRA_FOODS.filter((f) => {
  const name = f.name.toLowerCase();
  if (seenIds.has(f.id) || seenNames.has(name)) return false;
  seenIds.add(f.id);
  seenNames.add(name);
  return true;
});

export const FOOD_DB = [...coreWithKeywords, ...uniqueExtras];

export const CATEGORIES = ["All", ...Array.from(new Set(FOOD_DB.map((f) => f.category)))];

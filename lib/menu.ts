/** Shared (client + server) menu vocabulary. */

export const CATEGORIES = [
  { id: "appetizer", label: "Appetizer", plural: "Appetizers" },
  { id: "main", label: "Main", plural: "Mains" },
  { id: "side", label: "Side", plural: "Sides" },
  { id: "dessert", label: "Dessert", plural: "Desserts" },
  { id: "drink", label: "Drink", plural: "Drinks" },
  { id: "supplies", label: "Supplies", plural: "Supplies" },
] as const;

export type Category = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as Category[];
export const categoryLabel = (id: string, n = 1) => {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? (n === 1 ? c.label : c.plural) : id;
};

export const TAGS = [
  { id: "vegan", label: "Vegan" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "nut-free", label: "Nut-Free" },
  { id: "dairy-free", label: "Dairy-Free" },
  { id: "spicy", label: "Spicy" },
] as const;

export type Tag = (typeof TAGS)[number]["id"];
export const TAG_IDS = TAGS.map((t) => t.id) as Tag[];
export const tagLabel = (id: string) => TAGS.find((t) => t.id === id)?.label ?? id;

export const INSPIRATION: Record<Category, string[]> = {
  appetizer: ["Bruschetta", "Spinach dip", "Spring rolls", "Cheese board"],
  main: ["Chicken curry", "Veggie lasagna", "Pulled pork sliders", "Mac & cheese"],
  side: ["Garden salad", "Garlic bread", "Roast potatoes", "Coleslaw"],
  dessert: ["Brownies", "Fruit platter", "Banana bread", "Cheesecake"],
  drink: ["Iced lemon tea", "Sparkling water", "Sangria", "Kombucha"],
  supplies: ["Paper plates", "Ice", "Napkins & cutlery", "Bin bags"],
};

export type Slots = Partial<Record<Category, number>>;

export const MAX_MEMBERS = 10;

/** "an appetizer", "a main" */
export const withArticle = (word: string) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

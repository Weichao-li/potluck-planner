/** Shared (client + server) menu vocabulary. */

export const CATEGORIES = [
  { id: "appetizer", label: "Appetiser", plural: "Appetisers" },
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
  appetizer: ["Popiah", "Satay", "Curry puffs", "Spring rolls"],
  main: ["Chicken curry", "Mee goreng", "Nasi lemak", "Fried bee hoon"],
  side: ["Sambal kangkong", "Achar", "Otah", "Chicken wings"],
  dessert: ["Ondeh-ondeh", "Kueh lapis", "Chendol", "Fruit platter"],
  drink: ["Bandung", "Teh tarik", "Barley water", "Iced lemon tea"],
  supplies: ["Paper plates", "Ice", "Napkins & cutlery", "Takeaway boxes"],
};

export type Slots = Partial<Record<Category, number>>;

export const MAX_MEMBERS = 10;

/**
 * How many dishes count toward the menu: per course, no more than the slots
 * asked for (extras don't cover a different course). Shared by the home page
 * and the event board so both show the same number.
 */
export function coveredCount(slots: Slots, countByCategory: Partial<Record<Category, number>>) {
  return CATEGORY_IDS.reduce((n, c) => n + Math.min(countByCategory[c] ?? 0, slots[c] ?? 0), 0);
}

/** How many dishes the host asked for across every course. */
export const totalSlots = (slots: Slots) => CATEGORY_IDS.reduce((n, c) => n + (slots[c] ?? 0), 0);

/** "an appetiser", "a main" */
export const withArticle = (word: string) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

/** What friends call you: "Maya" from "Maya Tan", "Jia Wei" from "Jia Wei Ong". */
export const givenName = (full: string) => {
  const parts = full.trim().split(/\s+/);
  return parts.length > 1 ? parts.slice(0, -1).join(" ") : parts[0];
};

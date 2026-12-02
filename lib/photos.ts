/**
 * Demo food photos (Wikimedia Commons, hotlinked). Credits are listed in README.md.
 * Used by the seed data and by the "Need an idea?" suggestions in the dish sheet.
 */
const commons = (path: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/500px-${path.split("/").pop()}`;

export const DEMO_PHOTOS: Record<string, string> = {
  "Butternut squash lasagna": commons("2/22/Vegetable_Lasagna_10-07_to_22_439.jpg"),
  "Maple-roasted carrots": commons(
    "d/d8/Roasted_carrots_with_spiced_labneh%2C_sumac%2C_and_mint_-_Cambridge%2C_MA.jpg"
  ),
  "Apple & oat crumble": commons("1/10/British_apple_crumble_05.jpg"),
  "Spring rolls": commons("4/4e/Golden_Vegetable_Spring_Rolls_Served_with_Dipping_Sauce.jpg"),
  "Chicken curry": commons("2/2b/Chicken_Curry_9.jpg"),
  Brownies: commons("8/8e/Several_brownies.jpg"),
};

export const isPhotoUrl = (s: string) => /^https:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 500;

/**
 * Demo food photos (Wikimedia Commons, hotlinked). Credits are listed in README.md.
 * Used by the seed data and by the "Need an idea?" suggestions in the dish sheet.
 */
const commons = (path: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/500px-${path.split("/").pop()}`;

export const DEMO_PHOTOS: Record<string, string> = {
  Popiah: commons("7/78/Popiah_2.jpg"),
  Satay: commons("3/34/Satay_Senibong.jpg"),
  "Chicken curry": commons("2/2b/Chicken_Curry_9.jpg"),
  "Mee goreng": commons("e/e0/Mee_Goreng_Mamak.jpg"),
  "Nasi lemak": commons("d/d0/Nasi_lemak_on_banana_leaf.jpg"),
  "Sambal kangkong": commons("1/1c/Sambal_kangkong_at_Toa_Payoh_Lor_4.jpg"),
  "Ondeh-ondeh": commons("1/15/Ondeh_ondeh_kueh.jpg"),
  "Kueh lapis": commons("5/5c/Kue_Lapis_In_SINGAPORE.jpg"),
  Bandung: commons("0/05/Syrup_Bandung_with_Cincau.jpg"),
  "Teh tarik": commons("2/26/Teh_Tarik.jpg"),
};

export const isPhotoUrl = (s: string) => /^https:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 500;

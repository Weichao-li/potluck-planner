/** Input limits shared by the forms (maxLength/minLength) and the server actions. */
export const LIMITS = {
  title: 80,
  location: 120,
  note: 500,
  dishName: 80,
  dishNotes: 200,
  photo: 500,
  name: 60,
  username: 30,
  passwordMin: 8,
  slotMax: 20,
} as const;

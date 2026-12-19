/** Fun aliases used on scorecards when the player has not typed a nickname. */
export const FUNNY_NICKNAMES = Object.freeze([
  'Reluctant Sharma',
  'Plum Cake Fugitive',
  'Beta No. 2',
  'Unemployed But Festive',
  'Chai-Fuelled Introvert',
  'Hostel Escapee',
  'Wedding Season Survivor',
  'Sanskaari Renegade',
  "Aunty's Worst Nightmare",
  'Last Piece Of Cake',
  "Sharma Ji's Rival",
  'NRI Cousin',
  'Polite Smile & Nod',
  'Certified Beta',
  'Doorway Loiterer',
  'Group Chat Ghost',
  "Mummy's Little Star",
  'Plum Cake Inspector',
]);

export function randomFunnyNickname(rng = Math.random) {
  const value = Math.abs(Number(rng()) || 0);
  return FUNNY_NICKNAMES[Math.floor(value * FUNNY_NICKNAMES.length) % FUNNY_NICKNAMES.length];
}

// The eight jobs and what each level of them gives: name, level, xp, then what it is worth in gold.
export const TIERS = {
  wood: [['Logs', 1, 25, 3], ['Oak logs', 15, 38, 8], ['Willow logs', 30, 68, 16], ['Yew logs', 60, 175, 45]], fish: [['Shrimp', 1, 10, 3], ['Trout', 15, 50, 9], ['Lobster', 30, 90, 20], ['Shark', 60, 110, 42]],
  cook: [['Shrimp', 1, 12, 6], ['Trout', 15, 60, 15], ['Lobster', 30, 108, 32], ['Shark', 60, 132, 65]],
  mine: [['Copper', 1, 18, 4], ['Iron', 15, 36, 11], ['Cobalt', 30, 66, 24], ['Star rock', 60, 150, 60]], smith: [['Copper bar', 1, 14, 11], ['Iron bar', 15, 34, 28], ['Cobalt bar', 30, 70, 60], ['Star bar', 60, 160, 150]],
  farm: [['Turnip', 1, 14, 4], ['Leek', 15, 34, 10], ['Pumpkin', 30, 72, 24], ['Fire pepper', 60, 150, 55]], steal: [['Farmer', 1, 12, [1, 5]], ['Baker', 15, 30, [3, 12]], ['Guard', 30, 62, [8, 30]], ['Duke', 60, 140, [25, 90]]],
};

// The eight jobs and what each level of them gives: name, level, xp, then what it is worth in gold.
export const TIERS = {
  wood: [['Logs', 1, 8, 3], ['Oak logs', 15, 12, 8], ['Willow logs', 30, 17, 16], ['Yew logs', 60, 26, 45], ['Glowwood logs', 75, 34, 80], ['Ghostwood logs', 90, 46, 140]], fish: [['Shrimp', 1, 8, 3], ['Trout', 15, 13, 9], ['Lobster', 30, 18, 20], ['Shark', 60, 27, 42], ['Manta ray', 75, 35, 75], ['Moonfish', 90, 47, 130]],
  cook: [['Shrimp', 1, 18, 6], ['Trout', 15, 28, 15], ['Lobster', 30, 40, 32], ['Shark', 60, 60, 65], ['Manta ray', 75, 80, 110], ['Moonfish', 90, 106, 190]],
  mine: [['Copper', 1, 8, 4], ['Iron', 15, 13, 11], ['Cobalt', 30, 18, 24], ['Star rock', 60, 27, 60], ['Wyrm ore', 75, 35, 110], ['Moon rock', 90, 47, 200]], smith: [['Copper bar', 1, 24, 11], ['Iron bar', 15, 38, 28], ['Cobalt bar', 30, 54, 60], ['Star bar', 60, 82, 150], ['Wyrm bar', 75, 110, 270], ['Moon bar', 90, 146, 480]],
  farm: [['Turnip', 1, 8, 4], ['Leek', 15, 13, 10], ['Pumpkin', 30, 18, 24], ['Fire pepper', 60, 27, 55], ['Honey melon', 75, 35, 95], ['Dragon fruit', 90, 47, 160]], steal: [['Farmer', 1, 9, [1, 5]], ['Baker', 15, 14, [3, 12]], ['Guard', 30, 20, [8, 30]], ['Duke', 60, 30, [25, 90]], ['Banker', 75, 40, [60, 190]], ['Queen', 90, 53, [150, 420]]],
  pray: [['Dock shrine', 1, 7], ['Old chapel', 15, 11], ['Stone circle', 30, 15], ['Cliff monastery', 60, 23], ['Star temple', 75, 30], ['Moon altar', 90, 40]],
  brew: [['Aim potion', 1, 30, 12], ['Muscle potion', 15, 45, 30], ['Stone skin potion', 30, 60, 60], ['Fireproof potion', 45, 84, 90], ['Healing potion', 60, 104, 150], ['Fury potion', 75, 150, 300], ['Everything potion', 90, 210, 600]],
};

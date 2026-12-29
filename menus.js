// Prototype menu data. Calories and protein are from memory and approximate; prices are rough
// national guesses. Replace both with checked figures before treating the game as accurate.
// Item: [name, price $, calories, protein g, food weight g]
// Everywhere sells some kind of drink.
const withDrink = items => items.some(([n]) => /coke|baja|shake|frap|mocha|frozen/i.test(n)) ? items : [...items, ['Large Soda', 2.29, 280, 0, 600]];
const M = (name, kind, match, items) => ({ name, kind, match, items: withDrink(items).map(([n, price, cal, protein, grams]) => ({ name: n, price, cal, protein, grams })) });

export const CHAINS = {
  mcdonalds: M("McDonald's", 'burger', /^mc ?donald/i, [
    ['McDouble', 3.49, 390, 22, 155], ['McChicken', 2.99, 390, 14, 145], ['Big Mac', 5.79, 590, 25, 215],
    ['Double Quarter Pounder', 7.99, 740, 48, 280], ['10 McNuggets', 5.99, 410, 23, 160],
    ['Large Fries', 4.29, 480, 7, 150], ['Hotcakes', 4.49, 580, 9, 220], ['2 Apple Pies', 3.19, 460, 4, 160], ['Large Coke', 1.89, 290, 0, 600]]),
  tacobell: M('Taco Bell', 'taco', /^taco bell/i, [
    ['Cheesy Bean & Rice Burrito', 1.69, 420, 9, 170], ['Beefy 5-Layer Burrito', 3.69, 490, 18, 245], ['Crunchy Taco', 1.99, 170, 8, 78],
    ['Crunchwrap Supreme', 5.49, 530, 16, 255], ['Chicken Quesadilla', 5.49, 510, 27, 185],
    ['Nachos BellGrande', 5.49, 740, 16, 310], ['Cinnamon Twists', 1.49, 170, 1, 35], ['Large Baja Blast', 2.89, 280, 0, 600]]),
  wendys: M("Wendy's", 'burger', /^wendy/i, [
    ["Dave's Single", 6.29, 590, 30, 240], ['Baconator', 9.49, 960, 57, 305], ['Jr. Bacon Cheeseburger', 3.69, 370, 19, 150],
    ['4 Crispy Nuggets', 1.69, 180, 9, 60], ['Large Chili', 4.69, 340, 22, 340], ['Large Fries', 3.79, 470, 7, 185], ['Large Chocolate Frosty', 3.19, 590, 15, 440]]),
  burgerking: M('Burger King', 'burger', /^burger king/i, [
    ['Whopper', 6.49, 670, 31, 290], ['Double Whopper', 7.99, 920, 51, 375], ['Whopper Jr.', 3.29, 330, 15, 145],
    ['8 Chicken Fries', 4.29, 260, 13, 90], ['Large Onion Rings', 3.99, 520, 7, 150], ['Chocolate Shake', 3.99, 620, 13, 400]]),
  subway: M('Subway', 'sandwich', /^subway/i, [
    ['Footlong Meatball', 8.99, 860, 40, 560], ['Footlong Italian B.M.T.', 9.99, 800, 38, 450], ['Footlong Turkey', 9.99, 540, 40, 440],
    ['6-inch Tuna', 6.29, 450, 20, 235], ['Footlong Cookie', 5.00, 1330, 14, 290], ['Chocolate Chip Cookie', 1.29, 210, 2, 45]]),
  chickfila: M('Chick-fil-A', 'chicken', /^chick.?fil.?a/i, [
    ['Chicken Sandwich', 5.29, 420, 29, 180], ['12 Nuggets', 6.75, 380, 40, 170], ['Large Waffle Fries', 3.15, 600, 7, 165],
    ['Spicy Deluxe', 6.29, 550, 33, 235], ['Cookies & Cream Shake', 5.15, 630, 13, 420], ['Mac & Cheese', 4.75, 450, 20, 225]]),
  kfc: M('KFC', 'chicken', /^(kfc|kentucky fried)/i, [
    ['Chicken Pot Pie', 5.99, 720, 26, 400], ['Famous Bowl', 6.49, 740, 26, 530], ['Fried Chicken Breast', 4.99, 390, 39, 165],
    ['Chicken Sandwich', 5.99, 650, 34, 215], ['Biscuit', 1.49, 180, 4, 55], ['Large Mashed Potatoes', 4.99, 420, 8, 470], ['8-piece Bucket', 23.99, 2080, 155, 1000]]),
  popeyes: M('Popeyes', 'chicken', /^popeye/i, [
    ['Chicken Sandwich', 5.99, 700, 28, 220], ['3 Tenders', 7.49, 445, 38, 150], ['Large Cajun Fries', 4.99, 800, 10, 240],
    ['Biscuit', 1.79, 210, 3, 60], ['Large Red Beans & Rice', 5.49, 740, 23, 430], ['Cinnamon Apple Pie', 1.99, 240, 2, 85]]),
  dominos: M("Domino's", 'pizza', /^domino/i, [
    ['Medium 2-Topping Pizza', 9.99, 1840, 76, 800], ['Large Cheese Pizza', 13.99, 2320, 96, 1020], ['Parmesan Bread Bites', 6.99, 900, 24, 270],
    ['Cinnamon Bread Twists', 6.99, 1010, 20, 260], ['Lava Cakes', 6.99, 710, 8, 180], ['Philly Sandwich', 7.99, 690, 34, 270]]),
  littlecaesars: M('Little Caesars', 'pizza', /^little cae?sar/i, [
    ['Hot-N-Ready Pepperoni', 7.49, 2140, 98, 900], ['Hot-N-Ready Cheese', 6.99, 1930, 92, 850], ['Crazy Bread', 4.49, 800, 24, 270],
    ['Deep Dish Pepperoni', 11.49, 2730, 120, 1100], ['Caesar Wings', 8.99, 560, 48, 260]]),
  pizzahut: M('Pizza Hut', 'pizza', /^pizza hut/i, [
    ['Personal Pan Pepperoni', 5.99, 610, 26, 230], ['Large Cheese Pizza', 15.99, 2320, 104, 1000], ['Breadsticks', 6.99, 700, 20, 250], ['Cinnamon Sticks', 6.49, 800, 15, 230]]),
  dunkin: M("Dunkin'", 'coffee', /^dunkin/i, [
    ['6 Glazed Donuts', 8.99, 1440, 24, 380], ['Glazed Donut', 1.79, 240, 4, 64], ['Bacon Egg & Cheese Croissant', 5.29, 530, 18, 155],
    ['Bagel with Cream Cheese', 3.99, 430, 13, 160], ['10 Munchkins', 4.49, 600, 7, 160], ['Large Frozen Chocolate', 5.49, 880, 13, 700]]),
  starbucks: M('Starbucks', 'coffee', /^starbucks/i, [
    ['Venti Mocha Cookie Frap', 7.25, 590, 9, 700], ['Cheese Danish', 4.25, 290, 7, 85], ['Double-Smoked Bacon Sandwich', 6.25, 500, 21, 150],
    ['Butter Croissant', 4.25, 250, 5, 70], ['Eggs & Cheddar Box', 7.45, 460, 22, 230]]),
  chipotle: M('Chipotle', 'taco', /^chipotle/i, [
    ['Loaded Chicken Burrito', 10.95, 1070, 56, 680], ['Chicken Bowl', 10.95, 750, 52, 620], ['Double Chicken Bowl', 14.75, 930, 84, 735], ['Cheese Quesadilla', 10.45, 910, 36, 360], ['Large Chips & Guac', 7.95, 1270, 14, 400]]),
  dairyqueen: M('Dairy Queen', 'icecream', /^(dairy queen|dq\b)/i, [
    ['Medium Oreo Blizzard', 6.29, 790, 17, 380], ['Large Reese Blizzard', 7.29, 1090, 28, 510], ['Cheeseburger', 4.99, 400, 22, 190], ['Chicken Strip Basket', 9.99, 1030, 38, 480], ['Banana Split', 5.99, 520, 9, 380]]),
  arbys: M("Arby's", 'sandwich', /^arby/i, [
    ['Classic Roast Beef', 5.29, 360, 23, 155], ['Beef n Cheddar', 6.29, 450, 23, 195], ['Large Curly Fries', 4.39, 650, 8, 200], ['Half Pound Beef n Cheddar', 9.29, 740, 49, 310], ['Jamocha Shake', 4.29, 690, 15, 430]]),
  fiveguys: M('Five Guys', 'burger', /^five guys/i, [
    ['Bacon Cheeseburger', 13.29, 1060, 51, 320], ['Little Hamburger', 8.99, 540, 23, 180], ['Large Fries', 8.99, 1310, 20, 570], ['Milkshake', 6.99, 670, 13, 400]]),
  sonic: M('Sonic', 'burger', /^sonic/i, [
    ['SuperSONIC Double', 8.99, 1130, 54, 340], ['Corn Dog', 1.99, 230, 6, 75], ['Large Tots', 3.99, 550, 6, 190], ['Chili Cheese Coney', 4.29, 470, 17, 185], ['Large Vanilla Shake', 5.49, 940, 13, 560]]),
};

// Used for anywhere we do not have a real menu. Shown in the game as a guessed menu.
export const GENERIC = {
  pizza: M('Pizza place', 'pizza', /pizza/, [['Cheese Slice', 3.75, 380, 15, 150], ['Pepperoni Slice', 4.50, 440, 18, 160], ['Large Cheese Pie', 18, 2600, 110, 1080], ['Garlic Knots', 6, 850, 20, 260], ['Stromboli', 11, 1250, 52, 480]]),
  mexican: M('Taqueria', 'taco', /mexican|taco|tex-mex|burrito|latin/, [['Street Taco', 3.25, 190, 10, 95], ['Carne Asada Burrito', 11, 1100, 48, 600], ['Quesadilla', 8.5, 850, 34, 280], ['Chips & Queso', 7, 900, 20, 320], ['Churros', 5, 480, 5, 130]]),
  burger: M('Burger joint', 'burger', /burger|american|hot_dog/, [['Cheeseburger', 9.5, 750, 38, 270], ['Double Cheeseburger', 12.5, 1100, 62, 380], ['Basket of Fries', 5, 650, 8, 230], ['Hot Dog', 5, 360, 13, 130], ['Milkshake', 6.5, 750, 14, 430]]),
  chicken: M('Chicken spot', 'chicken', /chicken|wings/, [['10 Wings', 14, 1050, 85, 420], ['Fried Chicken Sandwich', 9.5, 780, 38, 270], ['3 Tenders & Fries', 11, 980, 42, 400], ['Mac & Cheese', 4.5, 430, 16, 220]]),
  chinese: M('Chinese takeout', 'bowl', /chinese|noodle|dumpling/, [["General Tso's Lunch", 10.5, 1300, 45, 680], ['Pork Fried Rice', 9, 1100, 32, 620], ['2 Egg Rolls', 4.5, 400, 11, 180], ['Beef Lo Mein', 11, 1050, 42, 640], ['Crab Rangoon', 7.5, 620, 14, 210]]),
  asian: M('Asian kitchen', 'bowl', /asian|thai|japanese|sushi|ramen|korean|vietnamese|filipino|poke/, [['Pad Thai', 13, 1000, 36, 560], ['Tonkotsu Ramen', 14.5, 1000, 42, 850], ['California Roll', 8, 300, 9, 200], ['Teriyaki Chicken Bowl', 12.5, 850, 45, 560], ['Spring Rolls', 6.5, 380, 9, 170]]),
  indian: M('Indian restaurant', 'bowl', /indian|nepal|pakistan/, [['Butter Chicken & Rice', 16, 1200, 52, 700], ['Garlic Naan', 4, 400, 10, 130], ['2 Samosas', 6, 520, 9, 200], ['Chana Masala & Rice', 13, 800, 25, 650], ['Lunch Buffet Plate', 15, 1700, 65, 950]]),
  italian: M('Italian restaurant', 'pizza', /italian|pasta/, [['Spaghetti & Meatballs', 16, 1150, 48, 620], ['Fettuccine Alfredo', 16, 1400, 36, 560], ['Lasagna', 17, 1050, 55, 500], ['Tiramisu', 8, 520, 8, 160]]),
  coffee: M('Coffee shop', 'coffee', /coffee|tea|bagel|bakery|donut|pastr|breakfast/, [['Large Mocha', 6, 450, 14, 480], ['Blueberry Muffin', 4, 450, 6, 135], ['Cinnamon Roll', 5, 650, 9, 170], ['Bagel & Cream Cheese', 5, 430, 13, 160], ['Breakfast Sandwich', 7.5, 550, 24, 190]]),
  icecream: M('Ice cream shop', 'icecream', /ice_cream|frozen|dessert|cake/, [['Double Scoop Cone', 6, 520, 8, 220], ['Hot Fudge Sundae', 7.5, 780, 12, 320], ['Thick Shake', 7.5, 850, 15, 450], ['Pint to Go', 9.5, 1100, 18, 400]]),
  sandwich: M('Sandwich shop', 'sandwich', /sandwich|deli|sub|greek|kebab|mediterran|gyro/, [['Italian Sub', 10.5, 900, 42, 420], ['Gyro', 10, 800, 36, 380], ['Grilled Cheese', 7, 600, 22, 180], ['Bag of Chips', 2.25, 240, 3, 43], ['Giant Cookie', 3.5, 480, 5, 110]]),
  bbq: M('BBQ joint', 'plate', /barbecue|bbq|steak|southern|soul/, [['Pulled Pork Plate', 15, 1250, 58, 600], ['Brisket Sandwich', 13, 850, 46, 320], ['Half Rack Ribs', 18, 1300, 75, 480], ['Cornbread', 3, 330, 5, 100], ['Banana Pudding', 5, 480, 6, 200]]),
  diner: M('Local restaurant', 'plate', /./, [['Burger & Fries', 14, 1200, 42, 500], ['Chicken Fried Steak', 16, 1350, 55, 600], ['Pancake Stack', 9.5, 950, 18, 380], ['Slice of Pie', 5.5, 430, 5, 150], ['Side of Fries', 5, 500, 6, 180]]),
};
export const menuOf = key => CHAINS[key] || GENERIC[key];

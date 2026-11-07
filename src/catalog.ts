import { Product } from './types';

// Common ingredients in Israeli kitchens with typical nutrition values per 100 g / 100 ml.
// Values are typical, not copied from any package — scanning the label gives exact numbers.

export const CATALOG_VERSION = 2;

export const GROUPS = [
  'Dairy & Eggs',
  'Meat & Fish',
  'Vegetables',
  'Fruit & Nuts',
  'Baking',
  'Grains & Legumes',
  'Canned',
  'Oils & Sauces',
  'Spreads & Sweets',
  'Spices',
] as const;

type Row = [
  name: string,
  brand: string,
  group: (typeof GROUPS)[number],
  basis: 'g' | 'ml',
  gramsPerUnit: number | null,
  calories: number,
  protein: number,
  carbs: number,
  sugar: number,
  fat: number,
  saturatedFat: number,
  fiber: number,
  sodium: number,
];

const ROWS: Row[] = [
  // Dairy & Eggs
  ['Milk 3% (חלב 3%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'ml', null, 60, 3.3, 4.7, 4.7, 3, 1.9, 0, 45],
  ['Milk 3% (חלב 3%)', 'Tara (טרה)', 'Dairy & Eggs', 'ml', null, 60, 3.3, 4.7, 4.7, 3, 1.9, 0, 45],
  ['Milk 1% (חלב 1%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'ml', null, 43, 3.4, 4.8, 4.8, 1, 0.6, 0, 45],
  ['Sweet cream 32% (שמנת מתוקה 32%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'ml', null, 308, 2.2, 3.2, 3.2, 32, 20.5, 0, 35],
  ['Sweet cream 38% (שמנת מתוקה 38%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'ml', null, 358, 2, 3, 3, 38, 24, 0, 30],
  ['Cooking cream 10% (שמנת לבישול 10%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'ml', null, 120, 3, 4.5, 4.5, 10, 6.4, 0, 45],
  ['Sour cream 15% (שמנת חמוצה 15%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 160, 3, 4, 4, 15, 9.5, 0, 50],
  ['Sour cream 27% (שמנת חמוצה 27%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 262, 2.6, 3.4, 3.4, 27, 17, 0, 40],
  ['Cottage cheese 5% (קוטג׳ 5%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 96, 11, 1.5, 1.5, 5, 3.2, 0, 320],
  ['Cottage cheese 5% (קוטג׳ 5%)', 'Tara (טרה)', 'Dairy & Eggs', 'g', null, 96, 11, 1.5, 1.5, 5, 3.2, 0, 320],
  ['White cheese 5% (גבינה לבנה 5%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 95, 9, 3.5, 3.5, 5, 3.2, 0, 40],
  ['White cheese 9% (גבינה לבנה 9%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 135, 8, 3.5, 3.5, 9, 5.8, 0, 40],
  ['Cream cheese 30% (גבינת שמנת 30%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 300, 6, 3, 3, 30, 19, 0, 300],
  ['Labneh 5% (לבנה 5%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 95, 7, 4.5, 4.5, 5, 3.2, 0, 300],
  ['Bulgarian cheese 5% (גבינה בולגרית 5%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 140, 18, 1, 1, 5, 3.2, 0, 1100],
  ['Safed cheese 5% (גבינה צפתית 5%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 140, 18, 1, 1, 5, 3.2, 0, 900],
  ['Yellow cheese 28% (גבינה צהובה 28%)', 'Emek (עמק)', 'Dairy & Eggs', 'g', null, 350, 26, 0.5, 0.5, 28, 18, 0, 500],
  ['Shredded mozzarella (מוצרלה מגוררת)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 280, 22, 2, 1, 20, 13, 0, 500],
  ['Parmesan (פרמזן)', '', 'Dairy & Eggs', 'g', null, 400, 33, 0, 0, 29, 18, 0, 1500],
  ['Natural yogurt 3% (יוגורט 3%)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 62, 4, 5, 5, 3, 1.9, 0, 50],
  ['Natural yogurt 3% (יוגורט 3%)', 'Danone (דנונה)', 'Dairy & Eggs', 'g', null, 62, 4, 5, 5, 3, 1.9, 0, 50],
  ['Butter 82% (חמאה)', 'Tnuva (תנובה)', 'Dairy & Eggs', 'g', null, 740, 0.6, 0.6, 0.6, 82, 52, 0, 10],
  ['Margarine (מרגרינה)', 'Blue Band (בלו בנד)', 'Dairy & Eggs', 'g', null, 720, 0, 0, 0, 80, 30, 0, 400],
  ['Parve whipping cream (קצפת צמחית)', "Rich's (ריץ׳)", 'Dairy & Eggs', 'ml', null, 280, 1, 15, 13, 24, 22, 0, 40],
  ['Egg L (ביצה L)', '', 'Dairy & Eggs', 'g', 60, 143, 12.6, 0.7, 0.4, 9.5, 3.1, 0, 142],

  // Meat & Fish
  ['Chicken breast (חזה עוף)', '', 'Meat & Fish', 'g', null, 110, 23, 0, 0, 1.6, 0.4, 0, 65],
  ['Boneless chicken thigh (פרגית)', '', 'Meat & Fish', 'g', null, 160, 19, 0, 0, 9, 2.5, 0, 85],
  ['Whole chicken (עוף שלם)', '', 'Meat & Fish', 'g', null, 215, 18, 0, 0, 15, 4.3, 0, 70],
  ['Ground beef (בשר בקר טחון)', '', 'Meat & Fish', 'g', null, 215, 18, 0, 0, 15, 6, 0, 70],
  ['Beef for stew (בשר בקר לבישול)', '', 'Meat & Fish', 'g', null, 180, 20, 0, 0, 11, 4.5, 0, 60],
  ['Ground turkey (הודו טחון)', '', 'Meat & Fish', 'g', null, 150, 19, 0, 0, 8, 2.3, 0, 70],
  ['Salmon fillet (פילה סלמון)', '', 'Meat & Fish', 'g', null, 200, 20, 0, 0, 13, 3, 0, 60],
  ['Tilapia / Musht fillet (פילה אמנון)', '', 'Meat & Fish', 'g', null, 96, 20, 0, 0, 1.7, 0.6, 0, 52],

  // Vegetables
  ['Onion (בצל)', '', 'Vegetables', 'g', 150, 40, 1.1, 9, 4.2, 0.1, 0, 1.7, 4],
  ['Garlic clove (שן שום)', '', 'Vegetables', 'g', 5, 149, 6.4, 33, 1, 0.5, 0.1, 2.1, 17],
  ['Tomato (עגבנייה)', '', 'Vegetables', 'g', 120, 18, 0.9, 3.9, 2.6, 0.2, 0, 1.2, 5],
  ['Cucumber (מלפפון)', '', 'Vegetables', 'g', 100, 15, 0.7, 3.6, 1.7, 0.1, 0, 0.5, 2],
  ['Potato (תפוח אדמה)', '', 'Vegetables', 'g', 200, 77, 2, 17, 0.8, 0.1, 0, 2.2, 6],
  ['Sweet potato (בטטה)', '', 'Vegetables', 'g', 250, 86, 1.6, 20, 4.2, 0.1, 0, 3, 55],
  ['Carrot (גזר)', '', 'Vegetables', 'g', 70, 41, 0.9, 10, 4.7, 0.2, 0, 2.8, 69],
  ['Red pepper (פלפל אדום)', '', 'Vegetables', 'g', 160, 31, 1, 6, 4.2, 0.3, 0, 2.1, 4],
  ['Zucchini (קישוא)', '', 'Vegetables', 'g', 200, 17, 1.2, 3.1, 2.5, 0.3, 0.1, 1, 8],
  ['Eggplant (חציל)', '', 'Vegetables', 'g', 300, 25, 1, 6, 3.5, 0.2, 0, 3, 2],
  ['Mushrooms (פטריות)', '', 'Vegetables', 'g', null, 22, 3.1, 3.3, 2, 0.3, 0, 1, 5],
  ['Cabbage (כרוב)', '', 'Vegetables', 'g', null, 25, 1.3, 5.8, 3.2, 0.1, 0, 2.5, 18],
  ['Cauliflower (כרובית)', '', 'Vegetables', 'g', null, 25, 1.9, 5, 1.9, 0.3, 0.1, 2, 30],
  ['Broccoli (ברוקולי)', '', 'Vegetables', 'g', null, 34, 2.8, 6.6, 1.7, 0.4, 0, 2.6, 33],
  ['Spinach (תרד)', '', 'Vegetables', 'g', null, 23, 2.9, 3.6, 0.4, 0.4, 0.1, 2.2, 79],
  ['Lettuce (חסה)', '', 'Vegetables', 'g', null, 15, 1.4, 2.9, 0.8, 0.2, 0, 1.3, 28],
  ['Avocado (אבוקדו)', '', 'Vegetables', 'g', 200, 160, 2, 8.5, 0.7, 14.7, 2.1, 6.7, 7],
  ['Parsley (פטרוזיליה)', '', 'Vegetables', 'g', null, 36, 3, 6, 0.9, 0.8, 0.1, 3.3, 56],
  ['Cilantro (כוסברה)', '', 'Vegetables', 'g', null, 23, 2.1, 3.7, 0.9, 0.5, 0, 2.8, 46],
  ['Fresh mint (נענע)', '', 'Vegetables', 'g', null, 44, 3.3, 8.4, 0, 0.7, 0.2, 6.8, 30],
  ['Green onion (בצל ירוק)', '', 'Vegetables', 'g', 15, 32, 1.8, 7.3, 2.3, 0.2, 0, 2.6, 16],
  ['Lemon juice (מיץ לימון)', '', 'Vegetables', 'ml', null, 22, 0.4, 6.9, 2.5, 0.2, 0, 0.3, 1],

  // Fruit & Nuts
  ['Banana (בננה)', '', 'Fruit & Nuts', 'g', 120, 89, 1.1, 23, 12, 0.3, 0.1, 2.6, 1],
  ['Apple (תפוח עץ)', '', 'Fruit & Nuts', 'g', 180, 52, 0.3, 14, 10, 0.2, 0, 2.4, 1],
  ['Medjool dates (תמר מג׳הול)', '', 'Fruit & Nuts', 'g', 24, 277, 1.8, 75, 66, 0.2, 0, 6.7, 1],
  ['Raisins (צימוקים)', '', 'Fruit & Nuts', 'g', null, 299, 3, 79, 59, 0.5, 0.1, 3.7, 11],
  ['Walnuts (אגוזי מלך)', '', 'Fruit & Nuts', 'g', null, 654, 15, 14, 2.6, 65, 6, 6.7, 2],
  ['Almonds (שקדים)', '', 'Fruit & Nuts', 'g', null, 579, 21, 22, 4.4, 50, 3.8, 12.5, 1],
  ['Pecans (פקאנים)', '', 'Fruit & Nuts', 'g', null, 691, 9, 14, 4, 72, 6.2, 9.6, 0],
  ['Sesame seeds (שומשום)', '', 'Fruit & Nuts', 'g', null, 573, 18, 23, 0.3, 50, 7, 12, 11],

  // Baking
  ['White flour (קמח לבן)', 'Stybel (שטיבל)', 'Baking', 'g', null, 364, 10, 76, 0.3, 1, 0.2, 2.7, 2],
  ['Whole wheat flour (קמח מלא)', 'Stybel (שטיבל)', 'Baking', 'g', null, 340, 13, 68, 0.4, 2.5, 0.4, 10, 5],
  ['Self-rising flour (קמח תופח)', 'Stybel (שטיבל)', 'Baking', 'g', null, 350, 9.5, 74, 0.3, 1, 0.2, 2.7, 900],
  ['Spelt flour (קמח כוסמין)', '', 'Baking', 'g', null, 340, 14, 64, 1, 2.5, 0.4, 10, 5],
  ['Cornstarch (קורנפלור)', 'Maizena (מייזנה)', 'Baking', 'g', null, 360, 0.3, 88, 0, 0.1, 0, 0.9, 10],
  ['White sugar (סוכר לבן)', 'Sugat (סוגת)', 'Baking', 'g', null, 400, 0, 100, 100, 0, 0, 0, 0],
  ['Brown sugar (סוכר חום)', 'Sugat (סוגת)', 'Baking', 'g', null, 390, 0, 97, 97, 0, 0, 0, 20],
  ['Powdered sugar (אבקת סוכר)', 'Sugat (סוגת)', 'Baking', 'g', null, 395, 0, 99, 97, 0, 0, 0, 0],
  ['Vanilla sugar (סוכר וניל)', '', 'Baking', 'g', null, 395, 0, 99, 99, 0, 0, 0, 0],
  ['Baking powder (אבקת אפייה)', '', 'Baking', 'g', null, 53, 0, 28, 0, 0, 0, 0, 10600],
  ['Baking soda (סודה לשתייה)', '', 'Baking', 'g', null, 0, 0, 0, 0, 0, 0, 0, 27360],
  ['Dry yeast (שמרים יבשים)', '', 'Baking', 'g', null, 325, 40, 41, 0, 7.6, 1, 27, 50],
  ['Cocoa powder (אבקת קקאו)', 'Elite (עלית)', 'Baking', 'g', null, 360, 20, 13, 1, 21, 13, 33, 20],
  ['Dark chocolate (שוקולד מריר)', 'Elite (עלית)', 'Baking', 'g', null, 530, 6, 52, 47, 32, 19, 8, 10],
  ['Milk chocolate (שוקולד חלב)', 'Elite (עלית)', 'Baking', 'g', null, 540, 7, 57, 55, 31, 19, 2, 80],
  ['Breadcrumbs (פירורי לחם)', '', 'Baking', 'g', null, 390, 12, 75, 5, 4, 0.9, 4, 700],
  ['Matzah meal (קמח מצה)', '', 'Baking', 'g', null, 360, 10, 78, 1, 1, 0.2, 3, 2],
  ['Oats (שיבולת שועל)', 'Quaker (קוואקר)', 'Baking', 'g', null, 380, 13, 60, 1, 7, 1.2, 10, 5],

  // Grains & Legumes
  ['White rice (אורז לבן)', 'Sugat (סוגת)', 'Grains & Legumes', 'g', null, 350, 7, 78, 0.2, 0.6, 0.2, 1, 5],
  ['Basmati rice (אורז בסמטי)', 'Sugat (סוגת)', 'Grains & Legumes', 'g', null, 350, 8, 77, 0.2, 0.7, 0.2, 1.5, 5],
  ['Pasta (פסטה)', 'Osem (אסם)', 'Grains & Legumes', 'g', null, 355, 12, 72, 3, 1.5, 0.3, 3, 5],
  ['Couscous (קוסקוס)', 'Osem (אסם)', 'Grains & Legumes', 'g', null, 360, 13, 73, 1, 1.5, 0.3, 3, 10],
  ['Ptitim (פתיתים)', 'Osem (אסם)', 'Grains & Legumes', 'g', null, 370, 12, 73, 2, 3, 0.4, 3, 20],
  ['Bulgur (בורגול)', 'Sugat (סוגת)', 'Grains & Legumes', 'g', null, 340, 12, 69, 0.4, 1.3, 0.2, 12, 15],
  ['Quinoa (קינואה)', '', 'Grains & Legumes', 'g', null, 370, 14, 64, 0, 6, 0.7, 7, 5],
  ['Red lentils (עדשים כתומות)', 'Sugat (סוגת)', 'Grains & Legumes', 'g', null, 340, 24, 50, 2, 1.5, 0.2, 11, 10],
  ['Dry chickpeas (חומוס יבש)', 'Sugat (סוגת)', 'Grains & Legumes', 'g', null, 360, 19, 52, 10, 6, 0.6, 15, 25],
  ['Pita (פיתה)', "Angel (אנג׳ל)", 'Grains & Legumes', 'g', 85, 265, 9, 53, 2, 1.5, 0.3, 2.5, 500],

  // Canned
  ['Canned chickpeas (גרגרי חומוס בשימורים)', 'Pri-Hagalil (פרי הגליל)', 'Canned', 'g', null, 120, 7, 15, 1, 2.5, 0.3, 6, 300],
  ['Canned sweet corn (תירס בשימורים)', 'Pri-Hagalil (פרי הגליל)', 'Canned', 'g', null, 80, 2.5, 15, 5, 1, 0.2, 3, 200],
  ['Tomato paste (רסק עגבניות)', '', 'Canned', 'g', null, 80, 4, 15, 12, 0.3, 0.1, 4, 50],
  ['Crushed tomatoes (עגבניות מרוסקות)', '', 'Canned', 'g', null, 30, 1.4, 5, 4, 0.2, 0, 1.5, 200],
  ['Tuna in water (טונה במים)', 'StarKist (סטארקיסט)', 'Canned', 'g', null, 105, 24, 0, 0, 1, 0.3, 0, 350],
  ['Tuna in oil (טונה בשמן)', 'StarKist (סטארקיסט)', 'Canned', 'g', null, 200, 25, 0, 0, 11, 1.7, 0, 350],
  ['Coconut milk (חלב קוקוס)', '', 'Canned', 'ml', null, 180, 1.5, 3, 2, 18, 16, 0, 15],

  // Oils & Sauces
  ['Olive oil (שמן זית)', '', 'Oils & Sauces', 'g', null, 884, 0, 0, 0, 100, 14, 0, 0],
  ['Canola oil (שמן קנולה)', '', 'Oils & Sauces', 'g', null, 884, 0, 0, 0, 100, 7, 0, 0],
  ['Sunflower oil (שמן חמניות)', '', 'Oils & Sauces', 'g', null, 884, 0, 0, 0, 100, 10, 0, 0],
  ['Mayonnaise (מיונז)', "Hellmann's (הלמנס)", 'Oils & Sauces', 'g', null, 700, 1, 1.3, 1.3, 77, 6, 0, 600],
  ['Ketchup (קטשופ)', 'Heinz (היינץ)', 'Oils & Sauces', 'g', null, 102, 1.2, 23, 22, 0.1, 0, 0.3, 720],
  ['Soy sauce (רוטב סויה)', 'Kikkoman (קיקומן)', 'Oils & Sauces', 'ml', null, 75, 10, 3, 1, 0, 0, 0, 5700],
  ['Dijon mustard (חרדל דיז׳ון)', '', 'Oils & Sauces', 'g', null, 150, 7, 4, 2, 11, 0.8, 4, 2000],

  // Spreads & Sweets
  ['Raw tahini (טחינה גולמית)', 'Har Bracha (הר ברכה)', 'Spreads & Sweets', 'g', null, 640, 24, 10, 0.5, 57, 8, 9, 30],
  ['Hummus (חומוס)', 'Achla (אחלה)', 'Spreads & Sweets', 'g', null, 280, 7, 12, 1, 22, 3, 6, 400],
  ['Honey (דבש)', 'Yad Mordechai (יד מרדכי)', 'Spreads & Sweets', 'g', null, 320, 0.3, 80, 80, 0, 0, 0, 5],
  ['Silan date syrup (סילאן)', '', 'Spreads & Sweets', 'g', null, 300, 1, 75, 70, 0, 0, 0, 10],
  ['Chocolate spread (ממרח שוקולד)', 'Nutella (נוטלה)', 'Spreads & Sweets', 'g', null, 539, 6.3, 57.5, 56.3, 30.9, 10.6, 0, 43],
  ['Peanut butter (חמאת בוטנים)', '', 'Spreads & Sweets', 'g', null, 590, 25, 16, 6, 50, 10, 6, 400],

  // Spices
  ['Salt (מלח)', '', 'Spices', 'g', null, 0, 0, 0, 0, 0, 0, 0, 38758],
  ['Black pepper (פלפל שחור)', 'Pereg (פרג)', 'Spices', 'g', null, 251, 10, 64, 0.6, 3.3, 1.4, 25, 20],
  ['Sweet paprika (פפריקה מתוקה)', 'Pereg (פרג)', 'Spices', 'g', null, 282, 14, 54, 10, 13, 2, 35, 68],
  ['Cumin (כמון)', 'Pereg (פרג)', 'Spices', 'g', null, 375, 18, 44, 2.3, 22, 1.5, 11, 168],
  ['Turmeric (כורכום)', 'Pereg (פרג)', 'Spices', 'g', null, 312, 9.7, 67, 3.2, 3.3, 1.8, 22, 27],
  ['Cinnamon (קינמון)', 'Pereg (פרג)', 'Spices', 'g', null, 247, 4, 81, 2.2, 1.2, 0.3, 53, 10],
  ["Za'atar (זעתר)", 'Pereg (פרג)', 'Spices', 'g', null, 300, 9, 40, 3, 14, 2, 20, 1500],
  ['Chicken soup powder (אבקת מרק עוף)', 'Osem (אסם)', 'Spices', 'g', null, 230, 10, 30, 10, 8, 3, 0, 18000],
];

// Typical weight of one cup in grams (by the start of the English name)
const CUP_GRAMS: [string, number][] = [
  ['Milk 3%', 245], ['Milk 1%', 245], ['Sweet cream', 240], ['Cooking cream', 240], ['Sour cream', 230],
  ['Cottage', 225], ['White cheese', 240], ['Cream cheese', 230], ['Labneh', 240],
  ['Shredded mozzarella', 113], ['Parmesan', 100], ['Natural yogurt', 245], ['Butter', 227],
  ['Margarine', 227], ['Parve whipping cream', 240], ['Raisins', 145], ['Walnuts', 117],
  ['Almonds', 143], ['Pecans', 109], ['Sesame', 144], ['White flour', 125],
  ['Whole wheat flour', 120], ['Self-rising flour', 125], ['Spelt flour', 120], ['Cornstarch', 128],
  ['White sugar', 200], ['Brown sugar', 220], ['Powdered sugar', 120], ['Vanilla sugar', 200],
  ['Baking powder', 230], ['Baking soda', 220], ['Cocoa', 85], ['Breadcrumbs', 108],
  ['Matzah meal', 120], ['Oats', 90], ['White rice', 185], ['Basmati rice', 185],
  ['Couscous', 175], ['Ptitim', 180], ['Bulgur', 140], ['Quinoa', 170], ['Red lentils', 190],
  ['Dry chickpeas', 200], ['Canned chickpeas', 165], ['Canned sweet corn', 165],
  ['Tomato paste', 260], ['Crushed tomatoes', 245], ['Coconut milk', 240], ['Olive oil', 216],
  ['Canola oil', 218], ['Sunflower oil', 218], ['Mayonnaise', 220], ['Ketchup', 240],
  ['Soy sauce', 255], ['Dijon mustard', 250], ['Raw tahini', 240], ['Hummus', 246],
  ['Honey', 340], ['Silan', 330], ['Chocolate spread', 260], ['Peanut butter', 258],
  ['Salt', 288], ['Black pepper', 116], ['Sweet paprika', 109], ['Cumin', 96],
  ['Turmeric', 135], ['Cinnamon', 125], ['Lemon juice', 245], ['Mushrooms', 70],
  ['Parsley', 60], ['Cilantro', 16],
];

const cupGrams = (name: string) => CUP_GRAMS.find(([prefix]) => name.startsWith(prefix))?.[1] ?? null;

const slug = (text: string) =>
  text.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CATALOG: Product[] = ROWS.map(
  ([name, brand, group, basis, gramsPerUnit, calories, protein, carbs, sugar, fat, saturatedFat, fiber, sodium]) => ({
    // Stable ids, so recipes stay linked when the catalog is updated
    id: `cat-${slug(name)}-${slug(brand) || 'generic'}`,
    name,
    brand,
    group,
    notes: 'Typical values — scan your package label for exact numbers.',
    basis,
    gramsPerUnit,
    gramsPerCup: cupGrams(name),
    nutrition: { calories, protein, carbs, sugar, fat, saturatedFat, fiber, sodium },
    createdAt: 0,
    updatedAt: 0,
  }),
);

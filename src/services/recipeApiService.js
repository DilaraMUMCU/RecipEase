// TheMealDB Public Recipe API & AI-Powered Universal URL Importer for RecipEase
// Connects to TheMealDB's open REST API and uses Gemini Flash JSON mode to normalize
// any web recipe URL (JSON-LD or unstructured HTML) into the unified RecipEase format.

import {
  normalizeChefRecipe,
  resolveRecipeImageAsync,
  findBestRecipeImageWithGeminiAsync,
} from './aiChatService.js';

const THEMEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';
const GEMINI_IMPORT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.8-flash',
];

// Comprehensive culinary substitute mappings for API ingredients
const SUBSTITUTE_DICTIONARY = {
  chicken: 'Turkey breast, sliced pork, or firm tofu',
  beef: 'Ground turkey, chicken strips, or portobello mushrooms',
  pork: 'Turkey bacon, chicken sausage, or smoked tempeh',
  bacon: 'Turkey bacon, prosciutto, or smoked tempeh',
  salmon: 'Trout fillet, cod, or firm tofu steak',
  fish: 'Cod fillet, haddock, or sea bass',
  shrimp: 'Scallops, calamari, or king oyster mushrooms',
  prawns: 'Jumbo scallops or sliced king oyster mushrooms',
  butter: 'Clarified butter (Ghee), margarine, or extra virgin olive oil',
  milk: 'Almond milk, oat milk, or soy milk',
  cream: 'Coconut cream, Greek yogurt, or evaporated milk',
  cheese: 'Vegan mozzarella, nutritional yeast, or mild provolone',
  parmesan: 'Pecorino Romano, nutritional yeast, or Grana Padano',
  mozzarella: 'Provolone, bocconcini, or vegan mozzarella',
  cheddar: 'Colby jack, gouda, or sharp nutritional yeast',
  egg: 'Flax eggs (1 tbsp ground flax + 3 tbsp water), applesauce, or chia gel',
  eggs: 'Flax eggs, applesauce, or silken tofu',
  flour: 'Gluten-free 1-to-1 flour, oat flour, or almond flour',
  sugar: 'Honey, pure maple syrup, or stevia extract',
  garlic: 'Garlic powder (1/4 tsp per clove), shallots, or chopped chives',
  onion: 'Shallots, leeks, or spring green onions',
  rice: 'Cauliflower rice, quinoa, or pearl couscous',
  pasta: 'Zucchini noodles, chickpea pasta, or rice noodles',
  spaghetti: 'Zucchini spirals or gluten-free spaghetti',
  oil: 'Canola oil, sunflower oil, or light olive oil',
  'olive oil': 'Avocado oil, grapeseed oil, or canola oil',
  tomato: 'Canned crushed tomatoes, tomato puree, or roasted bell pepper puree',
  tomatoes: 'Canned diced tomatoes, marinara sauce, or bell peppers',
  lemon: 'Lime juice, apple cider vinegar, or white wine vinegar',
  lime: 'Lemon juice or white wine vinegar',
  potato: 'Sweet potatoes, turnip, or mashed cauliflower',
  potatoes: 'Sweet potatoes or parsnips',
  carrot: 'Parsnips, bell peppers, or sweet potato strips',
  carrots: 'Parsnips, zucchini, or butternut squash',
  'soy sauce': 'Tamari (gluten-free), coconut aminos, or liquid aminos',
  mayonnaise: 'Greek yogurt, mashed avocado, or vegan mayo',
  vinegar: 'Apple cider vinegar, lemon juice, or white wine vinegar',
  yogurt: 'Coconut yogurt, sour cream, or silken tofu',
  ginger: 'Ground ginger (1/4 tsp per tbsp fresh) or galangal',
  cilantro: 'Flat-leaf parsley, fresh basil, or mint',
  parsley: 'Cilantro, chervil, or chopped celery leaves',
  mushroom: 'Cremini mushrooms, button mushrooms, or zucchini slices',
  mushrooms: 'Portobello strips, cremini, or king oyster mushrooms',
  bread: 'Gluten-free bread, sourdough, or corn tortillas',
  noodle: 'Rice noodles, zucchini noodles, or konjac noodles',
  noodles: 'Rice vermicelli, zucchini spirals, or soba noodles',
};

// Parse ingredient measurements like "2 cups", "1/2 tsp", "100g", "1 1/2 tbsp"
function parseMeasurement(measureStr) {
  if (!measureStr || typeof measureStr !== 'string') {
    return { amount: 1, unit: 'portion' };
  }
  const trimmed = measureStr.trim();
  if (!trimmed) return { amount: 1, unit: 'portion' };

  // Mixed fractions: "1 1/2 cups"
  const mixedMatch = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)\s*(.*)$/);
  if (mixedMatch) {
    const whole = parseFloat(mixedMatch[1]);
    const num = parseFloat(mixedMatch[2]);
    const denom = parseFloat(mixedMatch[3]);
    const unit = mixedMatch[4]?.trim() || '';
    return { amount: Math.round((whole + num / denom) * 100) / 100, unit };
  }

  // Simple fractions: "1/2 tsp", "3/4 cup"
  const fractionMatch = trimmed.match(/^(\d+)\/(\d+)\s*(.*)$/);
  if (fractionMatch) {
    const num = parseFloat(fractionMatch[1]);
    const denom = parseFloat(fractionMatch[2]);
    const unit = fractionMatch[3]?.trim() || '';
    return { amount: Math.round((num / denom) * 100) / 100, unit };
  }

  // Numbers with decimal/unit: "250g", "2.5 cups", "3 tbsp"
  const numberMatch = trimmed.match(/^([\d.,]+)\s*(.*)$/);
  if (numberMatch) {
    const num = parseFloat(numberMatch[1].replace(',', '.'));
    const unit = numberMatch[2]?.trim() || '';
    if (!isNaN(num) && num > 0) {
      return { amount: num, unit: unit || 'portion' };
    }
  }

  return { amount: 1, unit: trimmed };
}

// Find smart kitchen substitute
function getSmartSubstitute(ingredientName) {
  if (!ingredientName) return 'Standard pantry alternative';
  const lower = ingredientName.toLowerCase().trim();

  for (const [key, sub] of Object.entries(SUBSTITUTE_DICTIONARY)) {
    if (lower.includes(key) || key.includes(lower)) {
      return sub;
    }
  }

  return 'Standard pantry alternative or common cooking substitute';
}

// Clean and split raw API instructions into distinct cooking steps
function parseSteps(instructions) {
  if (!instructions || typeof instructions !== 'string') {
    return ['Follow standard preparation and cooking guidelines for this recipe.'];
  }

  const rawLines = instructions
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const cleanSteps = [];
  for (const line of rawLines) {
    const cleaned = line.replace(/^(?:step\s*\d+[:.-]?|\d+[.):\-\]]+|\[\d+\])\s*/i, '').trim();
    if (cleaned.length > 8) {
      cleanSteps.push(cleaned);
    }
  }

  // Handle single dense text block without newline breaks
  if (cleanSteps.length <= 1 && instructions.length > 120) {
    const sentences = instructions
      .replace(/([.?!])\s+(?=[A-Z0-9])/g, '$1|')
      .split('|')
      .map((s) => s.trim().replace(/^(?:step\s*\d+[:.-]?|\d+[.):\-\]]+|\[\d+\])\s*/i, ''))
      .filter((s) => s.length > 12);
    if (sentences.length > 1) {
      return sentences;
    }
  }

  return cleanSteps.length > 0 ? cleanSteps : [instructions.trim()];
}

// Estimate calorie count based on category and ingredients
function estimateCalories(category, ingredientCount) {
  const cat = (category || '').toLowerCase();
  let base = 420;
  if (cat.includes('dessert')) base = 380;
  else if (cat.includes('seafood')) base = 350;
  else if (cat.includes('vegetarian')) base = 320;
  else if (cat.includes('vegan')) base = 290;
  else if (cat.includes('beef') || cat.includes('lamb') || cat.includes('pork')) base = 510;
  else if (cat.includes('chicken')) base = 440;
  else if (cat.includes('pasta')) base = 460;

  return base + ((ingredientCount || 5) % 5) * 15;
}

// Infer dietary categories from ingredients and category
function inferDietaryTags(category, ingredients) {
  const tags = [];
  const cat = (category || '').toLowerCase();
  const allIngText = (ingredients || []).map((i) => i.name.toLowerCase()).join(' ');

  const hasPork = /(?:pork|bacon|ham|prosciutto|lard|chorizo)/i.test(allIngText);
  const hasAlcohol = /(?:wine|beer|rum|vodka|brandy|bourbon|whiskey|sake)/i.test(allIngText);
  const hasMeat = /(?:chicken|beef|pork|bacon|lamb|mutton|meat|veal|turkey|duck|steak|sausage)/i.test(allIngText);
  const hasFish = /(?:fish|salmon|tuna|cod|shrimp|prawn|crab|lobster|anchov|mussel|clam)/i.test(allIngText);
  const hasDairy = /(?:milk|butter|cheese|cream|yogurt|ghee|curd)/i.test(allIngText);
  const hasGluten = /(?:flour|wheat|bread|pasta|spaghetti|noodles|soy sauce|barley|rye)/i.test(allIngText);
  const hasNuts = /(?:peanut|almond|walnut|cashew|pecan|pistachio|hazelnut)/i.test(allIngText);

  if (cat.includes('vegetarian') || (!hasMeat && !hasFish)) {
    tags.push('Vegetarian');
  }
  if (!hasMeat && !hasFish && !hasDairy) {
    tags.push('Vegan');
  }
  if (!hasPork && !hasAlcohol) {
    tags.push('Halal');
  }
  if (!hasGluten) {
    tags.push('Gluten-Free');
  }
  if (!hasDairy) {
    tags.push('Dairy-Free');
  }
  if (!hasNuts) {
    tags.push('Nut-Free');
  }

  return tags;
}

// Infer kitchen equipment tags from instructions, category, and meal title
function inferEquipmentTags(instructions, category, title) {
  const text = `${instructions || ''} ${category || ''} ${title || ''}`.toLowerCase();
  const tags = [];

  const hasOven = /(?:bake|oven|preheat|roast|baking sheet|casserole dish|broil|350°|375°|400°)/i.test(text);
  const hasStove = /(?:boil|simmer|fry|sauté|saute|skillet|pot|pan|heat|cook|stir-fry|sear|blanch)/i.test(text);

  if (!hasOven) {
    tags.push('No-Oven');
  }
  if (!hasStove && !hasOven) {
    tags.push('No-Stove');
    tags.push('No-Cook');
  }

  // Single pot / pan dishes
  const isOnePot = /(?:one[- ]pot|in a pot|in a skillet|in a large bowl|in a wok|casserole|soup|curry|stew|salad|toss)/i.test(text);
  if (isOnePot || (!hasOven && !text.includes('separately'))) {
    tags.push('One-Pot');
  }

  // Air-fryer compatible
  const isAirFryer = /(?:air[- ]fryer|crispy|fry|wings|salmon|chicken|cauliflower|roast)/i.test(text);
  if (isAirFryer) {
    tags.push('Air-Fryer');
  }

  return Array.from(new Set(tags));
}

// Convert TheMealDB raw meal object into standard RecipEase recipe format
export function transformMealDbRecipe(meal) {
  if (!meal) return null;

  // Extract ingredients (1 to 20)
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const rawName = meal[`strIngredient${i}`];
    const rawMeasure = meal[`strMeasure${i}`];
    if (rawName && rawName.trim().length > 0) {
      const name = rawName.trim();
      const { amount, unit } = parseMeasurement(rawMeasure);
      const substitute = getSmartSubstitute(name);
      ingredients.push({
        name,
        amount,
        unit,
        substitute,
      });
    }
  }

  const steps = parseSteps(meal.strInstructions);
  const dietary = inferDietaryTags(meal.strCategory, ingredients);
  const equipment = inferEquipmentTags(meal.strInstructions, meal.strCategory, meal.strMeal);
  const baseCalories = estimateCalories(meal.strCategory, ingredients.length);

  // Time estimations based on steps
  const prepTimeMin = Math.max(10, Math.min(30, steps.length * 3));
  const cookTimeMin = Math.max(15, Math.min(45, steps.length * 5));
  const totalTimeMin = prepTimeMin + cookTimeMin;

  const firstSentence = (meal.strInstructions || '').split('.')[0];
  const description =
    firstSentence && firstSentence.length > 20
      ? `${firstSentence.trim()}.`
      : `Delicious authentic ${meal.strArea || ''} ${meal.strCategory || 'dish'} crafted with fresh ingredients.`;

  return {
    id: `mealdb-${meal.idMeal}`,
    apiId: meal.idMeal,
    title: meal.strMeal,
    category: meal.strCategory || 'Main Dish',
    cuisine: meal.strArea || 'International',
    dietary,
    tags: {
      dietary,
      equipment,
    },
    prepTime: `${prepTimeMin} min`,
    cookTime: `${cookTimeMin} min`,
    totalTime: `${totalTimeMin} min`,
    baseServings: 4,
    baseCalories,
    image: meal.strMealThumb || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
    description,
    source: 'TheMealDB API',
    sourceUrl: meal.strSource || meal.strYoutube || 'https://www.themealdb.com',
    isApiRecipe: true,
    ingredients,
    steps,
  };
}

// Search recipes on TheMealDB by keyword or recipe title
export async function searchMealsFromApi(query) {
  try {
    const trimmed = (query || '').trim();
    const url = `${THEMEALDB_BASE_URL}/search.php?s=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API response error status: ${response.status}`);
    }
    const data = await response.json();
    if (!data || !data.meals) {
      return [];
    }
    return data.meals.map(transformMealDbRecipe).filter(Boolean);
  } catch (error) {
    console.warn('TheMealDB Search API notice:', error.message);
    return [];
  }
}

// Fetch a single random recipe from TheMealDB
export async function fetchRandomMealFromApi() {
  try {
    const url = `${THEMEALDB_BASE_URL}/random.php`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API response error status: ${response.status}`);
    }
    const data = await response.json();
    if (!data || !data.meals || data.meals.length === 0) {
      return null;
    }
    return transformMealDbRecipe(data.meals[0]);
  } catch (error) {
    console.warn('TheMealDB Random API notice:', error.message);
    return null;
  }
}

// Fetch a batch of diverse curated recipes across categories (Pasta, Seafood, Chicken, Vegetarian, Dessert)
export async function fetchPopularMealsFromApi() {
  const curatedKeywords = ['pasta', 'curry', 'salmon', 'tacos', 'salad', 'soup'];
  try {
    const promises = curatedKeywords.map((kw) =>
      fetch(`${THEMEALDB_BASE_URL}/search.php?s=${encodeURIComponent(kw)}`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null)
    );

    const results = await Promise.all(promises);
    const combinedMeals = [];
    const seenIds = new Set();

    for (const res of results) {
      if (res && res.meals && Array.isArray(res.meals)) {
        // Take first 1-2 from each category
        const slice = res.meals.slice(0, 2);
        for (const m of slice) {
          if (!seenIds.has(m.idMeal)) {
            seenIds.add(m.idMeal);
            const transformed = transformMealDbRecipe(m);
            if (transformed) combinedMeals.push(transformed);
          }
        }
      }
    }

    return combinedMeals;
  } catch (error) {
    console.warn('TheMealDB Popular API notice:', error.message);
    return [];
  }
}

// Rotating food keywords for "Load More" pagination
const ROTATING_LOAD_MORE_TOPICS = [
  'chicken',
  'pasta',
  'beef',
  'curry',
  'salmon',
  'vegetarian',
  'dessert',
  'salad',
  'soup',
  'rice',
  'pie',
  'stew',
];

// Fetch next batch of online meals for "Load More" button
export async function loadMoreMealsFromApi(topicIndex = 0) {
  const topic = ROTATING_LOAD_MORE_TOPICS[topicIndex % ROTATING_LOAD_MORE_TOPICS.length];
  try {
    const url = `${THEMEALDB_BASE_URL}/search.php?s=${encodeURIComponent(topic)}`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    if (!data || !data.meals) return [];
    // Take up to 4 meals per batch
    return data.meals.slice(0, 4).map(transformMealDbRecipe).filter(Boolean);
  } catch (error) {
    console.warn('TheMealDB Load More notice:', error.message);
    return [];
  }
}

// Curated initial authentic API recipes pre-populated on launch
export const INITIAL_API_RECIPES = [
  {
    id: 'mealdb-52772',
    apiId: '52772',
    title: 'Teriyaki Chicken Casserole',
    category: 'Main Dish',
    cuisine: 'Japanese',
    dietary: ['Halal', 'Dairy-Free'],
    tags: {
      dietary: ['Halal', 'Dairy-Free'],
      equipment: ['One-Pot'],
    },
    prepTime: '15 min',
    cookTime: '35 min',
    totalTime: '50 min',
    baseServings: 4,
    baseCalories: 440,
    image: 'https://www.themealdb.com/images/media/meals/wvpsxx1468256321.jpg',
    description: 'Tender diced chicken breast stir-fried with fresh broccoli and sweet teriyaki glaze baked over steamed rice.',
    source: 'TheMealDB API',
    sourceUrl: 'https://www.themealdb.com',
    isApiRecipe: true,
    ingredients: [
      { name: 'Chicken Breast', amount: 2, unit: 'pieces', substitute: 'Turkey breast, sliced pork, or firm tofu' },
      { name: 'Soy Sauce', amount: 0.5, unit: 'cup', substitute: 'Tamari (gluten-free), coconut aminos, or liquid aminos' },
      { name: 'Water', amount: 0.5, unit: 'cup', substitute: 'Chicken broth or water' },
      { name: 'Brown Sugar', amount: 0.25, unit: 'cup', substitute: 'Honey, pure maple syrup, or stevia extract' },
      { name: 'Garlic', amount: 2, unit: 'cloves', substitute: 'Garlic powder (1/4 tsp per clove), shallots, or chopped chives' },
      { name: 'Ginger', amount: 1, unit: 'tbsp', substitute: 'Ground ginger (1/4 tsp per tbsp fresh) or galangal' },
      { name: 'Cornstarch', amount: 2, unit: 'tbsp', substitute: 'Tapioca starch or potato starch' },
      { name: 'Broccoli', amount: 2, unit: 'cups', substitute: 'Green beans, snap peas, or zucchini slices' },
      { name: 'White Rice', amount: 2, unit: 'cups', substitute: 'Cauliflower rice, quinoa, or brown rice' },
    ],
    steps: [
      'Preheat oven to 200°C (400°F). Lightly grease a medium baking casserole dish.',
      'In a saucepan, whisk together soy sauce, water, brown sugar, minced garlic, and fresh ginger over medium heat until sugar dissolves.',
      'Dissolve cornstarch in 2 tablespoons cold water, then pour into the simmering sauce. Stir constantly until thick and glossy.',
      'Cut chicken breast into bite-sized cubes and toss in a skillet with a dash of oil until lightly browned.',
      'Arrange cooked rice in the baking dish, top with seared chicken and fresh broccoli florets, and pour the teriyaki sauce evenly over everything.',
      'Bake uncovered for 20 minutes until the casserole is bubbly and the chicken is fully cooked through. Serve warm.'
    ]
  },
  {
    id: 'mealdb-52770',
    apiId: '52770',
    title: 'Classic Spaghetti Bolognese',
    category: 'Main Dish',
    cuisine: 'Italian',
    dietary: ['Halal'],
    tags: {
      dietary: ['Halal'],
      equipment: ['No-Oven', 'One-Pot'],
    },
    prepTime: '15 min',
    cookTime: '30 min',
    totalTime: '45 min',
    baseServings: 4,
    baseCalories: 480,
    image: 'https://www.themealdb.com/images/media/meals/sutysw1468247559.jpg',
    description: 'Hearty Italian pasta coated in a rich, slow-simmered beef ragù with aromatic herbs, tomatoes, and garlic.',
    source: 'TheMealDB API',
    sourceUrl: 'https://www.themealdb.com',
    isApiRecipe: true,
    ingredients: [
      { name: 'Spaghetti', amount: 400, unit: 'g', substitute: 'Zucchini spirals or gluten-free spaghetti' },
      { name: 'Ground Beef', amount: 500, unit: 'g', substitute: 'Ground turkey, chicken strips, or portobello mushrooms' },
      { name: 'Onion', amount: 1, unit: 'medium', substitute: 'Shallots, leeks, or spring green onions' },
      { name: 'Garlic', amount: 3, unit: 'cloves', substitute: 'Garlic powder (1/4 tsp per clove), shallots, or chopped chives' },
      { name: 'Canned Tomatoes', amount: 400, unit: 'g', substitute: 'Canned crushed tomatoes, tomato puree, or roasted bell pepper puree' },
      { name: 'Tomato Paste', amount: 2, unit: 'tbsp', substitute: 'Pureed sun-dried tomatoes or red pepper paste' },
      { name: 'Olive Oil', amount: 2, unit: 'tbsp', substitute: 'Avocado oil, grapeseed oil, or canola oil' },
      { name: 'Parmesan Cheese', amount: 50, unit: 'g', substitute: 'Pecorino Romano, nutritional yeast, or Grana Padano' },
    ],
    steps: [
      'Heat olive oil in a wide saucepan over medium heat. Add chopped onions and minced garlic, sautéing for 3 minutes until translucent.',
      'Add ground beef, breaking it apart with a wooden spoon, and brown thoroughly for 6-8 minutes.',
      'Stir in tomato paste, crushed tomatoes, and dried oregano. Season with salt and black pepper.',
      'Reduce heat to low, cover with a lid, and let the rich Bolognese sauce gently simmer for 20 minutes.',
      'Bring a large pot of salted water to a rolling boil and cook spaghetti until perfectly al dente.',
      'Drain pasta, toss directly with the warm meat sauce, and serve topped with freshly grated parmesan cheese.'
    ]
  },
  {
    id: 'mealdb-52841',
    apiId: '52841',
    title: 'Creamy Tomato & Basil Soup',
    category: 'Vegetarian',
    cuisine: 'Italian',
    dietary: ['Vegetarian', 'Gluten-Free', 'Halal'],
    tags: {
      dietary: ['Vegetarian', 'Gluten-Free', 'Halal'],
      equipment: ['No-Oven', 'One-Pot'],
    },
    prepTime: '10 min',
    cookTime: '20 min',
    totalTime: '30 min',
    baseServings: 4,
    baseCalories: 280,
    image: 'https://www.themealdb.com/images/media/meals/sutsqw1511559591.jpg',
    description: 'Silky smooth soup made with roasted sweet vine tomatoes, aromatic fresh basil, and a delicate touch of cream.',
    source: 'TheMealDB API',
    sourceUrl: 'https://www.themealdb.com',
    isApiRecipe: true,
    ingredients: [
      { name: 'Tomatoes', amount: 800, unit: 'g', substitute: 'Canned crushed tomatoes or roasted bell peppers' },
      { name: 'Onion', amount: 1, unit: 'pieces', substitute: 'Shallots, leeks, or spring green onions' },
      { name: 'Garlic', amount: 3, unit: 'cloves', substitute: 'Garlic powder, shallots, or chopped chives' },
      { name: 'Fresh Basil', amount: 1, unit: 'handful', substitute: 'Flat-leaf parsley, fresh oregano, or mint' },
      { name: 'Olive Oil', amount: 2, unit: 'tbsp', substitute: 'Avocado oil, canola oil, or butter' },
      { name: 'Heavy Cream', amount: 0.5, unit: 'cup', substitute: 'Coconut cream, Greek yogurt, or evaporated milk' },
      { name: 'Vegetable Broth', amount: 2, unit: 'cups', substitute: 'Chicken broth or warm water' },
    ],
    steps: [
      'Heat olive oil in a pot. Sauté diced onions and smashed garlic until soft and golden.',
      'Add diced tomatoes and vegetable broth. Bring to a gentle boil, then simmer on low heat for 15 minutes.',
      'Add fresh basil leaves and blend the soup with an immersion blender until completely silky and smooth.',
      'Stir in the heavy cream and simmer for 2 more minutes. Season with sea salt and cracked black pepper before serving.'
    ]
  },
  {
    id: 'mealdb-52959',
    apiId: '52959',
    title: 'Mediterranean Baked Salmon',
    category: 'Main Dish',
    cuisine: 'Mediterranean',
    dietary: ['Gluten-Free', 'Dairy-Free', 'Halal'],
    tags: {
      dietary: ['Gluten-Free', 'Dairy-Free', 'Halal', 'Keto'],
      equipment: ['Air-Fryer', 'One-Pot'],
    },
    prepTime: '10 min',
    cookTime: '20 min',
    totalTime: '30 min',
    baseServings: 4,
    baseCalories: 360,
    image: 'https://www.themealdb.com/images/media/meals/1548772327.jpg',
    description: 'Flaky Atlantic salmon fillets roasted to perfection with fresh lemon, garlic, herbs, and extra virgin olive oil.',
    source: 'TheMealDB API',
    sourceUrl: 'https://www.themealdb.com',
    isApiRecipe: true,
    ingredients: [
      { name: 'Salmon Fillets', amount: 4, unit: 'fillets', substitute: 'Trout fillet, cod, or firm tofu steak' },
      { name: 'Lemon', amount: 2, unit: 'pieces', substitute: 'Lime juice, apple cider vinegar, or white wine vinegar' },
      { name: 'Olive Oil', amount: 3, unit: 'tbsp', substitute: 'Avocado oil, grapeseed oil, or canola oil' },
      { name: 'Garlic', amount: 3, unit: 'cloves', substitute: 'Garlic powder, shallots, or chopped chives' },
      { name: 'Fresh Parsley', amount: 0.25, unit: 'cup', substitute: 'Cilantro, chervil, or fresh dill' },
      { name: 'Oregano', amount: 1, unit: 'tsp', substitute: 'Thyme, rosemary, or Italian seasoning' },
    ],
    steps: [
      'Preheat oven to 190°C (375°F) and line a baking sheet with parchment paper.',
      'Whisk together olive oil, minced garlic, lemon juice, dried oregano, salt, and black pepper in a small bowl.',
      'Arrange salmon fillets on the baking sheet and brush generously with the garlic herb marinade.',
      'Top each fillet with thin slices of fresh lemon.',
      'Bake for 15-18 minutes until the salmon easily flakes with a fork. Garnish with chopped fresh parsley and serve.'
    ]
  },
  {
    id: 'mealdb-52813',
    apiId: '52813',
    title: 'Chickpea & Spinach Coconut Curry',
    category: 'Vegetarian',
    cuisine: 'Indian',
    dietary: ['Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Halal'],
    tags: {
      dietary: ['Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Halal'],
      equipment: ['No-Oven', 'One-Pot'],
    },
    prepTime: '10 min',
    cookTime: '20 min',
    totalTime: '30 min',
    baseServings: 4,
    baseCalories: 320,
    image: 'https://www.themealdb.com/images/media/meals/tvttqv1504640475.jpg',
    description: 'Creamy, fragrant curry packed with tender chickpeas, fresh spinach, ginger, and turmeric in coconut milk.',
    source: 'TheMealDB API',
    sourceUrl: 'https://www.themealdb.com',
    isApiRecipe: true,
    ingredients: [
      { name: 'Chickpeas', amount: 2, unit: 'cans (400g)', substitute: 'White beans, lentils, or firm tofu cubes' },
      { name: 'Spinach', amount: 200, unit: 'g', substitute: 'Kale, swiss chard, or baby bok choy' },
      { name: 'Coconut Milk', amount: 1, unit: 'can (400ml)', substitute: 'Greek yogurt, cashew cream, or almond milk' },
      { name: 'Onion', amount: 1, unit: 'medium', substitute: 'Shallots, leeks, or spring green onions' },
      { name: 'Garlic', amount: 3, unit: 'cloves', substitute: 'Garlic powder, shallots, or chopped chives' },
      { name: 'Ginger', amount: 1, unit: 'tbsp', substitute: 'Ground ginger or galangal' },
      { name: 'Curry Powder', amount: 1.5, unit: 'tbsp', substitute: 'Garam masala, turmeric + cumin, or cumin powder' },
      { name: 'Canned Tomatoes', amount: 1, unit: 'can (400g)', substitute: 'Tomato puree or crushed fresh tomatoes' },
    ],
    steps: [
      'In a wide skillet, heat 1 tablespoon oil over medium heat. Sauté chopped onion, garlic, and ginger until fragrant.',
      'Stir in curry powder and cumin, toasting the spices for 1 minute.',
      'Add canned crushed tomatoes and rinsed chickpeas. Stir well and bring to a simmer for 5 minutes.',
      'Pour in coconut milk and reduce heat to low. Let it simmer gently for 10 minutes until flavors meld.',
      'Fold in fresh baby spinach and stir until gently wilted. Season with salt and lime juice, then serve with rice.'
    ]
  }
];

// =========================================================================
// UNIVERSAL MULTI-LANGUAGE RECIPE INGESTION & NORMALIZATION ENGINE
// Conforms to README.md Unified Recipe Data Schema (Schema.org/Recipe JSON-LD)
// =========================================================================

// Parse ISO 8601 duration string (e.g. "PT30M", "PT1H15M", "P0DT0H45M") into minutes
export function parseIsoDuration(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 20;

  const hoursMatch = durationStr.match(/(\d+)\s*H/i);
  const minutesMatch = durationStr.match(/(\d+)\s*M/i);
  const rawMinMatch = durationStr.match(/(\d+)\s*(?:min|minute|dakika)/i);

  let total = 0;
  if (hoursMatch) total += parseInt(hoursMatch[1], 10) * 60;
  if (minutesMatch) total += parseInt(minutesMatch[1], 10);
  if (rawMinMatch && total === 0) total = parseInt(rawMinMatch[1], 10);

  return total > 0 ? total : 25;
}

// Extract Schema.org/Recipe JSON-LD from HTML string
export function extractJsonLdRecipe(html) {
  if (!html || typeof html !== 'string') return null;

  const regex = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  const candidates = [];

  while ((match = regex.exec(html)) !== null) {
    const rawContent = match[1].trim();
    if (!rawContent) continue;
    try {
      const parsed = JSON.parse(rawContent);
      candidates.push(parsed);
    } catch (err) {
      try {
        const cleaned = rawContent.replace(/\/\*[\s\S]*?\*\/|([^:]|^)\/\/.*$/gm, '');
        candidates.push(JSON.parse(cleaned));
      } catch (e2) {}
    }
  }

  // Recursive search for object with @type = 'Recipe'
  function findRecipe(obj) {
    if (!obj) return null;
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = findRecipe(item);
        if (found) return found;
      }
      return null;
    }
    if (typeof obj === 'object') {
      const type = obj['@type'];
      const isRecipe =
        type === 'Recipe' ||
        (Array.isArray(type) && type.includes('Recipe')) ||
        (typeof type === 'string' && type.toLowerCase().endsWith('recipe'));

      if (isRecipe) return obj;

      if (obj['@graph'] && Array.isArray(obj['@graph'])) {
        for (const item of obj['@graph']) {
          const found = findRecipe(item);
          if (found) return found;
        }
      }
    }
    return null;
  }

  for (const candidate of candidates) {
    const recipeObj = findRecipe(candidate);
    if (recipeObj) return recipeObj;
  }

  return null;
}

// Parse structured Schema.org instructions (supports strings, HowToStep, HowToSection)
function parseStructuredInstructions(rawInstructions) {
  if (!rawInstructions) return ['Prepare ingredients and cook according to recipe guidelines.'];

  // Single string
  if (typeof rawInstructions === 'string') {
    return parseSteps(rawInstructions);
  }

  // Array of items
  if (Array.isArray(rawInstructions)) {
    const steps = [];
    for (const item of rawInstructions) {
      if (!item) continue;
      if (typeof item === 'string') {
        steps.push(item.trim());
      } else if (typeof item === 'object') {
        if (item['@type'] === 'HowToSection' && Array.isArray(item.itemListElement)) {
          for (const sub of item.itemListElement) {
            const txt = sub.text || sub.name || '';
            if (txt.trim()) steps.push(txt.trim());
          }
        } else {
          const txt = item.text || item.name || item.instruction || '';
          if (txt.trim()) steps.push(txt.trim());
        }
      }
    }
    return steps.length > 0 ? steps : ['Follow standard preparation instructions.'];
  }

  return ['Follow standard cooking instructions.'];
}

// Heuristic HTML meta tag & content extractor for pages lacking JSON-LD
export function extractUnstructuredRecipe(html, url = '') {
  if (!html || typeof html !== 'string') return null;

  // Title extraction
  const ogTitleMatch = html.match(/<meta\b[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
  const titleTagMatch = html.match(/<title>([^<]+)<\/title>/i);
  const title = (ogTitleMatch?.[1] || titleTagMatch?.[1] || 'Imported Gourmet Recipe')
    .replace(/\s*[-–|].*$/, '')
    .trim();

  // Description extraction
  const ogDescMatch = html.match(/<meta\b[^>]*property=["'](?:og:description|description)["'][^>]*content=["']([^"']+)["']/i);
  const description = ogDescMatch?.[1]?.trim() || `Authentic recipe imported from ${url || 'web'}.`;

  // Image extraction
  const ogImageMatch = html.match(/<meta\b[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  const image = ogImageMatch?.[1]?.trim() || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80';

  // Ingredients extraction from <li> items with ingredient clues
  const liMatches = html.match(/<li\b[^>]*>([^<]{5,80})<\/li>/gi) || [];
  const ingredients = [];
  for (const li of liMatches) {
    const text = li.replace(/<[^>]+>/g, '').trim();
    if (/(?:cup|tbsp|tsp|g|kg|ml|oz|lbs|gram|su bardağı|yemek kaşığı|tatlı kaşığı|çimdik|adet)/i.test(text)) {
      ingredients.push(text);
    }
  }

  // Instructions extraction
  const pMatches = html.match(/<p\b[^>]*>([^<]{20,250})<\/p>/gi) || [];
  const steps = [];
  for (const p of pMatches) {
    const text = p.replace(/<[^>]+>/g, '').trim();
    if (text.length > 25 && !text.includes('cookie') && !text.includes('privacy') && !text.includes('subscribe')) {
      steps.push(text);
      if (steps.length >= 6) break;
    }
  }

  return {
    name: title,
    description,
    image,
    recipeIngredient: ingredients.length > 0 ? ingredients : ['Seasonal fresh ingredients', 'Pantry seasonings and olive oil'],
    recipeInstructions: steps.length > 0 ? steps : ['Cook according to standard preparation instructions.'],
  };
}

// Assign culinary stages, chef tips, and timers to recipe steps
function enrichRecipeSteps(stepStrings) {
  return stepStrings.map((instruction, idx) => {
    const text = instruction.toLowerCase();
    let stage = 'Prep & Chopping';
    let chefTip = 'Keep your workstation clean and organized.';
    let timerSeconds = 0;

    // Detect timer minutes
    const timerMatch = instruction.match(/(\d+)\s*(?:minutes|mins|min|dakika)/i);
    if (timerMatch) {
      timerSeconds = parseInt(timerMatch[1], 10) * 60;
    }

    if (/(?:bake|oven|preheat|roast|fırın|pişir)/i.test(text)) {
      stage = 'Oven Baking';
      chefTip = 'Check the oven thermometer for accurate temperature control.';
    } else if (/(?:sauté|saute|brown|fry|sear|kavur|sote)/i.test(text)) {
      stage = 'Sautéing';
      chefTip = 'Do not overcrowd the pan to ensure even golden browning.';
    } else if (/(?:simmer|boil|reduce|stew|kaynat|kısık ateş)/i.test(text)) {
      stage = 'Simmering & Sauce';
      chefTip = 'Keep the heat gently rolling to meld the flavors.';
    } else if (/(?:knead|dough|roll|hamur|yoğur)/i.test(text)) {
      stage = 'Kneading & Dough';
      chefTip = 'Rest the dough properly to relax the gluten structure.';
    } else if (/(?:serve|garnish|top|plate|dinlendir|servis)/i.test(text)) {
      stage = 'Plating & Garnishing';
      chefTip = 'Let the dish rest for 3-5 minutes before serving for optimal juiciness.';
    }

    return {
      step_number: idx + 1,
      stage,
      instruction,
      chef_tip: chefTip,
      timer_seconds: timerSeconds,
    };
  });
}

// Infer source language of raw recipe text
function inferSourceLanguage(text) {
  const t = (text || '').toLowerCase();
  if (/(?:su bardağı|yemek kaşığı|tatlı kaşığı|kavurun|pişirin|zeytinyağı|soğan|tuz|karabiber)/i.test(t)) {
    return 'tr';
  }
  if (/(?:cucchiaio|bicchiere|farina|cipolla|pomodoro|cuocere|sale)/i.test(t)) {
    return 'it';
  }
  if (/(?:cuillère|verre|farine|oignon|sel|poivre|cuire)/i.test(t)) {
    return 'fr';
  }
  if (/(?:cucharada|vaso|harina|cebolla|aceite|sal|cocinar)/i.test(t)) {
    return 'es';
  }
  return 'en';
}

// Convert any Schema.org/Recipe object into RecipEase's unified README.md schema
export function normalizeUniversalRecipe(raw, options = {}) {
  const { url = '', targetLanguage = 'English' } = options;
  if (!raw) return null;

  const rawTitle = raw.name || raw.headline || 'Imported Recipe';
  const rawDesc = raw.description || `Curated recipe imported from ${url || 'web'}.`;
  const rawImage =
    typeof raw.image === 'string'
      ? raw.image
      : Array.isArray(raw.image)
      ? raw.image[0]
      : raw.image?.url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80';

  const sourceLanguage = inferSourceLanguage(`${rawTitle} ${rawDesc} ${JSON.stringify(raw.recipeIngredient || '')}`);

  // Parse ingredients
  const rawIngs = Array.isArray(raw.recipeIngredient)
    ? raw.recipeIngredient
    : typeof raw.recipeIngredient === 'string'
    ? raw.recipeIngredient.split(/\r?\n+/)
    : [];

  const parsedIngredients = rawIngs.map((ingStr) => {
    const str = typeof ingStr === 'string' ? ingStr.trim() : (ingStr?.text || ingStr?.name || '');
    const { amount, unit } = parseMeasurement(str);
    const cleanName = str
      .replace(/^[\d.,/½¼¾\s]+(?:cup|cups|tbsp|tsp|g|kg|ml|oz|lbs|su bardağı|yemek kaşığı|tatlı kaşığı|adet)?\s*(?:of\s+)?/i, '')
      .replace(/[()]/g, '')
      .trim();

    const name = cleanName || str || 'Fresh Ingredient';
    const substituteText = getSmartSubstitute(name);

    return {
      name,
      amount,
      unit: unit || 'portion',
      category: 'pantry',
      substitute: {
        name: substituteText,
        ratio: 1.0,
      },
    };
  }).filter((ing) => ing.name.length > 0);

  // Parse steps
  const stepStrings = parseStructuredInstructions(raw.recipeInstructions);
  const structuredSteps = enrichRecipeSteps(stepStrings);

  // Parse time & servings
  const prepMinutes = parseIsoDuration(raw.prepTime);
  const cookMinutes = parseIsoDuration(raw.cookTime);
  const totalMinutes = raw.totalTime ? parseIsoDuration(raw.totalTime) : prepMinutes + cookMinutes;

  let baseServings = 4;
  if (raw.recipeYield) {
    const yieldMatch = String(raw.recipeYield).match(/(\d+)/);
    if (yieldMatch) baseServings = parseInt(yieldMatch[1], 10);
  }

  // Parse Nutrition
  const nutritionObj = raw.nutrition || {};
  const calMatch = String(nutritionObj.calories || '').match(/(\d+)/);
  const baseCalories = calMatch ? parseInt(calMatch[1], 10) : estimateCalories(raw.recipeCategory, parsedIngredients.length);

  const proteinMatch = String(nutritionObj.proteinContent || '').match(/(\d+)/);
  const carbsMatch = String(nutritionObj.carbohydrateContent || '').match(/(\d+)/);
  const fatMatch = String(nutritionObj.fatContent || '').match(/(\d+)/);

  // Classify Tags
  const dietary = inferDietaryTags(raw.recipeCategory || '', parsedIngredients);
  const equipment = inferEquipmentTags(stepStrings.join(' '), raw.recipeCategory || '', rawTitle);

  const cuisine = raw.recipeCuisine || (sourceLanguage === 'tr' ? 'Turkish' : sourceLanguage === 'it' ? 'Italian' : 'Global');
  const uuid = `imported-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  return {
    // README.md Unified Schema Keys
    id: uuid,
    title: rawTitle,
    cuisine,
    source_language: sourceLanguage,
    prep_time_minutes: prepMinutes,
    cook_time_minutes: cookMinutes,
    base_servings: baseServings,
    tags: {
      dietary,
      equipment,
    },
    nutrition_per_serving: {
      calories: baseCalories,
      protein_g: proteinMatch ? parseInt(proteinMatch[1], 10) : 22,
      carbs_g: carbsMatch ? parseInt(carbsMatch[1], 10) : 38,
      fat_g: fatMatch ? parseInt(fatMatch[1], 10) : 12,
    },
    ingredients: parsedIngredients,
    steps: stepStrings,
    structured_steps: structuredSteps,

    // UI Backwards-Compatibility Keys
    dietary,
    prepTime: `${prepMinutes} min`,
    cookTime: `${cookMinutes} min`,
    totalTime: `${totalMinutes} min`,
    baseServings,
    baseCalories,
    category: raw.recipeCategory || 'Main Dish',
    image: rawImage,
    description: rawDesc,
    source: raw.author?.name || (url ? new URL(url).hostname.replace('www.', '') : 'Web URL Import'),
    sourceUrl: url || 'https://recipease.app',
    isImportedRecipe: true,
  };
}

// Fallback curated web recipes for realistic testing when network / CORS blocks scraping
const CURATED_URL_PRESETS = [
  {
    pattern: /mercimek|lentil/i,
    data: {
      name: 'Authentic Turkish Red Lentil Soup (Süzme Mercimek Çorbası)',
      recipeCuisine: 'Turkish',
      recipeCategory: 'Soup',
      prepTime: 'PT15M',
      cookTime: 'PT25M',
      recipeYield: '4',
      image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&q=80',
      description: 'A comforting, velvety Turkish classic made with red lentils, potatoes, carrots, and finished with a sizzling paprika-mint butter drizzle.',
      recipeIngredient: [
        '1.5 cups Red Lentils (rinsed)',
        '1 medium Yellow Onion (diced)',
        '1 medium Carrot (sliced)',
        '1 small Potato (cubed)',
        '1 tbsp Tomato Paste',
        '2 tbsp Butter',
        '1 tbsp Olive Oil',
        '6 cups Vegetable Broth or Water',
        '1 tsp Dried Mint',
        '1 tsp Red Pepper Flakes (Pul Biber)',
        '1 tsp Sea Salt',
      ],
      recipeInstructions: [
        'Melt butter and olive oil in a deep pot over medium heat. Sauté diced onion and carrot for 4 minutes until fragrant.',
        'Stir in tomato paste and cook for 1 minute to release its rich aroma.',
        'Add rinsed red lentils, cubed potato, and vegetable broth. Bring to a gentle boil.',
        'Lower heat to medium-low, cover with a lid, and simmer for 20 minutes until lentils and potatoes are completely tender.',
        'Puree the soup with an immersion blender until completely velvety and smooth. Season with salt.',
        'In a small skillet, melt 1 tablespoon butter with dried mint and red pepper flakes until sizzling. Swirl over bowls and serve with fresh lemon wedges.'
      ]
    }
  },
  {
    pattern: /shepherd|cottage|pie/i,
    data: {
      name: 'Classic British Shepherd\'s Pie',
      recipeCuisine: 'British',
      recipeCategory: 'Main Dish',
      prepTime: 'PT25M',
      cookTime: 'PT40M',
      recipeYield: '4',
      image: 'https://images.unsplash.com/photo-1584947897540-1e5f8f3c7e7b?w=800&q=80',
      description: 'Savory minced lamb cooked with sweet peas and carrots in rich onion gravy, crowned with golden parmesan-crusted mashed potatoes.',
      recipeIngredient: [
        '500g Ground Lamb (or Beef)',
        '1 large Onion (finely chopped)',
        '2 medium Carrots (diced)',
        '1 cup Frozen Green Peas',
        '2 tbsp Tomato Puree',
        '1.5 cups Beef Broth',
        '1 tbsp Worcestershire Sauce',
        '800g Potatoes (peeled & cubed)',
        '50g Butter',
        '0.5 cup Milk',
        '0.5 cup Shredded Cheddar Cheese',
      ],
      recipeInstructions: [
        'Boil potatoes in salted water for 15 minutes until tender. Drain, mash with butter and warm milk until fluffy.',
        'Heat olive oil in a skillet. Sauté onions and carrots for 5 minutes, then add ground lamb and brown thoroughly.',
        'Stir in tomato puree, Worcestershire sauce, and beef broth. Simmer for 15 minutes until sauce thickens. Fold in peas.',
        'Transfer meat filling into a casserole dish and spread smoothly.',
        'Top with mashed potatoes, score decorative peaks with a fork, and sprinkle with cheddar cheese.',
        'Bake at 200°C (400°F) for 25 minutes until the potato crust is golden brown and bubbly.'
      ]
    }
  },
  {
    pattern: /cacio|pepe|pasta/i,
    data: {
      name: 'Roman Cacio e Pepe Pasta',
      recipeCuisine: 'Italian',
      recipeCategory: 'Main Dish',
      prepTime: 'PT10M',
      cookTime: 'PT15M',
      recipeYield: '2',
      image: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281729?w=800&q=80',
      description: 'Iconic Roman minimalist pasta featuring spaghetti enveloped in a silky emulsified sauce of aged Pecorino Romano and freshly toasted black pepper.',
      recipeIngredient: [
        '250g Spaghetti or Tonnarelli',
        '150g Pecorino Romano Cheese (finely grated)',
        '1.5 tbsp Whole Black Peppercorns (coarsely crushed)',
        '1 tbsp Sea Salt (for pasta water)',
        '2 cups Starchy Pasta Cooking Water',
      ],
      recipeInstructions: [
        'Bring a pot of water to a boil with moderate salt (less than usual, as Pecorino is naturally salty). Drop spaghetti in.',
        'In a wide dry skillet over medium heat, toast coarsely cracked black pepper for 1-2 minutes until fragrant.',
        'Ladle 1/2 cup of starchy pasta water into the skillet with the pepper to create a peppery base.',
        'In a heatproof bowl, vigorously whisk grated Pecorino Romano with a few splashes of warm pasta water until a smooth paste forms.',
        'Transfer pasta directly into the pepper skillet 2 minutes before al dente. Toss constantly to coat.',
        'Remove from heat, pour in the Pecorino paste, and toss vigorously until a glossy, creamy sauce coats every strand. Serve immediately.'
      ]
    }
  }
];

/**
 * Extracts a clean image URL string from Schema.org JSON-LD image field (string, array, or ImageObject).
 */
function extractImageUrl(imgField) {
  if (!imgField) return null;
  if (typeof imgField === 'string') return imgField.startsWith('http') ? imgField : null;
  if (Array.isArray(imgField)) {
    for (const item of imgField) {
      const url = extractImageUrl(item);
      if (url) return url;
    }
    return null;
  }
  if (typeof imgField === 'object') {
    const candidate = imgField.url || imgField.contentUrl || imgField['@id'];
    return typeof candidate === 'string' && candidate.startsWith('http') ? candidate : null;
  }
  return null;
}

/**
 * Extracts og:image or main image URL from raw HTML.
 */
function extractOgImage(html) {
  if (!html) return null;
  const match =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  return match && match[1] && match[1].startsWith('http') ? match[1] : null;
}

/**
 * Strips scripts, styles, and HTML tags to extract clean readable recipe text for Gemini.
 */
function extractCleanTextForAi(html, maxChars = 6500) {
  if (!html) return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxChars);
}

/**
 * Uses Gemini Flash (JSON mode) to convert any raw scraped Schema.org JSON-LD,
 * unstructured web HTML text, or recipe URL into the exact RecipEase interactive recipe schema.
 */
async function normalizeScrapedRecipeWithGeminiAsync({
  rawJsonLd = null,
  rawHtmlText = '',
  url = '',
  scrapedImage = null,
  targetLanguage = 'English',
}) {
  const activeKey = (process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
  if (!activeKey || activeKey === 'YOUR_GEMINI_API_KEY') {
    return null;
  }

  let hostname = 'Web Import';
  try {
    hostname = new URL(url).hostname.replace(/^www\./, '');
  } catch (_) {}

  const sourcePayload = rawJsonLd
    ? `RAW SCRAPED SCHEMA.ORG JSON-LD:\n${JSON.stringify(rawJsonLd).slice(0, 7000)}`
    : rawHtmlText
    ? `RAW SCRAPED WEBPAGE TEXT:\n${rawHtmlText}`
    : `RECIPE URL (site blocked direct HTML scraping, infer authentic recipe from the URL slug):\n${url}`;

  const prompt = `You are a culinary data normalizer and expert translator for the RecipEase mobile app.
Convert the following web recipe source into a clean, complete, interactive RecipEase JSON recipe object.

USER'S SELECTED LANGUAGE: ${targetLanguage}

${sourcePayload}

Return ONLY a valid JSON object matching this EXACT schema:
{
  "title": "Clean Dish Title in ${targetLanguage}",
  "imageSearchQuery": "Concise 2-3 word English dish name for photo search",
  "description": "Appetizing 1-2 sentence description in ${targetLanguage} (no HTML tags)",
  "category": "Main Dish | Turkish | Asian | Dessert | Vegetarian",
  "cuisine": "Authentic country/cuisine of origin in ${targetLanguage} (e.g. Korean, Japanese, Turkish, Italian, Mexican, Indian, Mediterranean, French, Thai)",
  "source_language": "ISO 2-letter language code of the original webpage (e.g. ko, tr, ja, it, en)",
  "prep_time_minutes": 15,
  "cook_time_minutes": 25,
  "prepTime": "15 min",
  "cookTime": "25 min",
  "totalTime": "40 min",
  "servings": 4,
  "calories": 420,
  "tags": {
    "dietary": [],
    "equipment": []
  },
  "ingredients": [
    { "name": "Clean ingredient name in ${targetLanguage}", "amount": 250, "unit": "g", "substitute": "1-to-1 practical substitute in ${targetLanguage}" }
  ],
  "steps": [
    "Clear, concise step 1 instruction in ${targetLanguage}...",
    "Clear, concise step 2 instruction in ${targetLanguage}..."
  ],
  "nutrition_per_serving": {
    "calories": 420,
    "protein": "22g",
    "carbs": "38g",
    "fat": "14g"
  }
}

STRICT RULES:
1. FULL TRANSLATION & ROMANIZATION: Translate EVERY user-visible field (title, description, cuisine, ingredient names, units, substitutes, and steps) completely into ${targetLanguage}. NEVER leave non-Latin scripts (Korean Hangul, Japanese Kanji/Kana, Chinese, Arabic, Cyrillic, etc.) when ${targetLanguage} is English or Turkish — romanize traditional dish names naturally (e.g. "Kimchi Jjigae (Korean Kimchi Stew)" instead of "김치찌개").
2. COUNTRY / CUISINE OF ORIGIN: Accurately identify the dish's authentic country/cuisine of origin (e.g. Korean, Japanese, Turkish, Italian, French, Mexican, Indian, etc.).
3. ACCURATE DIETARY & EQUIPMENT TAGS: Carefully inspect ALL ingredients and steps and include ONLY the tags that genuinely apply:
   - Allowed "dietary" tags: ["Vegan", "Vegetarian", "Halal", "Gluten-Free", "Dairy-Free", "Keto"]
     * Exclude "Halal" if pork, bacon, ham, lard, mirin, sake, wine, beer, or any alcohol is present.
     * Exclude "Vegetarian" and "Vegan" if any meat, poultry, fish, seafood, fish sauce, anchovy, or gelatin is present.
     * Exclude "Vegan" and "Dairy-Free" if milk, butter, cream, cheese, yogurt, or honey/eggs (for Vegan) are present.
     * Exclude "Gluten-Free" if wheat flour, regular soy sauce, bread, pasta, or noodles with wheat are present.
     * Only include "Keto" if the dish is genuinely very low-carb (no sugar, rice, flour, noodles, potatoes, or bread).
   - Allowed "equipment" tags: ["No-Oven", "No-Stove", "One-Pot", "Air-Fryer", "No-Cook"]
4. "amount" MUST be a JSON number (e.g. 0.5, 1, 250 — never a fraction string like "1/2").
5. Split long instruction paragraphs into 4-10 clear, actionable cooking steps and strip all HTML/ads.`;

  const requestBody = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      response_mime_type: 'application/json',
      temperature: 0.25,
      maxOutputTokens: 4096,
    },
  };

  let response = null;
  for (const model of GEMINI_IMPORT_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      activeKey
    )}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
    } catch (_) {
      clearTimeout(timer);
      continue;
    } finally {
      clearTimeout(timer);
    }

    if (response.ok) break;
    if (response.status !== 404 && response.status !== 503) break;
  }

  if (!response || !response.ok) return null;

  try {
    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed || !parsed.title || !Array.isArray(parsed.ingredients) || parsed.ingredients.length === 0) {
      return null;
    }

    const prepMin = parseInt(parsed.prep_time_minutes || parsed.prepTime || '15', 10) || 15;
    const cookMin = parseInt(parsed.cook_time_minutes || parsed.cookTime || '25', 10) || 25;
    const totalMin = prepMin + cookMin;

    // Normalize via the exact same schema normalizer as Chef Remy
    const normalized = normalizeChefRecipe({
      ...parsed,
      id: `imported-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      image: scrapedImage || parsed.image || '',
      prepTime: `${prepMin} min`,
      cookTime: `${cookMin} min`,
      totalTime: `${totalMin} min`,
    });

    // Preserve Gemini's strict AI-classified dietary & equipment tags (filtered to allowed app vocabulary)
    const ALLOWED_DIETARY = ['Vegan', 'Vegetarian', 'Halal', 'Gluten-Free', 'Dairy-Free', 'Keto'];
    const ALLOWED_EQUIPMENT = ['No-Oven', 'No-Stove', 'One-Pot', 'Air-Fryer', 'No-Cook'];
    const aiDietary = Array.isArray(parsed.tags?.dietary)
      ? parsed.tags.dietary.filter((t) => ALLOWED_DIETARY.includes(t))
      : normalized.tags?.dietary || [];
    const aiEquipment = Array.isArray(parsed.tags?.equipment)
      ? parsed.tags.equipment.filter((t) => ALLOWED_EQUIPMENT.includes(t))
      : normalized.tags?.equipment || [];

    // If the source website did not provide an image, let Gemini 3.8 Flash find & pick the most relevant internet photo
    const finalImage =
      scrapedImage && scrapedImage.startsWith('http')
        ? scrapedImage
        : (await findBestRecipeImageWithGeminiAsync(normalized)) || (await resolveRecipeImageAsync(normalized));

    return {
      ...normalized,
      image: finalImage || normalized.image,
      source_language: parsed.source_language || 'en',
      tags: {
        dietary: aiDietary,
        equipment: aiEquipment,
      },
      dietary: aiDietary,
      prep_time_minutes: prepMin,
      cook_time_minutes: cookMin,
      base_servings: normalized.baseServings,
      source: hostname,
      sourceUrl: url,
      isImportedRecipe: true,
    };
  } catch (err) {
    console.warn('Gemini URL normalization parse notice:', err.message);
    return null;
  }
}

// Universal entry point: imports recipe from ANY web URL in ANY language
// Scrapes Schema.org JSON-LD / HTML and sends it to Gemini Flash to match native RecipEase format.
export async function importRecipeFromWebUrl(url, targetLanguage = 'English') {
  if (!url || typeof url !== 'string') {
    throw new Error('Please provide a valid recipe URL.');
  }

  const trimmedUrl = url.trim();
  if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
    throw new Error('URL must start with http:// or https://');
  }

  // Attempt 1: Fetch via CORS proxy for cross-origin safety (with short timeout)
  const fetchHtmlWithTimeout = async (target) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(target, {
        headers: { Accept: 'text/html' },
        signal: controller.signal,
      });
      if (res.ok) return await res.text();
    } catch (_) {
    } finally {
      clearTimeout(timer);
    }
    return null;
  };

  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(trimmedUrl)}`;
  let html = await fetchHtmlWithTimeout(proxyUrl);

  // Attempt 2: Direct fetch fallback
  if (!html) {
    html = await fetchHtmlWithTimeout(trimmedUrl);
  }

  // Extract Schema.org JSON-LD and og:image if HTML was retrieved
  let jsonLd = null;
  let scrapedImage = null;
  let rawHtmlText = '';

  if (html && html.length > 200) {
    jsonLd = extractJsonLdRecipe(html);
    scrapedImage = extractImageUrl(jsonLd?.image) || extractOgImage(html);
    if (!jsonLd) {
      rawHtmlText = extractCleanTextForAi(html, 6500);
    }
  }

  // Attempt 3 (PRIMARY): Normalize with Gemini Flash AI so the imported recipe matches our exact native format!
  const aiNormalized = await normalizeScrapedRecipeWithGeminiAsync({
    rawJsonLd: jsonLd,
    rawHtmlText,
    url: trimmedUrl,
    scrapedImage,
    targetLanguage,
  });

  if (aiNormalized) {
    return aiNormalized;
  }

  // Offline / Fallback 1: Use local JSON-LD normalizer if we have JSON-LD
  if (jsonLd) {
    return normalizeUniversalRecipe(jsonLd, { url: trimmedUrl, targetLanguage });
  }

  // Offline / Fallback 2: Check curated presets
  for (const preset of CURATED_URL_PRESETS) {
    if (preset.pattern.test(trimmedUrl)) {
      return normalizeUniversalRecipe(preset.data, { url: trimmedUrl, targetLanguage });
    }
  }

  // Offline / Fallback 3: Unstructured HTML heuristic
  if (html && html.length > 200) {
    const unstructured = extractUnstructuredRecipe(html, trimmedUrl);
    if (unstructured) {
      return normalizeUniversalRecipe(unstructured, { url: trimmedUrl, targetLanguage });
    }
  }

  throw new Error(`Could not import recipe from "${trimmedUrl}". Please check the URL or your internet connection.`);
}


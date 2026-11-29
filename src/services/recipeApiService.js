// TheMealDB Public Recipe API Integration Service for RecipEase
// Connects to TheMealDB's open REST API, parses ingredients, measurements,
// instructions, and infers dietary categories and smart substitution choices.

const THEMEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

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

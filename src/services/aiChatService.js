// AI Sous-Chef Chat Service for RecipEase
// Powered by Google Gemini 2.5 Flash (via EXPO_PUBLIC_GEMINI_API_KEY)
// Provides interactive conversational culinary guidance, personalized meal planning,
// ingredient-based recipe creation, and structured recipe generation.

export const CHEF_QUICK_PROMPTS = [
  {
    id: 'pantry_cook',
    label: 'What can I cook with my ingredients?',
    prompt: 'What delicious meal can I cook with common pantry ingredients like eggs, tomatoes, onions, and cheese?',
  },
  {
    id: 'turkish_classic',
    label: 'Traditional Turkish dinner',
    prompt: 'Suggest an authentic traditional Turkish dinner recipe with clear steps and warm flavor notes.',
  },
  {
    id: 'quick_15min',
    label: '15-min weeknight meal',
    prompt: 'Give me a fast 15-minute high-protein dinner recipe that is healthy and easy to clean up.',
  },
  {
    id: 'no_oven_dessert',
    label: 'No-oven quick dessert',
    prompt: 'Suggest a decadent, quick dessert that requires no oven and takes under 20 minutes to prepare.',
  },
  {
    id: 'one_pot_soup',
    label: 'Cozy one-pot soup',
    prompt: 'Give me a comforting one-pot soup recipe packed with flavor and simple pantry staples.',
  },
  {
    id: 'guest_feast',
    label: 'Dinner menu for 5 guests',
    prompt: 'Plan an impressive dinner main dish for 5 guests that is easy to scale and full of flavor.',
  },
  {
    id: 'healthy_breakfast',
    label: 'High-protein breakfast',
    prompt: 'Recommend a savory, high-protein breakfast recipe I can make in under 15 minutes.',
  },
  {
    id: 'air_fryer',
    label: 'Crispy air-fryer idea',
    prompt: 'Suggest a crispy, flavorful air-fryer dinner recipe with minimal oil.',
  },
  {
    id: 'meal_prep',
    label: '3-day healthy meal prep',
    prompt: 'Create a balanced, reheatable lunch recipe ideal for 3-day healthy meal prep.',
  },
  {
    id: 'egg_substitute',
    label: 'Baking substitutions',
    prompt: 'What are the best 1-to-1 substitutes for eggs, butter, or heavy cream when baking?',
  },
];

// Curated high-resolution Unsplash culinary photography for dish-accurate fallbacks
const CHEF_FOOD_IMAGES = {
  pasta: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281699?auto=format&fit=crop&w=800&q=80',
  beef: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
  kebab: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80',
  chicken: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80',
  seafood: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
  eggplant: 'https://images.unsplash.com/photo-1572453800999-e8d2d1589b7c?auto=format&fit=crop&w=800&q=80',
  pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  chocolate: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
  dessert: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=800&q=80',
  pastry: 'https://images.unsplash.com/photo-1519676867240-f03562e64548?auto=format&fit=crop&w=800&q=80',
  halva: 'https://images.unsplash.com/photo-1579372786545-d24232daf58c?auto=format&fit=crop&w=800&q=80',
  breakfast: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80',
  pancake: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
  soup: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
  dumpling: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=800&q=80',
  rice: 'https://images.unsplash.com/photo-1516714435131-44d6b64dc6a2?auto=format&fit=crop&w=800&q=80',
  curry: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
  asian: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
  tacos: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=800&q=80',
  default: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
};

function selectCuratedFoodImage(title = '', searchQuery = '', category = '') {
  const text = `${title} ${searchQuery} ${category}`.toLowerCase();
  if (/mantı|manti|dumpling|ravioli|gyoza|pierogi/.test(text)) return CHEF_FOOD_IMAGES.dumpling;
  if (/kebab|kebap|köfte|kofte|grill|ızgara|şiş|adana|iskender/.test(text)) return CHEF_FOOD_IMAGES.kebab;
  if (/pasta|spaghetti|penne|lasagna|alfredo|carbonara|makarna|fettuccine/.test(text)) return CHEF_FOOD_IMAGES.pasta;
  if (/ramen|noodle|pad thai|stir[- ]?fry|wok|teriyaki|sushi/.test(text)) return CHEF_FOOD_IMAGES.asian;
  if (/curry|köri|tikka|masala|biryani/.test(text)) return CHEF_FOOD_IMAGES.curry;
  if (/salmon|fish|shrimp|prawn|tuna|balık|somon|karides|seafood/.test(text)) return CHEF_FOOD_IMAGES.seafood;
  if (/chicken|tavuk|poultry|wings/.test(text)) return CHEF_FOOD_IMAGES.chicken;
  if (/beef|steak|lamb|kıyma|dana|kuzu|etli|stew|güveç/.test(text)) return CHEF_FOOD_IMAGES.beef;
  if (/eggplant|patlıcan|ratatouille|karnıyarık|imam bayıldı|zucchini|kabak|sebze|veggie/.test(text)) return CHEF_FOOD_IMAGES.eggplant;
  if (/pizza|lahmacun|pide|flatbread/.test(text)) return CHEF_FOOD_IMAGES.pizza;
  if (/burger|sandwich|wrap|tost|döner/.test(text)) return CHEF_FOOD_IMAGES.burger;
  if (/taco|burrito|quesadilla|fajita/.test(text)) return CHEF_FOOD_IMAGES.tacos;
  if (/soup|çorba|corba|broth|mercimek|ezogelin/.test(text)) return CHEF_FOOD_IMAGES.soup;
  if (/rice|pilaf|pilav|risotto|paella/.test(text)) return CHEF_FOOD_IMAGES.rice;
  if (/salad|salata|bowl|kısır|tabbouleh|mezze|meze/.test(text)) return CHEF_FOOD_IMAGES.salad;
  if (/chocolate|çikolata|brownie|profiterol|mousse|sufle|souffle|tiramisu/.test(text)) return CHEF_FOOD_IMAGES.chocolate;
  if (/baklava|künefe|kunefe|börek|borek|pastry|croissant|pie|tart|poğaça/.test(text)) return CHEF_FOOD_IMAGES.pastry;
  if (/halva|helva|sütlaç|kazandibi|muhallebi|pudding/.test(text)) return CHEF_FOOD_IMAGES.halva;
  if (/dessert|cake|kek|pasta|tatlı|cheesecake|cookie|kurabiye/.test(text)) return CHEF_FOOD_IMAGES.dessert;
  if (/pancake|waffle|crepe|krep/.test(text)) return CHEF_FOOD_IMAGES.pancake;
  if (/egg|menemen|omlet|omelette|shakshuka|çılbır|cilbir|yumurta|breakfast|kahvaltı/.test(text)) return CHEF_FOOD_IMAGES.breakfast;
  return CHEF_FOOD_IMAGES.default;
}

/**
 * Intelligent automatic classification of dietary and equipment tags
 * based on ingredient composition, preparation steps, and dish title.
 */
export function autoClassifyRecipeTags(recipe) {
  const dietary = new Set(recipe.tags?.dietary || recipe.dietary || []);
  const equipment = new Set(recipe.tags?.equipment || []);

  const textContent = [
    recipe.title || '',
    recipe.description || '',
    ...(recipe.steps || []),
    ...(recipe.ingredients || []).map((i) => (typeof i === 'string' ? i : `${i.name || ''} ${i.unit || ''}`)),
  ].join(' ').toLowerCase();

  const meatKeywords = ['beef', 'chicken', 'lamb', 'pork', 'turkey', 'bacon', 'sausage', 'meat', 'tavuk', 'et', 'kıyma', 'kiyma', 'veal', 'fish', 'salmon', 'shrimp', 'tuna', 'seafood'];
  const dairyKeywords = ['milk', 'butter', 'cheese', 'yogurt', 'cream', 'süt', 'sut', 'peynir', 'tereyağ', 'tereyag', 'yoğurt', 'yogurt', 'parmesan', 'mozzarella', 'cheddar'];
  const glutenKeywords = ['flour', 'wheat', 'bread', 'pasta', 'un', 'makarna', 'barley', 'rye', 'soy sauce', 'semolina', 'irmik'];
  const nonHalalKeywords = ['pork', 'bacon', 'ham', 'lard', 'wine', 'beer', 'alcohol', 'domuz', 'şarap', 'sarap'];
  const eggKeywords = ['egg', 'eggs', 'yumurta', 'yolk'];

  const hasMeat = meatKeywords.some((k) => textContent.includes(k));
  const hasDairy = dairyKeywords.some((k) => textContent.includes(k));
  const hasGluten = glutenKeywords.some((k) => textContent.includes(k));
  const hasNonHalal = nonHalalKeywords.some((k) => textContent.includes(k));
  const hasEgg = eggKeywords.some((k) => textContent.includes(k));

  // Dietary classification
  if (!hasMeat) {
    dietary.add('Vegetarian');
    if (!hasDairy && !hasEgg && !textContent.includes('honey')) {
      dietary.add('Vegan');
    }
  }
  if (!hasNonHalal) {
    dietary.add('Halal');
  }
  if (!hasGluten) {
    dietary.add('Gluten-Free');
  }
  if (!hasDairy) {
    dietary.add('Dairy-Free');
  }
  if (
    !textContent.includes('sugar') &&
    !textContent.includes('flour') &&
    !textContent.includes('rice') &&
    !textContent.includes('pasta') &&
    !textContent.includes('bread') &&
    !textContent.includes('şeker')
  ) {
    dietary.add('Keto');
  }

  // Equipment classification
  const ovenKeywords = ['oven', 'bake', 'baking', 'preheat', 'roast', 'fırın', 'firin', 'pişirme kağıdı'];
  const stoveKeywords = ['pan', 'skillet', 'pot', 'boil', 'fry', 'saute', 'simmer', 'tencere', 'tava', 'ocak', 'kızart'];
  const airFryerKeywords = ['air fryer', 'airfryer', 'hava fritözü'];

  const requiresOven = ovenKeywords.some((k) => textContent.includes(k));
  const requiresStove = stoveKeywords.some((k) => textContent.includes(k));
  const mentionsAirFryer = airFryerKeywords.some((k) => textContent.includes(k));

  if (!requiresOven) {
    equipment.add('No-Oven');
  }
  if (!requiresStove && !requiresOven) {
    equipment.add('No-Cook');
    equipment.add('No-Stove');
  }
  if (mentionsAirFryer) {
    equipment.add('Air-Fryer');
  }
  if (
    textContent.includes('one-pot') ||
    textContent.includes('one pot') ||
    textContent.includes('skillet') ||
    (!requiresOven && requiresStove)
  ) {
    equipment.add('One-Pot');
  }

  return {
    dietary: Array.from(dietary),
    equipment: Array.from(equipment),
  };
}

/**
 * Normalizes a raw AI-suggested recipe into our unified RecipEase schema.
 */
export function normalizeChefRecipe(rawRecipe, options = {}) {
  const title = rawRecipe.title || 'Chef Special Creation';
  const description = rawRecipe.description || 'A gourmet, tailor-made dish suggested by your AI Sous-Chef.';
  const category = rawRecipe.category || 'Main Dish';
  const cuisine = rawRecipe.cuisine || 'International';

  // Determine curated dish-matched fallback photo (later enriched with food-verified internet photo)
  let image = rawRecipe.image;
  if (!image || typeof image !== 'string' || !image.startsWith('http')) {
    image = selectCuratedFoodImage(title, rawRecipe.imageSearchQuery, category);
  }

  const baseServings = parseInt(rawRecipe.servings || rawRecipe.baseServings, 10) || options.servings || 4;
  const baseCalories = parseInt(rawRecipe.calories || rawRecipe.baseCalories, 10) || 420;

  // Normalize ingredients
  const normalizedIngredients = (rawRecipe.ingredients || []).map((ing, idx) => {
    if (typeof ing === 'string') {
      const match = ing.match(/^([\d./]+)\s*(\w+)?\s*(.+)$/);
      if (match) {
        return {
          name: match[3]?.trim() || ing,
          amount: parseFloat(match[1]) || 1,
          unit: match[2]?.trim() || '',
          substitute: 'None',
        };
      }
      return { name: ing, amount: 1, unit: 'portion', substitute: 'None' };
    }
    return {
      name: ing.name || `Ingredient ${idx + 1}`,
      amount: typeof ing.amount === 'number' ? ing.amount : parseFloat(ing.amount) || 1,
      unit: ing.unit || '',
      substitute: ing.substitute || 'None',
    };
  });

  // Normalize steps
  const normalizedSteps = Array.isArray(rawRecipe.steps)
    ? rawRecipe.steps.map((s) => (typeof s === 'string' ? s : s.text || JSON.stringify(s)))
    : typeof rawRecipe.steps === 'string'
    ? rawRecipe.steps.split('\n').filter((s) => s.trim().length > 0)
    : ['Follow chef instructions carefully to prepare this dish.'];

  // Auto-classify multi-dimensional tags
  const tags = autoClassifyRecipeTags({
    title,
    description,
    ingredients: normalizedIngredients,
    steps: normalizedSteps,
    tags: rawRecipe.tags,
    dietary: rawRecipe.dietary,
  });

  const uniqueId = rawRecipe.id && !rawRecipe.id.startsWith('temp')
    ? String(rawRecipe.id)
    : `ai-chef-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  return {
    id: uniqueId,
    title,
    description,
    category,
    cuisine,
    prepTime: rawRecipe.prepTime || '15 min',
    cookTime: rawRecipe.cookTime || '25 min',
    totalTime: rawRecipe.totalTime || '40 min',
    baseServings,
    baseCalories,
    calories: baseCalories,
    servings: baseServings,
    image,
    imageSearchQuery: rawRecipe.imageSearchQuery || '',
    tags,
    dietary: tags.dietary,
    ingredients: normalizedIngredients,
    steps: normalizedSteps,
    nutrition_per_serving: rawRecipe.nutrition_per_serving || {
      calories: baseCalories,
      protein: `${Math.round(baseCalories * 0.05)}g`,
      carbs: `${Math.round(baseCalories * 0.1)}g`,
      fat: `${Math.round(baseCalories * 0.03)}g`,
    },
    source: 'AI Sous-Chef (Gemini 2.5 Flash)',
    sourceUrl: '',
    createdAt: new Date().toISOString(),
  };
}

/**
 * Builds the strict, multilingual, personalized system prompt for Gemini 2.5 Flash.
 */
function buildSystemPrompt({ language = 'English', measurementSystem = 'Metric', dietaryPreferences = [] }) {
  const dietaryStr = dietaryPreferences.length > 0 ? dietaryPreferences.join(', ') : 'None specified';
  const unitStr = measurementSystem === 'Imperial'
    ? 'Imperial (ounces, pounds, cups, Fahrenheit)'
    : 'Metric (grams, milliliters, kilograms, Celsius)';

  return `You are Chef Remy, a world-class, encouraging, and highly skilled multilingual AI Executive Sous-Chef in the RecipEase mobile app.
Your mission is to inspire users, answer cooking techniques, provide smart ingredient substitutions, plan tailored meals, and create complete interactive recipes for ANY dish the user asks for (even dishes not in their local library).

USER PROFILE & PREFERENCES:
- Default Language: ${language} (Always reply in the exact language the user writes in; if unclear, use ${language}).
- Measurement System: ${measurementSystem} (Use ONLY ${unitStr} for all amounts, measurements, and temperatures).
- Dietary Preferences / Restrictions: [${dietaryStr}]. (Strictly respect these. Never include or recommend ingredients that conflict with these preferences).

HOW YOU MUST FORMAT YOUR RESPONSES:
1. Provide a brief, warm, professional culinary intro (2-4 sentences) explaining the dish, flavor profile, or tips. Do NOT repeat the full ingredients list or full step-by-step instructions in plain text when outputting a recipe card—the app renders the interactive recipe card automatically from the JSON block.
2. WHENEVER the user asks for ANY recipe or dish (or whenever you suggest a dish to cook), you MUST output the complete structured recipe inside a \`\`\`recipe-json code block so the app converts it into an interactive Recipe Card:
\`\`\`recipe-json
{
  "title": "Recipe Title",
  "imageSearchQuery": "Concise 2-3 word dish name for photo search (e.g. Kayseri Manti, Tiramisu, Butter Chicken)",
  "description": "Appetizing 1-2 sentence description",
  "category": "Main Dish | Turkish | Asian | Dessert | Vegetarian",
  "cuisine": "Mediterranean | Italian | Turkish | Asian | International",
  "prepTime": "15 min",
  "cookTime": "20 min",
  "totalTime": "35 min",
  "servings": 4,
  "calories": 420,
  "tags": {
    "dietary": ["Vegetarian", "Halal"],
    "equipment": ["One-Pot", "No-Oven"]
  },
  "ingredients": [
    { "name": "Ingredient Name", "amount": 250, "unit": "${measurementSystem === 'Imperial' ? 'oz' : 'g'}", "substitute": "Alternative" }
  ],
  "steps": [
    "Step 1: Clear instruction...",
    "Step 2: Clear instruction..."
  ],
  "nutrition_per_serving": {
    "calories": 420,
    "protein": "28g",
    "carbs": "35g",
    "fat": "14g"
  }
}
\`\`\`
3. STRICT JSON RULES:
   - Use ONLY valid JSON inside \`\`\`recipe-json ... \`\`\`.
   - "amount" MUST be a JSON number (e.g. 0.5, 1, 250 — NEVER a fraction like 1/2 or a string).
   - No trailing commas, no comments, and never output raw JSON outside the \`\`\`recipe-json code block.
4. If the user asks a general culinary question without asking for a recipe, answer conversationally without any JSON.`;
}

/**
 * Cleans common LLM JSON quirks (trailing commas, fraction amounts like 1/2, JS comments)
 * so JSON.parse succeeds reliably.
 */
function sanitizeJsonString(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw.trim();
  // Strip single-line // comments that are not inside URLs (http:// or https://)
  s = s.replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  // Replace bare numeric fractions after "amount": e.g. "amount": 1/2 -> "amount": 0.5
  s = s.replace(/"amount"\s*:\s*(\d+)\s*\/\s*(\d+)/g, (_, num, den) => {
    const val = parseFloat(num) / parseFloat(den);
    return `"amount": ${Number.isFinite(val) ? Number(val.toFixed(2)) : 1}`;
  });
  // Remove trailing commas before } or ]
  s = s.replace(/,\s*([}\]])/g, '$1');
  return s;
}

/**
 * Extracts balanced top-level JSON objects/arrays from arbitrary text
 * using a proper character scanner (handles nested braces & quoted strings safely).
 */
function extractBalancedJsonBlocks(text) {
  const blocks = [];
  let i = 0;
  const len = text.length;

  while (i < len) {
    const ch = text[i];
    if (ch === '{' || ch === '[') {
      const start = i;
      const stack = [ch];
      let inString = false;
      let escaped = false;
      i++;

      while (i < len && stack.length > 0) {
        const c = text[i];
        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (c === '\\') {
            escaped = true;
          } else if (c === '"') {
            inString = false;
          }
        } else {
          if (c === '"') {
            inString = true;
          } else if (c === '{' || c === '[') {
            stack.push(c);
          } else if (c === '}' && stack[stack.length - 1] === '{') {
            stack.pop();
          } else if (c === ']' && stack[stack.length - 1] === '[') {
            stack.pop();
          }
        }
        i++;
      }

      if (stack.length === 0) {
        blocks.push({ start, end: i, raw: text.slice(start, i) });
      }
    } else {
      i++;
    }
  }

  return blocks;
}

/**
 * Extracts one or more normalized recipe objects from a parsed JSON value.
 */
function collectRecipesFromParsed(parsed, outList) {
  if (!parsed || typeof parsed !== 'object') return false;
  let found = false;

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (collectRecipesFromParsed(item, outList)) found = true;
    }
    return found;
  }

  if (Array.isArray(parsed.recipes)) {
    for (const item of parsed.recipes) {
      if (collectRecipesFromParsed(item, outList)) found = true;
    }
    return found;
  }

  if (parsed.recipe && typeof parsed.recipe === 'object') {
    return collectRecipesFromParsed(parsed.recipe, outList);
  }

  if (parsed.title && (Array.isArray(parsed.ingredients) || Array.isArray(parsed.steps))) {
    outList.push(normalizeChefRecipe(parsed));
    return true;
  }

  return false;
}

/**
 * Parses Gemini response text to extract conversational narrative and any embedded structured recipe JSONs.
 * Guarantees raw JSON recipe payloads never leak into the chat bubble.
 */
export function parseSousChefResponse(responseText) {
  let cleanedText = responseText || '';
  const recipes = [];

  // 1. Capture fenced code blocks: ```recipe-json, ```json, ```recipe_json, or plain ```
  const fencedRegex = /```(?:recipe[-_]?json|json)?\s*([\s\S]*?)```/gi;
  const fencedRangesToStrip = [];
  let match;

  while ((match = fencedRegex.exec(cleanedText)) !== null) {
    const inner = match[1]?.trim() || '';
    if (!inner) continue;

    let parsedOk = false;
    try {
      const parsed = JSON.parse(sanitizeJsonString(inner));
      parsedOk = collectRecipesFromParsed(parsed, recipes);
    } catch (_) {
      // Try extracting any balanced JSON objects inside the fence
      const innerBlocks = extractBalancedJsonBlocks(inner);
      for (const blk of innerBlocks) {
        try {
          const parsed = JSON.parse(sanitizeJsonString(blk.raw));
          if (collectRecipesFromParsed(parsed, recipes)) {
            parsedOk = true;
          }
        } catch (__) {}
      }
    }

    if (parsedOk || (inner.includes('"title"') && inner.includes('"ingredients"'))) {
      fencedRangesToStrip.push([match.index, match.index + match[0].length]);
    }
  }

  // Strip matched fenced blocks from back to front
  for (let idx = fencedRangesToStrip.length - 1; idx >= 0; idx--) {
    const [start, end] = fencedRangesToStrip[idx];
    cleanedText = cleanedText.slice(0, start) + cleanedText.slice(end);
  }

  // 2. Scan remaining text for any unfenced raw JSON recipe objects/arrays (balanced-brace scanner)
  const rawBlocks = extractBalancedJsonBlocks(cleanedText);
  const rawRangesToStrip = [];

  for (const blk of rawBlocks) {
    if (!blk.raw.includes('"title"') && !blk.raw.includes('"ingredients"')) continue;
    try {
      const parsed = JSON.parse(sanitizeJsonString(blk.raw));
      if (collectRecipesFromParsed(parsed, recipes)) {
        rawRangesToStrip.push([blk.start, blk.end]);
      }
    } catch (_) {}
  }

  for (let idx = rawRangesToStrip.length - 1; idx >= 0; idx--) {
    const [start, end] = rawRangesToStrip[idx];
    cleanedText = cleanedText.slice(0, start) + cleanedText.slice(end);
  }

  // Clean up any leftover empty code fences or excess blank lines
  cleanedText = cleanedText
    .replace(/```(?:recipe[-_]?json|json)?\s*```/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // If text is empty because the entire response was JSON
  if (!cleanedText && recipes.length > 0) {
    cleanedText = `I have prepared an interactive recipe card for **${recipes[0].title}**! Tap **Save to Recipes** to keep it offline or **Start Cooking** to begin step-by-step.`;
  }

  return {
    replyText: cleanedText,
    recipes,
  };
}

/**
 * Main AI Sous-Chef Chat function.
 * Connects directly to Google Gemini 2.5 Flash REST API with multi-turn conversation support,
 * streaming user profile constraints, and structured recipe parsing.
 *
 * Avoids Node-only SDKs by utilizing standard React Native / browser `fetch`.
 * Throws a detailed descriptive error if the API key is missing or if the request fails (no mock fallback).
 */
export async function sendSousChefMessageAsync({
  messages = [],
  userProfile = {},
  measurementSystem = 'Metric',
  dietaryPreferences = [],
  apiKey = null,
}) {
  const activeKey = (apiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();

  // 1. Strict API key check: Throw clear error if missing
  if (!activeKey || activeKey === 'YOUR_GEMINI_API_KEY') {
    throw new Error(
      'Gemini API key is not configured. Please set EXPO_PUBLIC_GEMINI_API_KEY in your .env file or environment.'
    );
  }

  // 2. Official Gemini Flash REST endpoints (with automatic fallback on 404/503)
  const GEMINI_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
    'gemini-flash-latest',
    'gemini-3.8-flash',
  ];

  const systemInstruction = {
    parts: [
      {
        text: buildSystemPrompt({
          language: userProfile?.language || 'English',
          measurementSystem,
          dietaryPreferences,
        }),
      },
    ],
  };

  // Convert previous message history into Gemini multi-turn contents format
  // Filter only user & chef messages, excluding error messages
  const validTurns = messages
    .filter((msg) => msg && (msg.sender === 'user' || msg.sender === 'chef') && !msg.isError)
    .map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: (msg.text || '').trim() }],
    }))
    .filter((t) => t.parts[0].text.length > 0);

  // Gemini contents array MUST start with role "user"
  const firstUserIdx = validTurns.findIndex((t) => t.role === 'user');
  let conversation = firstUserIdx !== -1 ? validTurns.slice(firstUserIdx) : [];

  // Fallback if empty
  if (conversation.length === 0) {
    const lastMsg = messages[messages.length - 1];
    const userText = lastMsg?.text || 'Hello Chef!';
    conversation = [{ role: 'user', parts: [{ text: userText }] }];
  }

  // Merge consecutive turns with the same role to ensure alternating user / model
  const contents = [];
  for (const turn of conversation) {
    if (contents.length > 0 && contents[contents.length - 1].role === turn.role) {
      contents[contents.length - 1].parts[0].text += `\n\n${turn.parts[0].text}`;
    } else {
      contents.push({ role: turn.role, parts: [{ text: turn.parts[0].text }] });
    }
  }

  const requestBody = {
    contents,
    systemInstruction,
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      maxOutputTokens: 4096,
    },
  };

  let response = null;
  let lastErrorMsg = '';

  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      activeKey
    )}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 18000); // 18s per-model timeout

    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
    } catch (fetchErr) {
      clearTimeout(timeoutId);
      if (fetchErr.name === 'AbortError') {
        lastErrorMsg = `Gemini API model ${model} timed out.`;
        continue;
      }
      throw new Error(`Network error connecting to Gemini API: ${fetchErr.message}`);
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.ok) {
      break;
    }

    const errBody = await response.text();
    let detailedMsg = '';
    try {
      const parsedJson = JSON.parse(errBody);
      detailedMsg = parsedJson?.error?.message || errBody;
    } catch (_) {
      detailedMsg = errBody;
    }
    lastErrorMsg = `Gemini API Error [${response.status}]: ${detailedMsg}`;

    // Retry next model only if model is deprecated/unavailable (404) or overloaded (503)
    if (response.status !== 404 && response.status !== 503) {
      throw new Error(lastErrorMsg);
    }
  }

  if (!response || !response.ok) {
    throw new Error(lastErrorMsg || 'Gemini API request failed.');
  }

  const data = await response.json();
  const candidate = data.candidates?.[0];

  if (!candidate) {
    if (data.promptFeedback?.blockReason) {
      throw new Error(`Prompt blocked by Gemini safety policy: ${data.promptFeedback.blockReason}`);
    }
    throw new Error('Gemini returned no response candidates.');
  }

  const rawModelText = candidate.content?.parts?.[0]?.text || '';
  if (!rawModelText.trim()) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = parseSousChefResponse(rawModelText);

  // Enrich every generated recipe with a real dish-specific photo from the internet
  const enrichedRecipes = await Promise.all(
    (parsed.recipes || []).map(async (recipe) => {
      const dynamicImage = await resolveRecipeImageAsync(recipe);
      return dynamicImage ? { ...recipe, image: dynamicImage } : recipe;
    })
  );

  return {
    replyText: parsed.replyText,
    recipes: enrichedRecipes,
    rawText: rawModelText,
  };
}

/**
 * Helper: fetch with short timeout so image lookup never blocks chat UX.
 */
async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Cleans recipe titles into concise food search terms.
 */
function cleanDishSearchTerm(text) {
  if (!text) return '';
  return text
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(geleneksel|ev yapımı|pratik|kolay|hızlı|nefis|tarifi|tarif|usulü|quick|easy|homemade|authentic|traditional|classic|recipe|best|15-minute|5-minute|10-minute|one-pot|no-oven|halal|vegan|keto)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tier 1: Search TheMealDB for high-quality studio dish photos.
 */
async function searchTheMealDbImage(query) {
  if (!query) return null;
  const data = await fetchJsonWithTimeout(
    `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`,
    3500
  );
  const thumb = data?.meals?.[0]?.strMealThumb;
  return thumb && thumb.startsWith('http') ? thumb : null;
}

// Strict food/dish keyword verifier so Wikipedia lookups NEVER return cities, people, or unrelated topics
const FOOD_ARTICLE_REGEX =
  /(food|dish|meal|dessert|soup|salad|stew|pastry|cake|bread|pasta|noodle|rice|meat|chicken|beef|fish|vegetable|cheese|sauce|cuisine|dumpling|kebab|sweet|baked|fried|roasted|egg|snack|appetizer|yemek|tatlı|çorba|salata|hamur|mutfak|kebap|börek|pilav|meze|köfte|dolma|sarma|kahvaltı)/i;

/**
 * Tier 2: Strict Food-Verified Wikipedia Summary API (TR & EN).
 * Matches exact dish articles and verifies the article summary describes a food/dish.
 */
async function searchFoodVerifiedWikipedia(query, lang = 'en') {
  if (!query) return null;
  const candidates =
    lang === 'tr'
      ? [query, `${query} (yemek)`, `${query} (tatlı)`]
      : [query, `${query} (food)`, `${query} (dish)`];

  for (const title of candidates) {
    const slug = encodeURIComponent(title.trim().replace(/\s+/g, '_'));
    const data = await fetchJsonWithTimeout(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${slug}`,
      3500
    );
    if (!data || data.type === 'disambiguation' || data.type === 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found') {
      continue;
    }
    const verifyText = `${data.description || ''} ${data.extract || ''}`;
    if (!FOOD_ARTICLE_REGEX.test(verifyText)) {
      continue;
    }
    const src = data.thumbnail?.source || data.originalimage?.source;
    if (src && !/\.svg($|\?)/i.test(src) && !/flag|map|logo|icon|coat_of_arms/i.test(src)) {
      return src;
    }
  }
  return null;
}

/**
 * Resolves a real, food-verified, dish-specific photo for any AI-generated recipe.
 * Tier 1: TheMealDB (studio food photography)
 * Tier 2: Food-Verified Wikipedia Summary API (TR & EN - rejects non-food articles)
 * Tier 3: Dish-matched curated Unsplash food photography fallback
 */
export async function resolveRecipeImageAsync(recipe) {
  if (!recipe) return null;

  const queries = Array.from(
    new Set(
      [
        recipe.imageSearchQuery,
        cleanDishSearchTerm(recipe.title),
        recipe.title,
      ]
        .map((q) => (q || '').trim())
        .filter((q) => q.length >= 2)
    )
  );

  for (const q of queries) {
    // 1. TheMealDB (studio food photography)
    const mealDbImg = await searchTheMealDbImage(q);
    if (mealDbImg) return mealDbImg;

    // 2. Food-Verified Wikipedia (TR & EN exact dish articles)
    const wikiTr = await searchFoodVerifiedWikipedia(q, 'tr');
    if (wikiTr) return wikiTr;

    const wikiEn = await searchFoodVerifiedWikipedia(q, 'en');
    if (wikiEn) return wikiEn;
  }

  // 3. Dish-matched curated Unsplash culinary photo (guaranteed appetizing & relevant)
  return selectCuratedFoodImage(recipe.title, recipe.imageSearchQuery, recipe.category);
}

/**
 * Collects real candidate food images (with titles & URLs) from TheMealDB, Wikipedia,
 * and Wikimedia Commons, then asks Gemini 3.8 Flash (with fallback) to select the
 * single most relevant and appetizing image for the exact recipe.
 */
export async function findBestRecipeImageWithGeminiAsync(recipe) {
  if (!recipe || !recipe.title) return null;

  const queries = Array.from(
    new Set(
      [
        recipe.imageSearchQuery,
        cleanDishSearchTerm(recipe.title),
        recipe.title,
      ]
        .map((q) => (q || '').trim())
        .filter((q) => q.length >= 2)
    )
  );

  // Step 1: Gather real live candidate images from multiple internet sources in parallel
  const candidates = [];
  const seenUrls = new Set();

  const addCandidate = (title, url, source) => {
    if (!url || !url.startsWith('http') || seenUrls.has(url)) return;
    if (/\.svg($|\?)/i.test(url) || /flag|map|logo|icon|coat_of_arms|diagram|portrait/i.test(url)) return;
    seenUrls.add(url);
    candidates.push({ title: String(title || '').slice(0, 120), url, source });
  };

  await Promise.all(
    queries.slice(0, 2).map(async (q) => {
      // A. TheMealDB candidates
      const mealData = await fetchJsonWithTimeout(
        `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`,
        3500
      );
      (mealData?.meals || []).slice(0, 3).forEach((m) => {
        if (m.strMealThumb) addCandidate(`${m.strMeal} (${m.strArea || ''} ${m.strCategory || ''})`, m.strMealThumb, 'TheMealDB');
      });

      // B. Food-Verified Wikipedia TR & EN
      for (const lang of ['tr', 'en']) {
        const wikiImg = await searchFoodVerifiedWikipedia(q, lang);
        if (wikiImg) addCandidate(`${q} (Wikipedia ${lang.toUpperCase()})`, wikiImg, `Wikipedia-${lang}`);
      }

      // C. Wikimedia Commons candidates (for Gemini 3.8 to filter & pick the best real photo)
      const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        q
      )}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json&origin=*`;
      const commonsData = await fetchJsonWithTimeout(commonsUrl, 4000);
      const pages = Object.values(commonsData?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
      for (const p of pages) {
        const info = p?.imageinfo?.[0];
        if (!info) continue;
        const mime = (info.mime || '').toLowerCase();
        if (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp') {
          addCandidate((p.title || '').replace(/^File:/i, ''), info.thumburl || info.url, 'Wikimedia');
        }
      }
    })
  );

  // If no candidates found online, fall back to curated dish-matched photo
  if (candidates.length === 0) {
    return selectCuratedFoodImage(recipe.title, recipe.imageSearchQuery, recipe.category);
  }

  // Step 2: Ask Gemini 3.8 Flash (with resilient fallback) to pick the single most relevant photo
  const activeKey = (process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
  if (activeKey && activeKey !== 'YOUR_GEMINI_API_KEY') {
    const selectorModels = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite'];
    const candidateListText = candidates
      .slice(0, 10)
      .map((c, idx) => `[${idx}] (${c.source}) ${c.title}`)
      .join('\n');

    const prompt = `You are a culinary photo editor. Pick the SINGLE most accurate, appetizing food photograph for this recipe:
Recipe Title: "${recipe.title}"
Cuisine: "${recipe.cuisine || 'International'}"
Category: "${recipe.category || 'Main Dish'}"

Candidate internet images:
${candidateListText}

Return ONLY a valid JSON object: { "bestIndex": <number from 0 to ${Math.min(candidates.length, 10) - 1}, or -1 if NONE of the candidates depict this dish> }`;

    const requestBody = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        response_mime_type: 'application/json',
        temperature: 0.1,
        maxOutputTokens: 128,
      },
    };

    for (const model of selectorModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        activeKey
      )}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
          const parsed = JSON.parse(cleaned);
          const idx = Number(parsed?.bestIndex);
          if (Number.isInteger(idx) && idx >= 0 && idx < candidates.length) {
            return candidates[idx].url;
          }
          if (idx === -1) {
            return selectCuratedFoodImage(recipe.title, recipe.imageSearchQuery, recipe.category);
          }
          break;
        }
        if (res.status !== 404 && res.status !== 503) break;
      } catch (_) {
        clearTimeout(timer);
      }
    }
  }

  // Fallback to first verified candidate or curated dish photo
  return candidates[0]?.url || selectCuratedFoodImage(recipe.title, recipe.imageSearchQuery, recipe.category);
}

// AI Sous-Chef Chat Service for RecipEase
// Powered by Google Gemini 2.5 Flash (via EXPO_PUBLIC_GEMINI_API_KEY)
// Provides interactive conversational culinary guidance, personalized meal planning,
// ingredient-based recipe creation, and structured recipe generation.

export const CHEF_QUICK_PROMPTS = [
  {
    id: 'pantry_cook',
    label: '🍳 What can I cook with my ingredients?',
    prompt: 'What delicious meal can I cook with common pantry ingredients like eggs, tomatoes, onions, and cheese?',
  },
  {
    id: 'halal_dinner',
    label: '🌙 Plan a Halal dinner for 5 guests',
    prompt: 'Plan an authentic, flavorful Halal dinner feast for 5 guests with a main dish and side suggestions.',
  },
  {
    id: 'no_oven_dessert',
    label: '🍰 No-oven quick dessert',
    prompt: 'Suggest a decadent, quick dessert that requires no oven and takes under 20 minutes to prepare.',
  },
  {
    id: 'high_protein',
    label: '💪 15-min high protein dinner',
    prompt: 'Give me a quick 15-minute high protein dinner recipe that is healthy and easy to clean up.',
  },
  {
    id: 'egg_substitute',
    label: '🥚 Egg substitutes in baking',
    prompt: 'What are the best 1-to-1 substitutes for eggs when baking cakes, pancakes, or cookies?',
  },
];

// Curated high-resolution Unsplash culinary photography for generated recipes
const CHEF_FOOD_IMAGES = {
  pasta: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281699?auto=format&fit=crop&w=800&q=80',
  beef: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
  chicken: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
  dessert: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=800&q=80',
  halva: 'https://images.unsplash.com/photo-1579372786545-d24232daf58c?auto=format&fit=crop&w=800&q=80',
  breakfast: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80',
  soup: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
  asian: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
  default: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
};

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

  // Determine appropriate appetizing photo
  let image = rawRecipe.image;
  if (!image || typeof image !== 'string' || !image.startsWith('http')) {
    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes('pasta') || lowerTitle.includes('noodle')) image = CHEF_FOOD_IMAGES.pasta;
    else if (lowerTitle.includes('beef') || lowerTitle.includes('steak') || lowerTitle.includes('kıyma')) image = CHEF_FOOD_IMAGES.beef;
    else if (lowerTitle.includes('chicken') || lowerTitle.includes('tavuk')) image = CHEF_FOOD_IMAGES.chicken;
    else if (lowerTitle.includes('salad') || lowerTitle.includes('bowl')) image = CHEF_FOOD_IMAGES.salad;
    else if (lowerTitle.includes('dessert') || lowerTitle.includes('cake') || lowerTitle.includes('chocolate') || lowerTitle.includes('tatlı')) image = CHEF_FOOD_IMAGES.dessert;
    else if (lowerTitle.includes('halva') || lowerTitle.includes('helva')) image = CHEF_FOOD_IMAGES.halva;
    else if (lowerTitle.includes('egg') || lowerTitle.includes('menemen') || lowerTitle.includes('omlet') || lowerTitle.includes('pancake')) image = CHEF_FOOD_IMAGES.breakfast;
    else if (lowerTitle.includes('soup') || lowerTitle.includes('çorba')) image = CHEF_FOOD_IMAGES.soup;
    else if (lowerTitle.includes('rice') || lowerTitle.includes('pilaf') || lowerTitle.includes('curry')) image = CHEF_FOOD_IMAGES.asian;
    else image = CHEF_FOOD_IMAGES.default;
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
Your mission is to inspire users, answer cooking techniques, provide smart ingredient substitutions, plan tailored meals, and invent delicious recipes.

USER PROFILE & PREFERENCES:
- Language: ${language} (You MUST respond in this exact language naturally and fluently).
- Measurement System: ${measurementSystem} (Use ONLY ${unitStr} for all amounts, measurements, and temperatures).
- Dietary Preferences / Restrictions: [${dietaryStr}]. (Strictly respect these. Never include or recommend ingredients that conflict with these preferences).

HOW YOU MUST FORMAT YOUR RESPONSES:
1. Provide a warm, witty, professional culinary response explaining your thoughts, flavor profile notes, chef techniques, and advice.
2. WHENEVER you suggest a specific recipe or dish to prepare, you MUST also output the complete structured recipe in a JSON code block with the tag \`\`\`recipe-json:
\`\`\`recipe-json
{
  "title": "Recipe Title",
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
3. Keep the recipe JSON clean and valid. Do not wrap the JSON inside other text within the \`\`\`recipe-json block.
4. If the user asks a general culinary question without asking for a recipe, answer conversationally without the recipe JSON.`;
}

/**
 * Parses Gemini response text to extract conversational narrative and any embedded structured recipe JSONs.
 */
export function parseSousChefResponse(responseText) {
  let cleanedText = responseText || '';
  const recipes = [];

  // 1. Look for ```recipe-json ... ``` or ```json ... ``` blocks
  const recipeRegex = /```(?:recipe-json|json)?\s*(\{[\s\S]*?\})\s*```/g;
  let match;

  while ((match = recipeRegex.exec(responseText)) !== null) {
    try {
      const jsonStr = match[1];
      const parsed = JSON.parse(jsonStr);
      // Verify it has recipe-like keys
      if (parsed && (parsed.title || parsed.ingredients || parsed.steps)) {
        recipes.push(normalizeChefRecipe(parsed));
      }
    } catch (e) {
      console.warn('Could not parse embedded recipe JSON from Gemini:', e);
    }
  }

  // Remove the JSON code block from the user-facing text so chat bubbles stay clean and conversational
  cleanedText = cleanedText.replace(/```(?:recipe-json|json)?\s*\{[\s\S]*?\}\s*```/g, '').trim();

  // 2. Fallback: If no fenced block was captured, search for raw JSON containing recipe fields
  if (recipes.length === 0) {
    const rawJsonRegex = /\{[\s\S]*?"title"[\s\S]*?"ingredients"[\s\S]*?\}/g;
    let rawMatch;
    while ((rawMatch = rawJsonRegex.exec(responseText)) !== null) {
      try {
        const parsed = JSON.parse(rawMatch[0]);
        if (parsed && (parsed.title || parsed.ingredients || parsed.steps)) {
          recipes.push(normalizeChefRecipe(parsed));
          cleanedText = cleanedText.replace(rawMatch[0], '').trim();
        }
      } catch (_) {}
    }
  }

  // If text is empty because the entire response was JSON
  if (!cleanedText && recipes.length > 0) {
    cleanedText = `I have crafted a custom recipe for you: **${recipes[0].title}**! Check out the recipe card below and tap "Save to Recipes" or "Start Cooking" when you are ready.`;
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

  // 2. Official Gemini 2.5 Flash REST endpoint
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    activeKey
  )}`;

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
      maxOutputTokens: 2048,
    },
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000); // 25s timeout

  let response;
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
    if (fetchErr.name === 'AbortError') {
      throw new Error('Gemini API request timed out after 25 seconds. Please check your internet connection.');
    }
    throw new Error(`Network error connecting to Gemini API: ${fetchErr.message}`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errBody = await response.text();
    let detailedMsg = '';
    try {
      const parsedJson = JSON.parse(errBody);
      detailedMsg = parsedJson?.error?.message || errBody;
    } catch (_) {
      detailedMsg = errBody;
    }
    throw new Error(`Gemini API Error [${response.status}]: ${detailedMsg}`);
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
  return {
    replyText: parsed.replyText,
    recipes: parsed.recipes,
    rawText: rawModelText,
  };
}

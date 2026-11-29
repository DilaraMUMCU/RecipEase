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
function parseSousChefResponse(responseText) {
  let cleanedText = responseText || '';
  const recipes = [];

  // Look for ```recipe-json ... ``` or ```json ... ``` blocks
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
 * Intelligent localized fallback generator when offline or no API key is set.
 */
function generateFallbackChefResponse(prompt, { language = 'English', measurementSystem = 'Metric', dietaryPreferences = [] }) {
  const lower = (prompt || '').toLowerCase();
  const isTurkish = language?.toLowerCase().startsWith('tr') || lower.includes('nasıl') || lower.includes('tarif') || lower.includes('yemek');
  const isImperial = measurementSystem === 'Imperial';

  // Scenario 1: Halal dinner for guests
  if (lower.includes('halal') || lower.includes('guest') || lower.includes('misafir')) {
    const recipe = normalizeChefRecipe({
      title: isTurkish ? "Saray Usulü Hünkar Beğendi & Pilav" : "Sultan's Beef Tenderloin over Roasted Eggplant Puree",
      description: isTurkish
        ? "Közlenmiş patlıcanlı kadifemsi beğendi yatağında lokum gibi pişen kuşbaşı dana eti."
        : "Melt-in-your-mouth slow-simmered tender beef served over smoky roasted eggplant béchamel puree.",
      category: 'Turkish',
      cuisine: 'Turkish',
      prepTime: '20 min',
      cookTime: '45 min',
      totalTime: '65 min',
      servings: 5,
      calories: 520,
      tags: { dietary: ['Halal'], equipment: ['One-Pot'] },
      ingredients: [
        { name: isTurkish ? 'Kuşbaşı Dana Eti' : 'Beef Tenderloin / Stew Meat', amount: isImperial ? 24 : 750, unit: isImperial ? 'oz' : 'g', substitute: 'Chicken breast' },
        { name: isTurkish ? 'Patlıcan (Közlenmiş)' : 'Roasted Eggplants', amount: 4, unit: 'pcs', substitute: 'Zucchini' },
        { name: isTurkish ? 'Tereyağı' : 'Butter', amount: isImperial ? 2 : 50, unit: isImperial ? 'tbsp' : 'g', substitute: 'Olive oil' },
        { name: isTurkish ? 'Süt' : 'Whole Milk', amount: isImperial ? 1.5 : 350, unit: isImperial ? 'cups' : 'ml', substitute: 'Oat milk' },
        { name: isTurkish ? 'Kaşar Peyniri' : 'Aged Cheddar or Kasseri Cheese', amount: isImperial ? 4 : 100, unit: isImperial ? 'oz' : 'g', substitute: 'Parmesan' },
        { name: isTurkish ? 'Domates Salçası' : 'Tomato Paste', amount: 2, unit: 'tbsp', substitute: 'Crushed tomatoes' },
        { name: isTurkish ? 'Sarımsak & Soğan' : 'Garlic & Onion', amount: 2, unit: 'pcs', substitute: 'Shallots' },
      ],
      steps: [
        isTurkish ? 'Eti tencereye alın, suyunu salıp çekene kadar kısık ateşte pişirin.' : 'Sear diced beef in olive oil over medium-high heat until nicely browned and tender.',
        isTurkish ? 'Tereyağ, soğan ve sarımsağı ekleyip pembeleşinceye kadar soteleyin. Salçayı ekleyip sıcak suyla 25 dk pişirin.' : 'Add butter, finely chopped onion, garlic, and tomato paste. Simmer with broth for 25 minutes.',
        isTurkish ? 'Ayrı bir tavada tereyağ ve unu kavurun. Közlenmiş patlıcanları ve yavaşça sütü ekleyip pürüzsüz kıvama getirin. Kaşarı ekleyin.' : 'Make a quick roux with butter and flour, whisk in warm milk and smoked eggplant mash until velvety, then melt in the grated cheese.',
        isTurkish ? 'Servis tabağının tabanına sıcak beğendiyi yayın, üzerine etleri koyarak sıcak servis yapın.' : 'Spread warm eggplant purée onto serving plates and crown with the succulent stewed beef.'
      ],
    }, { servings: 5 });

    return {
      replyText: isTurkish
        ? `5 kişilik harika bir Halal ziyafet menüsü hazırladım! Osmanlı saray mutfağının efsanesi **Hünkar Beğendi**, hem çok şık hem de misafirlerinizi büyüleyecek lezzette. Yanına tane tane pirinç pilavı ve taze mevsim salatası ekleyerek eksiksiz bir akşam yemeği sunabilirsiniz.`
        : `I have crafted the ultimate Halal dinner centerpiece for your 5 guests: **Sultan's Beef over Smoky Eggplant Purée (Hünkar Beğendi)**! It feels wonderfully lavish, pairs beautifully with fluffy saffron pilaf, and can be prepped ahead effortlessly.`,
      recipes: [recipe],
    };
  }

  // Scenario 2: No-oven quick dessert
  if (lower.includes('dessert') || lower.includes('no-oven') || lower.includes('tatlı') || lower.includes('fırınsız')) {
    const recipe = normalizeChefRecipe({
      title: isTurkish ? "Kadife Dokulu Fırınsız Çikolatalı Mus" : "Velvet 15-Minute No-Oven Dark Chocolate Pot",
      description: isTurkish
        ? "Fırın gerektirmeyen, sadece 4 malzemeyle hazırlanan ipeksi kıvamda zengin çikolatalı tatlı."
        : "A luscious, restaurant-quality chocolate mousse requiring zero baking and ready in just 15 minutes.",
      category: 'Dessert',
      cuisine: 'International',
      prepTime: '15 min',
      cookTime: '0 min',
      totalTime: '15 min',
      servings: 4,
      calories: 280,
      tags: { dietary: ['Vegetarian', 'Halal', 'Gluten-Free'], equipment: ['No-Oven', 'No-Cook', 'One-Pot'] },
      ingredients: [
        { name: isTurkish ? 'Bitter Çikolata (%70)' : 'Dark Chocolate (70%)', amount: isImperial ? 7 : 200, unit: isImperial ? 'oz' : 'g', substitute: 'Semi-sweet chocolate' },
        { name: isTurkish ? 'Süt Kreması' : 'Heavy Cream', amount: isImperial ? 1 : 250, unit: isImperial ? 'cups' : 'ml', substitute: 'Coconut cream' },
        { name: isTurkish ? 'Vanilya Özütü' : 'Pure Vanilla Extract', amount: 1, unit: 'tsp', substitute: 'Almond extract' },
        { name: isTurkish ? 'Deniz Tuzu' : 'Flaky Sea Salt', amount: 0.25, unit: 'tsp', substitute: 'Table salt' },
        { name: isTurkish ? 'Taze Çilek veya Nane' : 'Fresh Berries or Mint', amount: 4, unit: 'sprigs', substitute: 'Crushed pistachios' },
      ],
      steps: [
        isTurkish ? 'Çikolatayı ince parçalara doğrayın ve ısıya dayanıklı bir kaba alın.' : 'Chop dark chocolate finely and transfer to a heatproof mixing bowl.',
        isTurkish ? 'Kremayı ocakta kaynama noktasına gelene kadar ısıtın (kaynatmayın).' : 'Gently heat cream in a saucepan until steam rises (do not let it boil).',
        isTurkish ? 'Sıcak kremayı çikolatanın üzerine dökün, 1 dakika bekletip pürüzsüzleşene dek çırpın.' : 'Pour the hot cream over chopped chocolate, let sit for 60 seconds, then whisk gently until glossy and silk-smooth.',
        isTurkish ? 'Kadehlere paylaştırıp 15 dakika dolapta soğutun. Taze meyvelerle servis yapın.' : 'Pour into ramekins, chill for 15 minutes, and garnish with fresh raspberries and a pinch of flaky salt.'
      ],
    }, { servings: 4 });

    return {
      replyText: isTurkish
        ? `Fırınsız tatlı arayışınız için tam 15 dakikada hazırlayabileceğiniz **Kadife Dokulu Çikolatalı Mus** hazırladım! Ağızda eriyen kıvamı ve yoğun çikolata lezzetiyle hem pratik hem de gurme bir tatlı.`
        : `Here is a rapid, no-bake miracle: **Velvet Dark Chocolate Pot de Crème**! It takes only 15 minutes, requires no oven whatsoever, and delivers decadent French bistro decadence with four simple ingredients.`,
      recipes: [recipe],
    };
  }

  // Scenario 3: Pantry ingredients (eggs, tomatoes, onion, etc.)
  if (lower.includes('ingredient') || lower.includes('cook with') || lower.includes('pantry') || lower.includes('malzeme') || lower.includes('dolap')) {
    const recipe = normalizeChefRecipe({
      title: isTurkish ? "Tava Menemeni & Taze Ekmek" : "Mediterranean Rustic Skillet Shakshuka",
      description: isTurkish
        ? "Domates, biber, soğan ve sarımsakla ağır ateşte pişen, taze yumurtalarla zenginleştirilmiş nefis menemen."
        : "A vibrant, aromatic skillet of poached eggs nestled in a spiced, slow-simmered tomato and pepper sauce.",
      category: 'Main Dish',
      cuisine: 'Mediterranean',
      prepTime: '10 min',
      cookTime: '15 min',
      totalTime: '25 min',
      servings: 3,
      calories: 320,
      tags: { dietary: ['Vegetarian', 'Halal', 'Gluten-Free'], equipment: ['One-Pot', 'No-Oven'] },
      ingredients: [
        { name: isTurkish ? 'Yumurta' : 'Fresh Farm Eggs', amount: 4, unit: 'pcs', substitute: 'Tofu scramble' },
        { name: isTurkish ? 'Domates (Küp Doğranmış)' : 'Ripe Tomatoes (Diced)', amount: 3, unit: 'pcs', substitute: 'Canned crushed tomatoes' },
        { name: isTurkish ? 'Yeşil Biber' : 'Bell Pepper or Green Chili', amount: 2, unit: 'pcs', substitute: 'Poblano or jalapeño' },
        { name: isTurkish ? 'Zeytinyağı veya Tereyağı' : 'Olive Oil or Butter', amount: 2, unit: 'tbsp', substitute: 'Avocado oil' },
        { name: isTurkish ? 'Beyaz Peynir veya Feta' : 'Feta or Goat Cheese', amount: isImperial ? 3 : 75, unit: isImperial ? 'oz' : 'g', substitute: 'Cheddar' },
        { name: isTurkish ? 'Tuz & Karabiber & Pul Biber' : 'Salt, Black Pepper & Paprika', amount: 1, unit: 'tsp', substitute: 'Oregano' },
      ],
      steps: [
        isTurkish ? 'Zeytinyağını tavada ısıtın, doğranmış biberleri ekleyip 3-4 dakika soteleyin.' : 'Warm olive oil in a wide skillet and sauté peppers until sweet and softened.',
        isTurkish ? 'Küp doğranmış domatesleri ve baharatları ekleyin. Domatesler suyunu çekene kadar pişirin.' : 'Stir in chopped tomatoes, garlic, paprika, and a pinch of salt. Simmer 8 minutes until rich and jammy.',
        isTurkish ? 'Tavada yuvalar açıp yumurtaları kırın. Kapağını kapatıp sarıları akışkan kalacak şekilde 4-5 dk pişirin.' : 'Make small indentations in the sauce and crack each egg into a well. Cover and gently poach for 4-5 minutes.',
        isTurkish ? 'Üzerine ufalanmış peynir serpiştirip sıcak servis yapın.' : 'Scatter crumbled feta, fresh parsley, and warm crusty bread on the side.'
      ],
    }, { servings: 3 });

    return {
      replyText: isTurkish
        ? `Elinizdeki malzemelerle harikalar yaratabiliriz! Tavadaki domates, biber ve yumurtayı bir araya getiren efsane bir **Tava Menemeni** hazırladım. Tek tavada 20 dakikada hazır ve ekstra bulaşık çıkarmıyor!`
        : `With those classic kitchen staples, you have everything needed for a show-stopping **Mediterranean Skillet Shakshuka**! It is a complete high-protein one-pan meal that comes together in under 25 minutes.`,
      recipes: [recipe],
    };
  }

  // Default General Advice
  return {
    replyText: isTurkish
      ? `Merhaba! Ben RecipEase Yapay Zeka Şefiniz Remy. 👨‍🍳\n\nMutfakla ilgili her türlü sorunuzda buradayım! Dolabınızdaki malzemelerle tarif üretmemi isteyebilir, özel diyetlere uygun menüler planlatabilir (Vegan, Halal, Glütensiz vb.) veya yemek teknikleri hakkında ipuçları alabilirsiniz. Neler pişirmek istersiniz?`
      : `Hello! I am Chef Remy, your RecipEase AI Sous-Chef. 👨‍🍳\n\nI am here to help you craft irresistible dishes, suggest ingredient substitutions, build customized meal plans tailored to your ${dietaryPreferences.join(', ') || 'dietary'} goals, or turn whatever is in your fridge into dinner. What would you like to cook today?`,
    recipes: [],
  };
}

/**
 * Main AI Sous-Chef Chat function.
 * Connects directly to Google Gemini 2.5 Flash REST API with multi-turn conversation support,
 * streaming user profile constraints, and structured recipe parsing.
 */
export async function sendSousChefMessageAsync({
  messages = [],
  userProfile = {},
  measurementSystem = 'Metric',
  dietaryPreferences = [],
  apiKey = null,
}) {
  const activeKey = apiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  const latestMessage = messages[messages.length - 1];
  const userPrompt = latestMessage ? latestMessage.text : '';

  // If no Gemini API key configured, use intelligent localized fallback
  if (!activeKey || activeKey.trim() === '' || activeKey === 'YOUR_GEMINI_API_KEY') {
    // Artificial small delay for realistic typing feel
    await new Promise((r) => setTimeout(r, 900));
    const fallback = generateFallbackChefResponse(userPrompt, {
      language: userProfile?.language || 'English',
      measurementSystem,
      dietaryPreferences,
    });
    return {
      ...fallback,
      isFallback: true,
      notice: 'Running in offline simulation mode. Add EXPO_PUBLIC_GEMINI_API_KEY in .env for live Gemini 2.5 Flash.',
    };
  }

  // Prepare Gemini 2.5 Flash REST API payload
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    activeKey.trim()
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
  // (Filter out internal metadata, only keep user and assistant turns)
  const contents = messages.slice(-10).map((msg) => ({
    role: msg.sender === 'user' ? 'user' : 'model',
    parts: [{ text: msg.text || '' }],
  }));

  const requestBody = {
    contents,
    systemInstruction,
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      maxOutputTokens: 2048,
    },
  };

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15-second timeout

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errBody = await response.text();
      console.warn(`Gemini API error [${response.status}]:`, errBody);
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = await response.json();
    const rawModelText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    if (!rawModelText) {
      throw new Error('Empty response received from Gemini.');
    }

    const parsed = parseSousChefResponse(rawModelText);
    return {
      replyText: parsed.replyText,
      recipes: parsed.recipes,
      isFallback: false,
    };
  } catch (error) {
    console.warn('Gemini Sous-Chef request failed, falling back:', error.message);
    const fallback = generateFallbackChefResponse(userPrompt, {
      language: userProfile?.language || 'English',
      measurementSystem,
      dietaryPreferences,
    });
    return {
      ...fallback,
      isFallback: true,
      errorNotice: error.message,
    };
  }
}

import React, { createContext, useContext, useState, useMemo, useRef, useEffect } from 'react';
import { RECIPES } from '../data/recipes';
import {
  searchMealsFromApi,
  fetchRandomMealFromApi,
  fetchPopularMealsFromApi,
  loadMoreMealsFromApi,
  importRecipeFromWebUrl,
  INITIAL_API_RECIPES,
} from '../services/recipeApiService';
import {
  initDatabaseAsync,
  seedInitialRecipesIfEmptyAsync,
  getAllRecipesAsync,
  insertOrUpdateRecipeAsync,
  deleteRecipeAsync,
  getFavoritesAsync,
  toggleFavoriteDbAsync,
} from '../database/recipeDb';

const RecipeContext = createContext();

export function RecipeProvider({ children }) {
  // Live API Fetched Recipes State (pre-populated with diverse authentic TheMealDB recipes)
  const [apiRecipes, setApiRecipes] = useState(INITIAL_API_RECIPES);
  const [isApiLoading, setIsApiLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [apiStatusMessage, setApiStatusMessage] = useState('');
  const loadMoreIndexRef = useRef(0);

  // Universal Web Imported Recipes State
  const [importedRecipes, setImportedRecipes] = useState([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importStatusMessage, setImportStatusMessage] = useState('');

  // Persistent SQLite Database State
  const [dbRecipes, setDbRecipes] = useState([]);
  const [isDbReady, setIsDbReady] = useState(false);

  // Initialize SQLite database on app launch, seed with built-in recipes if empty,
  // and load persisted recipes and favorites directly into memory.
  useEffect(() => {
    let isMounted = true;

    async function bootstrapDatabase() {
      try {
        await initDatabaseAsync();

        // Seed initial local & curated API recipes if database is empty
        const initialSeed = [...RECIPES, ...INITIAL_API_RECIPES];
        await seedInitialRecipesIfEmptyAsync(initialSeed, ['1', '3']);

        // Load stored recipes and favorites from SQLite
        let storedRecipes = await getAllRecipesAsync();
        const storedFavorites = await getFavoritesAsync();

        // Cleanup unwanted test web-imported recipes (viral puding kek & kimchi stew)
        const cleanupRegex = /viral.*puding.*kek|viral.*pudding.*cake|kimchi.*stew|김치찌개/i;
        if (storedRecipes && storedRecipes.length > 0) {
          const toRemove = storedRecipes.filter(
            (r) =>
              (r.isImportedRecipe || String(r.id).startsWith('imported-')) &&
              cleanupRegex.test(r.title || '')
          );
          for (const rem of toRemove) {
            await deleteRecipeAsync(rem.id);
          }
          if (toRemove.length > 0) {
            const removedIds = new Set(toRemove.map((r) => r.id));
            storedRecipes = storedRecipes.filter((r) => !removedIds.has(r.id));
          }
        }

        if (isMounted) {
          if (storedRecipes && storedRecipes.length > 0) {
            setDbRecipes(storedRecipes);
          }
          if (storedFavorites && storedFavorites.length > 0) {
            setFavorites(storedFavorites);
          }
          setIsDbReady(true);
        }
      } catch (err) {
        console.warn('RecipeContext SQLite bootstrap notice:', err);
        if (isMounted) setIsDbReady(true);
      }
    }

    bootstrapDatabase();
    return () => {
      isMounted = false;
    };
  }, []);

  // Favorites State
  const [favorites, setFavorites] = useState(['1', '3']); // initial sample favorites for demo

  // Measurement System: 'Metric' (g, ml, kg) or 'Imperial' (oz, lbs, cups)
  const [measurementSystem, setMeasurementSystem] = useState('Metric');

  // User Profile Data (matching PDF slide 5)
  const [userProfile, setUserProfile] = useState({
    name: 'Sarah Martinez',
    email: 'sarah.martinez@email.com',
    language: 'English',
  });

  // Dietary Preferences State (Vegetarian, Vegan, Gluten-Free, Dairy-Free, Low-Carb, Halal, Nut-Free)
  const [dietaryPreferences, setDietaryPreferences] = useState(['Vegetarian']);

  // Multi-dimensional Tag Filters State (Dietary & Equipment multi-select with AND logic)
  const [selectedTags, setSelectedTags] = useState([]);

  const toggleTagFilter = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const clearTagFilters = () => {
    setSelectedTags([]);
  };

  const isTagSelected = (tag) => selectedTags.includes(tag);

  // Helper: Evaluates whether a recipe satisfies EVERY selected tag (AND logic)
  const recipeMatchesTags = (recipe, tagsToCheck = selectedTags) => {
    if (!tagsToCheck || tagsToCheck.length === 0) return true;

    const dietaryTags = recipe.tags?.dietary || recipe.dietary || [];
    const equipmentTags = recipe.tags?.equipment || [];
    const allTags = [...dietaryTags, ...equipmentTags].map((t) =>
      (t || '').toString().toLowerCase().trim()
    );

    return tagsToCheck.every((filterTag) => {
      const target = (filterTag || '').toString().toLowerCase().trim();
      return allTags.some((tag) => tag === target || tag.includes(target) || target.includes(tag));
    });
  };

  const toggleDietaryPreference = (pref) => {
    setDietaryPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  };

  // Toggle favorite status with immediate SQLite persistence
  const toggleFavorite = (recipeId) => {
    const idStr = String(recipeId);
    setFavorites((prev) => {
      const exists = prev.includes(idStr);
      const updated = exists ? prev.filter((id) => id !== idStr) : [...prev, idStr];
      // Persist to SQLite immediately
      toggleFavoriteDbAsync(idStr).catch((err) =>
        console.warn('SQLite toggleFavorite notice:', err)
      );
      return updated;
    });
  };

  const isFavorite = (recipeId) => favorites.includes(recipeId);

  // Universal Recipe Localization & Scaling Helper
  // Converts between Imperial and Metric, then scales by portion ratio
  const formatIngredientAmount = (ingredient, servings, baseServings) => {
    if (!ingredient || ingredient.amount === undefined || ingredient.amount === null) {
      return { amount: '', unit: ingredient?.unit || '' };
    }

    const ratio = servings / (baseServings || 4);
    let amount = ingredient.amount * ratio;
    let unit = ingredient.unit || '';

    // Unit conversion if needed
    if (measurementSystem === 'Imperial') {
      if (unit.toLowerCase() === 'g') {
        const oz = amount / 28.35;
        if (oz >= 16) {
          amount = oz / 16;
          unit = 'lbs';
        } else {
          amount = oz;
          unit = 'oz';
        }
      } else if (unit.toLowerCase() === 'ml') {
        amount = amount / 240;
        unit = 'cups';
      } else if (unit.toLowerCase() === 'kg') {
        amount = amount * 2.205;
        unit = 'lbs';
      }
    } else if (measurementSystem === 'Metric') {
      if (unit.toLowerCase().includes('cup') && !unit.toLowerCase().includes('kg')) {
        // approximate standard cup volume (240ml / ~125g flour or sugar)
        amount = amount * 200;
        unit = 'g';
      }
    }

    // Format fraction representation for readability
    if (Number.isInteger(amount)) {
      return { amount: amount.toString(), unit };
    }

    const rounded = Math.round(amount * 100) / 100;
    const whole = Math.floor(rounded);
    const fraction = rounded - whole;

    let fracStr = '';
    if (Math.abs(fraction - 0.25) < 0.04) fracStr = '1/4';
    else if (Math.abs(fraction - 0.33) < 0.05) fracStr = '1/3';
    else if (Math.abs(fraction - 0.5) < 0.04) fracStr = '1/2';
    else if (Math.abs(fraction - 0.66) < 0.05) fracStr = '2/3';
    else if (Math.abs(fraction - 0.75) < 0.04) fracStr = '3/4';

    if (fracStr) {
      return { amount: whole > 0 ? `${whole} ${fracStr}` : fracStr, unit };
    }

    return {
      amount: rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1).replace(/\.0$/, ''),
      unit,
    };
  };

  // ========================================================
  // TheMealDB Online API Methods
  // ========================================================

  // Fetch online recipes by keyword or title
  const searchApiRecipes = async (query) => {
    if (!query || !query.trim()) return [];
    setIsApiLoading(true);
    setApiError(null);
    setApiStatusMessage(`Searching TheMealDB for "${query.trim()}"...`);
    try {
      const results = await searchMealsFromApi(query);
      if (results.length > 0) {
        setApiRecipes((prev) => {
          const map = new Map();
          prev.forEach((r) => map.set(r.id, r));
          results.forEach((r) => map.set(r.id, r));
          return Array.from(map.values());
        });
        setApiStatusMessage(`Found ${results.length} recipes from TheMealDB!`);
      } else {
        setApiStatusMessage(`No online recipes found for "${query.trim()}".`);
      }
      return results;
    } catch (err) {
      setApiError(err.message);
      setApiStatusMessage('Could not reach TheMealDB API. Check your connection.');
      return [];
    } finally {
      setIsApiLoading(false);
    }
  };

  // Fetch a surprise random recipe from TheMealDB
  const fetchRandomRecipe = async () => {
    setIsApiLoading(true);
    setApiError(null);
    setApiStatusMessage('Fetching surprise recipe from TheMealDB...');
    try {
      const meal = await fetchRandomMealFromApi();
      if (meal) {
        setApiRecipes((prev) => {
          const exists = prev.some((r) => r.id === meal.id);
          return exists ? prev : [meal, ...prev];
        });
        setApiStatusMessage(`Added "${meal.title}" to recipes!`);
        return meal;
      }
      return null;
    } catch (err) {
      setApiError(err.message);
      setApiStatusMessage('Failed to fetch random recipe.');
      return null;
    } finally {
      setIsApiLoading(false);
    }
  };

  // Fetch curated popular recipes from TheMealDB
  const fetchPopularApiRecipes = async () => {
    setIsApiLoading(true);
    setApiError(null);
    setApiStatusMessage('Fetching popular international recipes from TheMealDB...');
    try {
      const popular = await fetchPopularMealsFromApi();
      if (popular.length > 0) {
        setApiRecipes((prev) => {
          const map = new Map();
          prev.forEach((r) => map.set(r.id, r));
          popular.forEach((r) => map.set(r.id, r));
          return Array.from(map.values());
        });
        setApiStatusMessage(`Loaded ${popular.length} recipes from TheMealDB!`);
      }
      return popular;
    } catch (err) {
      setApiError(err.message);
      return [];
    } finally {
      setIsApiLoading(false);
    }
  };

  // Load more recipes from TheMealDB when user taps "Daha Fazla Tarif Yükle"
  const loadMoreApiRecipes = async () => {
    setIsApiLoading(true);
    setApiError(null);
    setApiStatusMessage('Loading more recipes from TheMealDB...');
    try {
      const newMeals = await loadMoreMealsFromApi(loadMoreIndexRef.current);
      loadMoreIndexRef.current += 1;
      if (newMeals && newMeals.length > 0) {
        setApiRecipes((prev) => {
          const map = new Map();
          prev.forEach((r) => map.set(r.id, r));
          newMeals.forEach((r) => map.set(r.id, r));
          return Array.from(map.values());
        });
        setApiStatusMessage(`Loaded ${newMeals.length} more recipes!`);
        return newMeals;
      } else {
        const randomMeal = await fetchRandomMealFromApi();
        if (randomMeal) {
          setApiRecipes((prev) => {
            const map = new Map();
            prev.forEach((r) => map.set(r.id, r));
            map.set(randomMeal.id, randomMeal);
            return Array.from(map.values());
          });
        }
      }
    } catch (err) {
      console.warn('loadMoreApiRecipes error:', err);
    } finally {
      setIsApiLoading(false);
    }
  };

  // Universal URL / Recipe Importer (Schema.org/Recipe JSON-LD + Multi-Language Translation + SQLite Persistence)
  const importRecipe = async (url) => {
    if (!url || !url.trim()) {
      throw new Error('Please enter a valid recipe URL.');
    }
    setIsImporting(true);
    setImportError(null);
    setImportStatusMessage(`Importing and normalizing recipe from "${url}"...`);
    try {
      const normalizedRecipe = await importRecipeFromWebUrl(
        url.trim(),
        userProfile?.language || 'English'
      );
      if (normalizedRecipe) {
        // Persist to SQLite immediately for offline access & restarts
        await insertOrUpdateRecipeAsync(normalizedRecipe);

        // Update in-memory state
        setImportedRecipes((prev) => {
          const map = new Map();
          prev.forEach((r) => map.set(r.id, r));
          map.set(normalizedRecipe.id, normalizedRecipe);
          return Array.from(map.values());
        });
        setDbRecipes((prev) => {
          const map = new Map();
          prev.forEach((r) => map.set(r.id, r));
          map.set(normalizedRecipe.id, normalizedRecipe);
          return Array.from(map.values());
        });
        setImportStatusMessage(`Successfully imported "${normalizedRecipe.title}"!`);
        return normalizedRecipe;
      }
      throw new Error('Could not parse recipe from the given link.');
    } catch (err) {
      setImportError(err.message);
      setImportStatusMessage(`Import failed: ${err.message}`);
      throw err;
    } finally {
      setIsImporting(false);
    }
  };

  // Save or update a recipe in both SQLite and React state
  const saveRecipe = async (recipe) => {
    if (!recipe || !recipe.id) return null;
    await insertOrUpdateRecipeAsync(recipe);
    setDbRecipes((prev) => {
      const map = new Map();
      prev.forEach((r) => map.set(r.id, r));
      map.set(recipe.id, recipe);
      return Array.from(map.values());
    });
    return recipe;
  };

  // Delete a recipe from SQLite and React state
  const deleteRecipe = async (recipeId) => {
    if (!recipeId) return false;
    await deleteRecipeAsync(recipeId);
    setDbRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    setImportedRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    setFavorites((prev) => prev.filter((id) => id !== recipeId));
    return true;
  };

  // Combined Recipe Collection (SQLite Local DB + Live TheMealDB + Universal Web Imported)
  const allRecipes = useMemo(() => {
    const map = new Map();
    if (dbRecipes.length > 0) {
      dbRecipes.forEach((r) => map.set(r.id, r));
    } else {
      RECIPES.forEach((r) => map.set(r.id, r));
    }
    apiRecipes.forEach((r) => map.set(r.id, r));
    importedRecipes.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [dbRecipes, apiRecipes, importedRecipes]);

  // Find recipes by given list of ingredients (AI Pantry Matching)
  const findMatchingRecipes = (availableIngredients) => {
    if (!availableIngredients || availableIngredients.length === 0) return [];

    const lowerInputs = availableIngredients.map((i) => i.toLowerCase().trim());

    return allRecipes
      .map((recipe) => {
        const matched = [];
        const missing = [];

        (recipe.ingredients || []).forEach((ing) => {
          const ingLower = (ing.name || '').toLowerCase();
          const hasMatch = lowerInputs.some((item) =>
            ingLower.includes(item) || item.includes(ingLower)
          );
          if (hasMatch) {
            matched.push(ing.name);
          } else {
            missing.push(ing.name);
          }
        });

        const ingCount = (recipe.ingredients && recipe.ingredients.length) || 1;
        const matchRate = Math.round((matched.length / ingCount) * 100);

        return {
          ...recipe,
          matchedCount: matched.length,
          matchedIngredients: matched,
          missingIngredients: missing,
          matchRate,
        };
      })
      .filter((r) => r.matchedCount > 0)
      .sort((a, b) => b.matchRate - a.matchRate);
  };

  const favoriteRecipes = useMemo(() => {
    return allRecipes.filter((r) => favorites.includes(r.id));
  }, [allRecipes, favorites]);

  return (
    <RecipeContext.Provider
      value={{
        recipes: allRecipes,
        apiRecipes,
        isApiLoading,
        apiError,
        apiStatusMessage,
        searchApiRecipes,
        fetchRandomRecipe,
        fetchPopularApiRecipes,
        loadMoreApiRecipes,
        importedRecipes,
        importRecipe,
        isImporting,
        importError,
        importStatusMessage,
        favorites,
        favoriteRecipes,
        toggleFavorite,
        isFavorite,
        measurementSystem,
        setMeasurementSystem,
        userProfile,
        setUserProfile,
        dietaryPreferences,
        setDietaryPreferences,
        toggleDietaryPreference,
        selectedTags,
        setSelectedTags,
        toggleTagFilter,
        clearTagFilters,
        isTagSelected,
        recipeMatchesTags,
        formatIngredientAmount,
        findMatchingRecipes,
        isDbReady,
        saveRecipe,
        deleteRecipe,
      }}
    >
      {children}
    </RecipeContext.Provider>
  );
}

export function useRecipes() {
  const context = useContext(RecipeContext);
  if (!context) {
    throw new Error('useRecipes must be used within a RecipeProvider');
  }
  return context;
}

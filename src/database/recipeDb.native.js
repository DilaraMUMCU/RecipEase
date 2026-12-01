// Persistent Native SQLite Database Layer for RecipEase
// Built with expo-sqlite for iOS and Android (Expo SDK 58 compatible)
// Provides structured offline persistence for recipes, tags, ingredients,
// steps, nutrition, and user favorites.

import * as SQLite from 'expo-sqlite';

const DB_NAME = 'recipease.db';
let dbInstance = null;

async function getDatabase() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbInstance;
}

export async function initDatabaseAsync() {
  try {
    const db = await getDatabase();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS recipes (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        cuisine TEXT,
        source_language TEXT,
        prep_time_minutes INTEGER,
        cook_time_minutes INTEGER,
        base_servings INTEGER,
        tags TEXT,
        nutrition_per_serving TEXT,
        ingredients TEXT,
        steps TEXT,
        structured_steps TEXT,
        image TEXT,
        description TEXT,
        category TEXT,
        source TEXT,
        source_url TEXT,
        is_imported INTEGER DEFAULT 0,
        is_api INTEGER DEFAULT 0,
        created_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS favorites (
        recipe_id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS chat_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        messages TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    return true;
  } catch (err) {
    console.error('initDatabaseAsync native error:', err);
    return false;
  }
}

function rowToRecipe(row) {
  if (!row) return null;

  let tags = { dietary: [], equipment: [] };
  let nutrition = {};
  let ingredients = [];
  let steps = [];
  let structuredSteps = null;

  try { tags = typeof row.tags === 'string' ? JSON.parse(row.tags) : row.tags || {}; } catch (e) {}
  try { nutrition = typeof row.nutrition_per_serving === 'string' ? JSON.parse(row.nutrition_per_serving) : row.nutrition_per_serving || {}; } catch (e) {}
  try { ingredients = typeof row.ingredients === 'string' ? JSON.parse(row.ingredients) : row.ingredients || []; } catch (e) {}
  try { steps = typeof row.steps === 'string' ? JSON.parse(row.steps) : row.steps || []; } catch (e) {}
  try { structuredSteps = typeof row.structured_steps === 'string' ? JSON.parse(row.structured_steps) : row.structured_steps || null; } catch (e) {}

  const dietary = tags.dietary || [];
  const prepMin = row.prep_time_minutes || 20;
  const cookMin = row.cook_time_minutes || 20;
  const totalMin = prepMin + cookMin;

  return {
    id: row.id,
    title: row.title,
    cuisine: row.cuisine || 'Global',
    source_language: row.source_language || 'en',
    prep_time_minutes: prepMin,
    cook_time_minutes: cookMin,
    base_servings: row.base_servings || 4,
    tags,
    nutrition_per_serving: nutrition,
    ingredients,
    steps,
    structured_steps: structuredSteps,

    // UI Backwards-Compatibility Fields
    dietary,
    prepTime: `${prepMin} min`,
    cookTime: `${cookMin} min`,
    totalTime: `${totalMin} min`,
    baseServings: row.base_servings || 4,
    baseCalories: nutrition.calories || 350,
    category: row.category || 'Main Dish',
    image: row.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80',
    description: row.description || '',
    source: row.source || 'RecipEase',
    sourceUrl: row.source_url || 'https://recipease.app',
    isImportedRecipe: !!row.is_imported,
    isApiRecipe: !!row.is_api,
  };
}

function recipeToParams(recipe) {
  const tagsObj = recipe.tags || { dietary: recipe.dietary || [], equipment: [] };
  const tagsJson = JSON.stringify(tagsObj);
  const nutritionJson = JSON.stringify(recipe.nutrition_per_serving || { calories: recipe.baseCalories || 350 });
  const ingredientsJson = JSON.stringify(recipe.ingredients || []);
  const stepsJson = JSON.stringify(recipe.steps || []);
  const structuredStepsJson = JSON.stringify(recipe.structured_steps || null);

  const prepMin = recipe.prep_time_minutes || parseInt(recipe.prepTime || '20', 10) || 20;
  const cookMin = recipe.cook_time_minutes || parseInt(recipe.cookTime || '20', 10) || 20;
  const servings = recipe.base_servings || recipe.baseServings || 4;

  return [
    String(recipe.id),
    recipe.title || 'Untitled Recipe',
    recipe.cuisine || 'Global',
    recipe.source_language || 'en',
    prepMin,
    cookMin,
    servings,
    tagsJson,
    nutritionJson,
    ingredientsJson,
    stepsJson,
    structuredStepsJson,
    recipe.image || '',
    recipe.description || '',
    recipe.category || 'Main Dish',
    recipe.source || 'RecipEase',
    recipe.sourceUrl || recipe.source_url || '',
    recipe.isImportedRecipe ? 1 : 0,
    recipe.isApiRecipe ? 1 : 0,
    Date.now(),
  ];
}

export async function seedInitialRecipesIfEmptyAsync(seedRecipes = [], defaultFavorites = ['1', '3']) {
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    const countResult = await db.getFirstAsync('SELECT COUNT(*) as count FROM recipes;');
    const count = countResult?.count || 0;

    if (count === 0 && seedRecipes.length > 0) {
      for (const recipe of seedRecipes) {
        await insertOrUpdateRecipeAsync(recipe);
      }

      for (const favId of defaultFavorites) {
        await addFavoriteAsync(favId);
      }
    }
  } catch (err) {
    console.warn('seedInitialRecipesIfEmptyAsync native notice:', err);
  }
}

export async function getAllRecipesAsync() {
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    const rows = await db.getAllAsync('SELECT * FROM recipes ORDER BY created_at DESC;');
    return rows.map(rowToRecipe).filter(Boolean);
  } catch (err) {
    console.error('getAllRecipesAsync native error:', err);
    return [];
  }
}

export async function insertOrUpdateRecipeAsync(recipe) {
  if (!recipe || !recipe.id) return null;
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    const params = recipeToParams(recipe);
    await db.runAsync(
      `INSERT OR REPLACE INTO recipes (
        id, title, cuisine, source_language, prep_time_minutes, cook_time_minutes,
        base_servings, tags, nutrition_per_serving, ingredients, steps,
        structured_steps, image, description, category, source, source_url,
        is_imported, is_api, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      params
    );
    return recipe;
  } catch (err) {
    console.error('insertOrUpdateRecipeAsync native error:', err);
    return null;
  }
}

export async function deleteRecipeAsync(recipeId) {
  if (!recipeId) return false;
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    await db.runAsync('DELETE FROM recipes WHERE id = ?;', [String(recipeId)]);
    await db.runAsync('DELETE FROM favorites WHERE recipe_id = ?;', [String(recipeId)]);
    return true;
  } catch (err) {
    console.error('deleteRecipeAsync native error:', err);
    return false;
  }
}

export async function getFavoritesAsync() {
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    const rows = await db.getAllAsync('SELECT recipe_id FROM favorites;');
    return rows.map((r) => r.recipe_id);
  } catch (err) {
    console.error('getFavoritesAsync native error:', err);
    return ['1', '3'];
  }
}

export async function addFavoriteAsync(recipeId) {
  if (!recipeId) return false;
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    await db.runAsync(
      'INSERT OR IGNORE INTO favorites (recipe_id, created_at) VALUES (?, ?);',
      [String(recipeId), Date.now()]
    );
    return true;
  } catch (err) {
    console.error('addFavoriteAsync native error:', err);
    return false;
  }
}

export async function removeFavoriteAsync(recipeId) {
  if (!recipeId) return false;
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    await db.runAsync('DELETE FROM favorites WHERE recipe_id = ?;', [String(recipeId)]);
    return true;
  } catch (err) {
    console.error('removeFavoriteAsync native error:', err);
    return false;
  }
}

export async function toggleFavoriteDbAsync(recipeId) {
  const currentFavs = await getFavoritesAsync();
  const exists = currentFavs.includes(String(recipeId));

  if (exists) {
    await removeFavoriteAsync(recipeId);
    return false;
  } else {
    await addFavoriteAsync(recipeId);
    return true;
  }
}

// =========================================================
// AI SOUS-CHEF MULTI-CHAT SESSION PERSISTENCE
// =========================================================

export async function getAllChatSessionsAsync() {
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    const rows = await db.getAllAsync(
      'SELECT * FROM chat_sessions ORDER BY updated_at DESC;'
    );
    return (rows || []).map((row) => {
      let messages = [];
      try {
        messages = typeof row.messages === 'string' ? JSON.parse(row.messages) : row.messages || [];
      } catch (_) {}
      return {
        id: row.id,
        title: row.title || 'New Chat',
        messages,
        updatedAt: row.updated_at || Date.now(),
      };
    });
  } catch (err) {
    console.error('getAllChatSessionsAsync native error:', err);
    return [];
  }
}

export async function saveChatSessionAsync(session) {
  if (!session || !session.id) return null;
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO chat_sessions (id, title, messages, updated_at) VALUES (?, ?, ?, ?);`,
      [
        String(session.id),
        String(session.title || 'New Chat'),
        JSON.stringify(session.messages || []),
        Number(session.updatedAt || Date.now()),
      ]
    );
    return session;
  } catch (err) {
    console.error('saveChatSessionAsync native error:', err);
    return null;
  }
}

export async function deleteChatSessionAsync(sessionId) {
  if (!sessionId) return false;
  try {
    await initDatabaseAsync();
    const db = await getDatabase();
    await db.runAsync('DELETE FROM chat_sessions WHERE id = ?;', [String(sessionId)]);
    return true;
  } catch (err) {
    console.error('deleteChatSessionAsync native error:', err);
    return false;
  }
}

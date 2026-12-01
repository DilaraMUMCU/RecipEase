// Persistent Web Local Database Layer for RecipEase
// Uses HTML5 localStorage / in-memory storage for web environments
// Mirrors the exact same API contract as recipeDb.native.js

const WEB_STORAGE_RECIPES = '@recipease_sqlite_recipes_v1';
const WEB_STORAGE_FAVORITES = '@recipease_sqlite_favorites_v1';
const WEB_STORAGE_CHATS = '@recipease_sqlite_chat_sessions_v1';

export async function initDatabaseAsync() {
  if (typeof localStorage !== 'undefined') {
    if (!localStorage.getItem(WEB_STORAGE_RECIPES)) {
      localStorage.setItem(WEB_STORAGE_RECIPES, JSON.stringify([]));
    }
    if (!localStorage.getItem(WEB_STORAGE_FAVORITES)) {
      localStorage.setItem(WEB_STORAGE_FAVORITES, JSON.stringify(['1', '3']));
    }
  }
  return true;
}

export async function seedInitialRecipesIfEmptyAsync(seedRecipes = [], defaultFavorites = ['1', '3']) {
  await initDatabaseAsync();
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_RECIPES);
      let list = [];
      try { list = JSON.parse(stored || '[]'); } catch (e) {}
      if (list.length === 0 && seedRecipes.length > 0) {
        localStorage.setItem(WEB_STORAGE_RECIPES, JSON.stringify(seedRecipes));
        localStorage.setItem(WEB_STORAGE_FAVORITES, JSON.stringify(defaultFavorites));
      }
    } catch (err) {
      console.warn('Web storage seed notice:', err);
    }
  }
}

export async function getAllRecipesAsync() {
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_RECIPES);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  }
  return [];
}

export async function insertOrUpdateRecipeAsync(recipe) {
  if (!recipe || !recipe.id) return null;
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_RECIPES);
      const list = stored ? JSON.parse(stored) : [];
      const index = list.findIndex((r) => r.id === recipe.id);
      if (index >= 0) {
        list[index] = recipe;
      } else {
        list.unshift(recipe);
      }
      localStorage.setItem(WEB_STORAGE_RECIPES, JSON.stringify(list));
    } catch (e) {}
  }
  return recipe;
}

export async function deleteRecipeAsync(recipeId) {
  if (!recipeId) return false;
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_RECIPES);
      const list = stored ? JSON.parse(stored) : [];
      const filtered = list.filter((r) => r.id !== recipeId);
      localStorage.setItem(WEB_STORAGE_RECIPES, JSON.stringify(filtered));

      const favsStored = localStorage.getItem(WEB_STORAGE_FAVORITES);
      const favsList = favsStored ? JSON.parse(favsStored) : [];
      const filteredFavs = favsList.filter((id) => id !== recipeId);
      localStorage.setItem(WEB_STORAGE_FAVORITES, JSON.stringify(filteredFavs));
    } catch (e) {}
  }
  return true;
}

export async function getFavoritesAsync() {
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_FAVORITES);
      return stored ? JSON.parse(stored) : ['1', '3'];
    } catch (e) {
      return ['1', '3'];
    }
  }
  return ['1', '3'];
}

export async function addFavoriteAsync(recipeId) {
  if (!recipeId) return false;
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_FAVORITES);
      const list = stored ? JSON.parse(stored) : [];
      if (!list.includes(String(recipeId))) {
        list.push(String(recipeId));
        localStorage.setItem(WEB_STORAGE_FAVORITES, JSON.stringify(list));
      }
    } catch (e) {}
  }
  return true;
}

export async function removeFavoriteAsync(recipeId) {
  if (!recipeId) return false;
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_FAVORITES);
      const list = stored ? JSON.parse(stored) : [];
      const filtered = list.filter((id) => id !== String(recipeId));
      localStorage.setItem(WEB_STORAGE_FAVORITES, JSON.stringify(filtered));
    } catch (e) {}
  }
  return true;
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
  if (typeof localStorage !== 'undefined') {
    try {
      const stored = localStorage.getItem(WEB_STORAGE_CHATS);
      const list = stored ? JSON.parse(stored) : [];
      return Array.isArray(list)
        ? list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
        : [];
    } catch (_) {
      return [];
    }
  }
  return [];
}

export async function saveChatSessionAsync(session) {
  if (!session || !session.id) return null;
  if (typeof localStorage !== 'undefined') {
    try {
      const list = await getAllChatSessionsAsync();
      const idx = list.findIndex((s) => s.id === session.id);
      const normalized = {
        id: String(session.id),
        title: String(session.title || 'New Chat'),
        messages: session.messages || [],
        updatedAt: Number(session.updatedAt || Date.now()),
      };
      if (idx >= 0) {
        list[idx] = normalized;
      } else {
        list.unshift(normalized);
      }
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      localStorage.setItem(WEB_STORAGE_CHATS, JSON.stringify(list));
      return normalized;
    } catch (_) {}
  }
  return session;
}

export async function deleteChatSessionAsync(sessionId) {
  if (!sessionId) return false;
  if (typeof localStorage !== 'undefined') {
    try {
      const list = await getAllChatSessionsAsync();
      const filtered = list.filter((s) => s.id !== String(sessionId));
      localStorage.setItem(WEB_STORAGE_CHATS, JSON.stringify(filtered));
    } catch (_) {}
  }
  return true;
}

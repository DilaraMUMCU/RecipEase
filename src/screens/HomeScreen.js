import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRecipes } from '../context/RecipeContext';
import BottomTabBar from '../components/BottomTabBar';

const CATEGORIES = ['All', 'Turkish', 'Asian', 'Main Dish', 'Dessert', 'Vegetarian'];

// Robust locale-safe normalization (prevents Turkish dotted/dotless I collision bugs)
export const safeNormalizeText = (str) =>
  (str || '')
    .toString()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .trim();

// Turkish-to-English search dictionary for bilingual seamless search
const SEARCH_SYNONYMS = {
  tavuk: 'chicken',
  et: 'beef',
  kiyma: 'ground beef',
  kıyma: 'ground beef',
  makarna: 'noodles',
  eriste: 'noodles',
  erişte: 'noodles',
  tatli: 'dessert',
  tatlı: 'dessert',
  sogan: 'onion',
  soğan: 'onion',
  sarimsak: 'garlic',
  sarımsak: 'garlic',
  patlican: 'eggplant',
  patlıcan: 'eggplant',
  kabak: 'zucchini',
  domates: 'tomatoes',
  un: 'flour',
  seker: 'sugar',
  şeker: 'sugar',
  ceviz: 'walnuts',
  peynir: 'cheese',
  sut: 'milk',
  süt: 'milk',
  yumurta: 'eggs',
  yag: 'oil',
  yağ: 'oil',
  tereyag: 'butter',
  tereyağ: 'butter',
  borek: 'pastry',
  börek: 'pastry',
};

export const FILTER_TAGS = [
  // Dietary Tags
  { id: 'Vegan', label: 'Vegan', icon: 'leaf', iconType: 'mci', type: 'dietary' },
  { id: 'Vegetarian', label: 'Vegetarian', icon: 'nutrition-outline', iconType: 'ion', type: 'dietary' },
  { id: 'Halal', label: 'Halal', icon: 'moon-outline', iconType: 'ion', type: 'dietary' },
  { id: 'Gluten-Free', label: 'Gluten-Free', icon: 'grain', iconType: 'mci', type: 'dietary' },
  { id: 'Dairy-Free', label: 'Dairy-Free', icon: 'cup-water', iconType: 'mci', type: 'dietary' },
  { id: 'Keto', label: 'Keto', icon: 'scale-outline', iconType: 'ion', type: 'dietary' },

  // Equipment Tags
  { id: 'No-Oven', label: 'No-Oven', icon: 'flame-outline', iconType: 'ion', type: 'equipment' },
  { id: 'No-Stove', label: 'No-Stove', icon: 'speedometer-outline', iconType: 'ion', type: 'equipment' },
  { id: 'One-Pot', label: 'One-Pot', icon: 'pot-steam', iconType: 'mci', type: 'equipment' },
  { id: 'Air-Fryer', label: 'Air-Fryer', icon: 'fan', iconType: 'mci', type: 'equipment' },
  { id: 'No-Cook', label: 'No-Cook', icon: 'snow-outline', iconType: 'ion', type: 'equipment' },
];

export default function HomeScreen({ navigation }) {
  const {
    recipes,
    isFavorite,
    toggleFavorite,
    userProfile,
    dietaryPreferences,
    selectedTags = [],
    toggleTagFilter,
    clearTagFilters,
    recipeMatchesTags,
    isApiLoading,
    apiStatusMessage,
    searchApiRecipes,
    loadMoreApiRecipes,
    importRecipe,
    isImporting,
    deleteRecipe,
  } = useRecipes();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Universal Recipe Import Modal State
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importedRecipePreview, setImportedRecipePreview] = useState(null);
  const [localImportError, setLocalImportError] = useState('');

  const handleImportSubmit = async (urlToImport = importUrl) => {
    const trimmed = (urlToImport || '').trim();
    if (!trimmed) {
      setLocalImportError('Please enter a valid recipe web link (http:// or https://).');
      return;
    }
    setLocalImportError('');
    try {
      const result = await importRecipe(trimmed);
      if (result) {
        setImportedRecipePreview(result);
      }
    } catch (err) {
      setLocalImportError(err.message || 'Failed to import recipe.');
    }
  };

  const handleCloseImportModal = () => {
    setImportModalVisible(false);
    setImportUrl('');
    setImportedRecipePreview(null);
    setLocalImportError('');
  };

  // Automatically fetch matching recipes from TheMealDB API as the user types
  useEffect(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    if (rawQuery.length < 2) return;

    const mappedQuery = SEARCH_SYNONYMS[rawQuery] || rawQuery;
    const timer = setTimeout(() => {
      searchApiRecipes(mappedQuery);
    }, 600);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter recipes dynamically based on search query, category, and multi-select tags (AND logic)
  const filteredRecipes = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    const hasSearch = rawQuery.length > 0;
    const hasCategory = selectedCategory !== 'All';
    const hasTags = selectedTags.length > 0;

    if (!hasSearch && !hasCategory && !hasTags) return recipes;

    // Check if the query has a known Turkish synonym
    const mappedQuery = SEARCH_SYNONYMS[rawQuery] || rawQuery;

    return recipes.filter((recipe) => {
      // 1. Search Query Matching
      let matchesSearch = true;
      if (hasSearch) {
        const titleMatch =
          recipe.title.toLowerCase().includes(rawQuery) ||
          recipe.title.toLowerCase().includes(mappedQuery);

        const cuisineMatch =
          recipe.cuisine.toLowerCase().includes(rawQuery) ||
          recipe.cuisine.toLowerCase().includes(mappedQuery);

        const descMatch =
          recipe.description.toLowerCase().includes(rawQuery) ||
          recipe.description.toLowerCase().includes(mappedQuery);

        const categoryMatch =
          recipe.category.toLowerCase().includes(rawQuery) ||
          recipe.category.toLowerCase().includes(mappedQuery);

        const ingredientMatch = (recipe.ingredients || []).some((ing) => {
          const ingName = ing.name.toLowerCase();
          return (
            ingName.includes(rawQuery) ||
            ingName.includes(mappedQuery) ||
            rawQuery.includes(ingName)
          );
        });

        matchesSearch =
          titleMatch || cuisineMatch || descMatch || categoryMatch || ingredientMatch;
      }

      // 2. Category Matching (Locale-Safe)
      let matchesCategory = true;
      if (hasCategory) {
        const normSelected = safeNormalizeText(selectedCategory);
        matchesCategory =
          safeNormalizeText(recipe.category) === normSelected ||
          safeNormalizeText(recipe.cuisine) === normSelected;
      }

      // 3. Multi-Select Tag Matching (AND logic across all selected tags)
      let matchesTags = true;
      if (hasTags && recipeMatchesTags) {
        matchesTags = recipeMatchesTags(recipe, selectedTags);
      }

      return matchesSearch && matchesCategory && matchesTags;
    });
  }, [recipes, searchQuery, selectedCategory, selectedTags, recipeMatchesTags]);

  const initials = useMemo(() => {
    if (!userProfile?.name) return 'DM';
    const parts = userProfile.name.split(' ');
    return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}` : parts[0].slice(0, 2);
  }, [userProfile]);

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  const renderRecipeCard = ({ item }) => {
    const favorited = isFavorite(item.id);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('RecipeDetail', { recipe: item })}
        activeOpacity={0.9}
      >
        <View style={styles.cardImageContainer}>
          <Image source={{ uri: item.image }} style={styles.cardImage} />
          <View style={styles.badgeCuisine}>
            <Text style={styles.badgeCuisineText}>{item.cuisine}</Text>
          </View>

          {item.isApiRecipe && (
            <View style={styles.badgeApi}>
              <Ionicons name="cloud-outline" size={11} color="#2A9D8F" style={{ marginRight: 4 }} />
              <Text style={styles.badgeApiText}>Live API</Text>
            </View>
          )}

          {item.isImportedRecipe && (
            <View style={styles.badgeImported}>
              <Ionicons name="link-outline" size={11} color="#E76F51" style={{ marginRight: 4 }} />
              <Text style={styles.badgeImportedText}>Web Import</Text>
            </View>
          )}

          {(item.isImportedRecipe || String(item.id).startsWith('ai-chef-')) && (
            <TouchableOpacity
              style={styles.cardDeleteBtn}
              onPress={() => deleteRecipe(item.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="trash-outline" size={16} color="#DC2626" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.cardHeartBtn}
            onPress={() => toggleFavorite(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={favorited ? 'heart' : 'heart-outline'}
              size={18}
              color={favorited ? '#E63946' : '#8A857D'}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.recipeTitle}>{item.title}</Text>
          <Text style={styles.recipeDesc} numberOfLines={2}>
            {item.description}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={13} color="#8A857D" style={{ marginRight: 4 }} />
              <Text style={styles.metaText}>{item.totalTime || item.cookTime || '40 min'}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="flame-outline" size={13} color="#E76F51" style={{ marginRight: 4 }} />
              <Text style={styles.metaText}>{item.baseCalories} kcal</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={13} color="#8A857D" style={{ marginRight: 4 }} />
              <Text style={styles.metaText}>{item.baseServings} portions</Text>
            </View>
          </View>

          {/* Tag Badges: Dietary & Equipment Multi-Dimensional Badges */}
          {(() => {
            const dietary = item.tags?.dietary || item.dietary || [];
            const equipment = item.tags?.equipment || [];
            if (dietary.length === 0 && equipment.length === 0) return null;

            return (
              <View style={styles.cardTagsContainer}>
                {dietary.map((d, i) => {
                  const isFilterActive = selectedTags.includes(d);
                  const isPrefActive = dietaryPreferences?.includes(d);

                  return (
                    <View
                      key={`diet-${i}`}
                      style={[
                        styles.cardTagBadgeDietary,
                        (isFilterActive || isPrefActive) && styles.cardTagBadgeDietaryActive,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="leaf"
                        size={11}
                        color={isFilterActive || isPrefActive ? '#1B5E20' : '#2E7D32'}
                        style={{ marginRight: 3 }}
                      />
                      <Text
                        style={[
                          styles.cardTagBadgeText,
                          (isFilterActive || isPrefActive) && styles.cardTagBadgeTextActiveDietary,
                        ]}
                      >
                        {d}
                      </Text>
                    </View>
                  );
                })}

                {equipment.map((eq, i) => {
                  const isFilterActive = selectedTags.includes(eq);

                  return (
                    <View
                      key={`equip-${i}`}
                      style={[
                        styles.cardTagBadgeEquipment,
                        isFilterActive && styles.cardTagBadgeEquipmentActive,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name="pot-steam"
                        size={11}
                        color={isFilterActive ? '#BF360C' : '#E65100'}
                        style={{ marginRight: 3 }}
                      />
                      <Text
                        style={[
                          styles.cardTagBadgeText,
                          isFilterActive && styles.cardTagBadgeTextActiveEquipment,
                        ]}
                      >
                        {eq}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })()}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* ============================================================== */}
        {/* FIXED HEADER: Brand & Search Bar (Never remounts, smooth typing) */}
        {/* ============================================================== */}
        <View style={styles.stickyHeader}>
          {/* Brand Row */}
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.brandTitle}>RecipEase</Text>
            </View>
            <TouchableOpacity
              style={styles.profileAvatar}
              onPress={() => navigation.navigate('Profile')}
              activeOpacity={0.8}
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </TouchableOpacity>
          </View>

          {/* Interactive Search Bar */}
          <View style={[styles.searchBarContainer, searchQuery.length > 0 && styles.searchBarActive]}>
            <Ionicons name="search" size={18} color="#9E988F" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search recipes, ingredients (e.g. salmon, pasta)..."
              placeholderTextColor="#9E988F"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => {
                const raw = searchQuery.trim().toLowerCase();
                if (raw.length >= 2) {
                  searchApiRecipes(SEARCH_SYNONYMS[raw] || raw);
                }
              }}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {isApiLoading ? (
              <ActivityIndicator size="small" color="#E07A5F" style={{ marginRight: 6 }} />
            ) : searchQuery.length > 0 ? (
              <TouchableOpacity onPress={handleClearSearch} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <View style={styles.clearBadge}>
                  <Ionicons name="close-circle" size={16} color="#8A857D" />
                </View>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Active Search Filter Badge */}
          {searchQuery.trim().length > 0 && (
            <View style={styles.activeFilterRow}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.activeFilterText}>
                  Results for: <Text style={styles.activeFilterQuery}>"{searchQuery}"</Text> ({filteredRecipes.length} found)
                </Text>
              </View>
              <TouchableOpacity onPress={handleClearSearch} style={{ marginLeft: 8 }}>
                <Text style={styles.resetFilterText}>Clear</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ============================================================== */}
        {/* SCROLLABLE CONTENT: Banners, Categories & Recipe Cards        */}
        {/* ============================================================== */}
        <FlatList
          data={filteredRecipes}
          keyExtractor={(item) => item.id}
          renderItem={renderRecipeCard}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.listHeaderContainer}>
              {/* Universal Web Recipe Importer Banner */}
              <TouchableOpacity
                style={styles.importBanner}
                onPress={() => {
                  setImportModalVisible(true);
                  setImportedRecipePreview(null);
                  setLocalImportError('');
                }}
                activeOpacity={0.85}
              >
                <View style={styles.importIconBox}>
                  <Ionicons name="globe-outline" size={24} color="#2A9D8F" />
                </View>
                <View style={styles.importTextBox}>
                  <Text style={styles.importTitle}>Import Recipe from URL</Text>
                  <Text style={styles.importSubtitle}>
                    Paste any recipe URL to save and cook it here
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#2A9D8F" style={{ marginLeft: 6 }} />
              </TouchableOpacity>

              {/* Dietary Filter Row */}
              <View style={styles.filterBarHeader}>
                <View style={styles.filterBarTitleRow}>
                  <Ionicons name="leaf-outline" size={13} color="#2A9D8F" style={{ marginRight: 4 }} />
                  <Text style={styles.filterBarTitle}>Dietary</Text>
                  {selectedTags.length > 0 && (
                    <View style={styles.activeTagBadge}>
                      <Text style={styles.activeTagBadgeText}>{selectedTags.length} active</Text>
                    </View>
                  )}
                </View>
                {selectedTags.length > 0 && (
                  <TouchableOpacity
                    onPress={clearTagFilters}
                    style={styles.clearFilterBtn}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle-outline" size={13} color="#8A857D" style={{ marginRight: 4 }} />
                    <Text style={styles.clearFilterBtnText}>Clear</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterChipScroll}
              >
                {FILTER_TAGS.filter((t) => t.type === 'dietary').map((tag) => {
                  const isSelected = selectedTags.includes(tag.id);
                  const activeColor = '#1B5E20';
                  const inactiveColor = '#7A7267';

                  return (
                    <TouchableOpacity
                      key={tag.id}
                      style={[
                        styles.filterChip,
                        isSelected && styles.filterChipActiveDietary,
                      ]}
                      onPress={() => toggleTagFilter(tag.id)}
                      activeOpacity={0.75}
                    >
                      {tag.iconType === 'mci' ? (
                        <MaterialCommunityIcons
                          name={tag.icon}
                          size={13}
                          color={isSelected ? activeColor : inactiveColor}
                          style={{ marginRight: 4 }}
                        />
                      ) : (
                        <Ionicons
                          name={tag.icon}
                          size={13}
                          color={isSelected ? activeColor : inactiveColor}
                          style={{ marginRight: 4 }}
                        />
                      )}
                      <Text
                        style={[
                          styles.filterChipText,
                          isSelected && styles.filterChipTextActiveDietary,
                        ]}
                      >
                        {tag.label}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={12}
                          color={activeColor}
                          style={{ marginLeft: 3 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Equipment Filter Row */}
              <View style={[styles.filterBarHeader, { marginTop: 4 }]}>
                <View style={styles.filterBarTitleRow}>
                  <MaterialCommunityIcons name="pot-steam-outline" size={14} color="#BF360C" style={{ marginRight: 4 }} />
                  <Text style={styles.filterBarTitle}>Equipment</Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterChipScroll}
              >
                {FILTER_TAGS.filter((t) => t.type === 'equipment').map((tag) => {
                  const isSelected = selectedTags.includes(tag.id);
                  const activeColor = '#BF360C';
                  const inactiveColor = '#7A7267';

                  return (
                    <TouchableOpacity
                      key={tag.id}
                      style={[
                        styles.filterChip,
                        isSelected && styles.filterChipActiveEquipment,
                      ]}
                      onPress={() => toggleTagFilter(tag.id)}
                      activeOpacity={0.75}
                    >
                      {tag.iconType === 'mci' ? (
                        <MaterialCommunityIcons
                          name={tag.icon}
                          size={13}
                          color={isSelected ? activeColor : inactiveColor}
                          style={{ marginRight: 4 }}
                        />
                      ) : (
                        <Ionicons
                          name={tag.icon}
                          size={13}
                          color={isSelected ? activeColor : inactiveColor}
                          style={{ marginRight: 4 }}
                        />
                      )}
                      <Text
                        style={[
                          styles.filterChipText,
                          isSelected && styles.filterChipTextActiveEquipment,
                        ]}
                      >
                        {tag.label}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={12}
                          color={activeColor}
                          style={{ marginLeft: 3 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Section Subtitle */}
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionHeaderTitle}>Curated Recipes</Text>
                <Text style={styles.resultsCount}>
                  {filteredRecipes.length} available
                </Text>
              </View>
            </View>
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            selectedCategory === 'All' && searchQuery.trim().length === 0 ? (
              <View style={styles.listFooterContainer}>
                <TouchableOpacity
                  style={styles.loadMoreBtn}
                  onPress={loadMoreApiRecipes}
                  disabled={isApiLoading}
                  activeOpacity={0.85}
                >
                  {isApiLoading ? (
                    <View style={styles.loadMoreContent}>
                      <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={styles.loadMoreBtnText}>Tarifler Yükleniyor...</Text>
                    </View>
                  ) : (
                    <View style={styles.loadMoreContent}>
                      <Ionicons name="flash-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.loadMoreBtnText}>Daha Fazla Tarif Yükle</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ height: 20 }} />
            )
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="restaurant-outline" size={44} color="#8A857D" style={{ marginBottom: 8 }} />
              <Text style={styles.emptyTitle}>
                {isApiLoading ? 'Tarifler Aranıyor...' : 'Tarif Bulunamadı'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {isApiLoading
                  ? `TheMealDB API üzerinden "${searchQuery}" için online tarifler aranıyor...`
                  : `"${searchQuery}" ile eşleşen bir tarif bulunamadı. Başka bir malzeme veya yemek adı arayabilirsiniz.`}
              </Text>
              {isApiLoading ? (
                <ActivityIndicator size="large" color="#E07A5F" style={{ marginTop: 12 }} />
              ) : (
                <TouchableOpacity style={styles.clearSearchBtn} onPress={handleClearSearch}>
                  <Text style={styles.clearSearchBtnText}>Aramayı Temizle</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />

        {/* ============================================================== */}
        {/* UNIVERSAL RECIPE IMPORT MODAL (Schema.org / JSON-LD)          */}
        {/* ============================================================== */}
        <Modal
          visible={importModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={handleCloseImportModal}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 40 : 0}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalTitleRow}>
                  <Ionicons name="globe-outline" size={20} color="#2A9D8F" style={{ marginRight: 6 }} />
                  <Text style={styles.modalHeaderTitle}>Import from Web URL</Text>
                </View>
                <TouchableOpacity
                  onPress={handleCloseImportModal}
                  style={styles.modalCloseBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={20} color="#554E45" />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalSubtitle}>
                Paste any recipe link — we'll translate and format it for you.
              </Text>

              {/* URL Input Box */}
              <View style={styles.modalInputBox}>
                <Ionicons name="link-outline" size={16} color="#9E988F" style={{ marginRight: 6 }} />
                <TextInput
                  style={styles.modalTextInput}
                  placeholder="https://example.com/recipe/..."
                  placeholderTextColor="#9E988F"
                  value={importUrl}
                  onChangeText={(val) => {
                    setImportUrl(val);
                    if (localImportError) setLocalImportError('');
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  returnKeyType="go"
                  onSubmitEditing={() => handleImportSubmit()}
                />
                {importUrl.length > 0 && (
                  <TouchableOpacity onPress={() => setImportUrl('')}>
                    <Ionicons name="close-circle" size={16} color="#9E988F" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Sample Presets */}
              <Text style={styles.presetsLabel}>Or try a sample recipe link:</Text>
              <View style={styles.presetsRow}>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => {
                    const sample = 'https://www.nefisyemektarifleri.com/mercimek-corbasi/';
                    setImportUrl(sample);
                    handleImportSubmit(sample);
                  }}
                >
                  <Text style={styles.presetChipText}>Turkish Lentil Soup</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => {
                    const sample = 'https://www.bbcgoodfood.com/recipes/classic-shepherds-pie';
                    setImportUrl(sample);
                    handleImportSubmit(sample);
                  }}
                >
                  <Text style={styles.presetChipText}>Shepherd's Pie</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => {
                    const sample = 'https://www.seriouseats.com/cacio-e-pepe-pasta-recipe';
                    setImportUrl(sample);
                    handleImportSubmit(sample);
                  }}
                >
                  <Text style={styles.presetChipText}>Cacio e Pepe</Text>
                </TouchableOpacity>
              </View>

              {/* Error Notice */}
              {localImportError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle-outline" size={16} color="#C0392B" style={{ marginRight: 6 }} />
                  <Text style={styles.errorBannerText}>{localImportError}</Text>
                </View>
              ) : null}

              {/* Success Preview Card */}
              {importedRecipePreview && (
                <View style={styles.previewCard}>
                  <Image source={{ uri: importedRecipePreview.image }} style={styles.previewImage} />
                  <View style={styles.previewInfo}>
                    <Text style={styles.previewTitle} numberOfLines={1}>
                      {importedRecipePreview.title}
                    </Text>
                    <Text style={styles.previewMeta}>
                      {importedRecipePreview.cuisine} • {importedRecipePreview.totalTime} • {importedRecipePreview.ingredients?.length} ingredients
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Ionicons name="checkmark-circle" size={14} color="#2A9D8F" style={{ marginRight: 4 }} />
                      <Text style={styles.previewSuccessTag}>Successfully Imported & Normalized!</Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Action Buttons */}
              <View style={styles.modalActionRow}>
                {importedRecipePreview ? (
                  <TouchableOpacity
                    style={styles.viewRecipeBtn}
                    onPress={() => {
                      const recipeToView = importedRecipePreview;
                      handleCloseImportModal();
                      navigation.navigate('RecipeDetail', { recipe: recipeToView });
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="eye-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.viewRecipeBtnText}>Open Recipe Details</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.importSubmitBtn, isImporting && styles.btnDisabled]}
                    onPress={() => handleImportSubmit()}
                    disabled={isImporting}
                    activeOpacity={0.85}
                  >
                    {isImporting ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                        <Text style={styles.importSubmitText}>Extracting & Normalizing...</Text>
                      </View>
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="download-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                        <Text style={styles.importSubmitText}>Import & Translate Recipe</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <BottomTabBar
          activeTab="Home"
          onTabPress={(tabKey) => {
            if (tabKey === 'Favorites') navigation.navigate('Favorites');
            else if (tabKey === 'Scan') navigation.navigate('Scan');
            else if (tabKey === 'Chat') navigation.navigate('Chat');
            else if (tabKey === 'Profile') navigation.navigate('Profile');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  stickyHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    backgroundColor: '#FAF7F2',
  },
  list: {
    paddingBottom: 20,
  },
  listHeaderContainer: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  greeting: {
    fontSize: 13,
    color: '#8A857D',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3E3832',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  avatarText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: '#ECE6DC',
  },
  searchBarActive: {
    borderColor: '#E07A5F',
    backgroundColor: '#FFFCFA',
  },
  searchIcon: {
    fontSize: 17,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#2B2B2B',
    paddingVertical: 8,
  },
  clearBadge: {
    backgroundColor: '#EFEAE2',
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSearch: {
    fontSize: 12,
    color: '#666',
    fontWeight: '700',
  },
  activeFilterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F5EFE6',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    marginBottom: 6,
  },
  activeFilterText: {
    fontSize: 12,
    color: '#554D44',
  },
  activeFilterQuery: {
    fontWeight: '700',
    color: '#E07A5F',
  },
  resetFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E07A5F',
  },
  scanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBE4D8',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#DFD7C8',
  },
  scanIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cameraIcon: {
    fontSize: 22,
  },
  scanTextBox: {
    flex: 1,
  },
  scanTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 2,
  },
  scanSubtitle: {
    fontSize: 11,
    color: '#666057',
    lineHeight: 15,
  },
  scanArrow: {
    fontSize: 22,
    fontWeight: '300',
    color: '#554E45',
    marginLeft: 8,
  },
  importBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF6F8',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#C7E4EB',
  },
  importIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  importIcon: {
    fontSize: 22,
  },
  importTextBox: {
    flex: 1,
  },
  importTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1B4958',
    marginBottom: 2,
  },
  importSubtitle: {
    fontSize: 11,
    color: '#417282',
    lineHeight: 15,
  },
  importArrow: {
    fontSize: 22,
    fontWeight: '300',
    color: '#2A9D8F',
    marginLeft: 8,
  },
  chatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7EE',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F9DCC4',
  },
  chatIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  chatIcon: {
    fontSize: 22,
  },
  chatTextBox: {
    flex: 1,
  },
  chatTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#9C4221',
  },
  chatSubtitle: {
    fontSize: 11,
    color: '#8A533E',
    lineHeight: 15,
  },
  chatArrow: {
    fontSize: 22,
    fontWeight: '300',
    color: '#E76F51',
    marginLeft: 8,
  },
  categoryScroll: {
    paddingBottom: 12,
  },
  categoryPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E8E2D8',
  },
  categoryPillActive: {
    backgroundColor: '#2B2B2B',
    borderColor: '#2B2B2B',
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6E665E',
  },
  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 4,
    marginBottom: 10,
  },
  sectionHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8A857D',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EFEAE2',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  cardImageContainer: {
    position: 'relative',
    width: '100%',
    height: 180,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  badgeCuisine: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeCuisineText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cardDeleteBtn: {
    position: 'absolute',
    top: 12,
    right: 54,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  cardHeartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeartIcon: {
    fontSize: 16,
  },
  cardInfo: {
    padding: 16,
  },
  recipeTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 6,
  },
  recipeDesc: {
    fontSize: 13,
    color: '#6E665E',
    lineHeight: 18,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F2EDE4',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    fontSize: 13,
    marginRight: 5,
  },
  metaText: {
    fontSize: 12,
    color: '#8A857D',
    fontWeight: '600',
  },
  // Filter Bar Styles
  filterBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
  },
  filterBarTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterBarTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8A857D',
    letterSpacing: 0.3,
  },
  activeTagBadge: {
    backgroundColor: '#E07A5F',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeTagBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  clearFilterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FDEAE4',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F5C6BA',
  },
  clearFilterBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E07A5F',
  },
  filterChipScroll: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 6,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D8',
    gap: 5,
  },
  filterChipActiveDietary: {
    backgroundColor: '#E8F5E9',
    borderColor: '#2A9D8F',
    borderWidth: 1.5,
  },
  filterChipActiveEquipment: {
    backgroundColor: '#FFF3E0',
    borderColor: '#E76F51',
    borderWidth: 1.5,
  },
  filterChipIcon: {
    fontSize: 13,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5C5549',
  },
  filterChipTextActiveDietary: {
    color: '#1B5E20',
    fontWeight: '800',
  },
  filterChipTextActiveEquipment: {
    color: '#BF360C',
    fontWeight: '800',
  },
  filterChipCheck: {
    fontSize: 11,
    fontWeight: '900',
    color: '#2A9D8F',
    marginLeft: 2,
  },
  filterChipCheckEquipment: {
    color: '#E76F51',
  },

  // Card Tag Badges
  cardTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  cardTagBadgeDietary: {
    backgroundColor: '#F3FBF8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7EBE0',
  },
  cardTagBadgeDietaryActive: {
    backgroundColor: '#D1F2E7',
    borderColor: '#2A9D8F',
  },
  cardTagBadgeEquipment: {
    backgroundColor: '#FFF9EF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFE4B5',
  },
  cardTagBadgeEquipmentActive: {
    backgroundColor: '#FFE9C2',
    borderColor: '#E76F51',
  },
  cardTagBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#5A5247',
  },
  cardTagBadgeTextActiveDietary: {
    color: '#1B5E20',
  },
  cardTagBadgeTextActiveEquipment: {
    color: '#BF360C',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 32,
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFEAE2',
  },
  emptyIcon: {
    fontSize: 44,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#8A857D',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  clearSearchBtn: {
    backgroundColor: '#E07A5F',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  clearSearchBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },

  /* Online API Live Badges & Banner Styles */
  badgeApi: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(42, 157, 143, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeApiText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  badgeImported: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: '#1E6B7B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeImportedText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Universal Importer Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FAF7F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    maxHeight: '88%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderIcon: {
    fontSize: 22,
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EDE7DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#554E45',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#70695E',
    lineHeight: 17,
    marginBottom: 14,
  },
  modalInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: '#D8D1C5',
    marginBottom: 12,
  },
  modalInputIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  modalTextInput: {
    flex: 1,
    fontSize: 13,
    color: '#2B2B2B',
  },
  modalClearInput: {
    fontSize: 14,
    color: '#8A857D',
    padding: 4,
    fontWeight: '700',
  },
  presetsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8A857D',
    marginBottom: 6,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  presetChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2DBD0',
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#443E37',
  },
  errorBanner: {
    backgroundColor: '#FDECE8',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F5C6BA',
    marginBottom: 12,
  },
  errorBannerText: {
    fontSize: 12,
    color: '#C0392B',
    fontWeight: '600',
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#B8E5D8',
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginRight: 12,
  },
  previewInfo: {
    flex: 1,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 2,
  },
  previewMeta: {
    fontSize: 11,
    color: '#70695E',
    marginBottom: 4,
  },
  previewSuccessTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2A9D8F',
  },
  modalActionRow: {
    marginTop: 4,
  },
  importSubmitBtn: {
    backgroundColor: '#2A9D8F',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importSubmitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  viewRecipeBtn: {
    backgroundColor: '#E07A5F',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewRecipeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  /* List Footer & Load More Styles */
  listFooterContainer: {
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  loadMoreBtn: {
    backgroundColor: '#E07A5F',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
    elevation: 3,
    shadowColor: '#E07A5F',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  loadMoreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreIcon: {
    fontSize: 15,
    marginRight: 6,
  },
  loadMoreBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  loadMoreSubtext: {
    fontSize: 11,
    color: '#9E988F',
    marginTop: 8,
    textAlign: 'center',
  },
});

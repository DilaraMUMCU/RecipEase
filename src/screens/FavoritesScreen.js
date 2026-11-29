import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRecipes } from '../context/RecipeContext';
import BottomTabBar from '../components/BottomTabBar';

export default function FavoritesScreen({ navigation }) {
  const { favoriteRecipes, toggleFavorite } = useRecipes();

  const renderRecipeItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('RecipeDetail', { recipe: item })}
      activeOpacity={0.9}
    >
      <Image source={{ uri: item.image }} style={styles.cardImage} />

      <View style={styles.cardInfo}>
        <View style={styles.cardHeader}>
          <Text style={styles.recipeTitle}>{item.title}</Text>
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => toggleFavorite(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="heart" size={18} color="#E63946" />
          </TouchableOpacity>
        </View>

        <Text style={styles.recipeDesc} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={12} color="#8A857D" style={{ marginRight: 3 }} />
            <Text style={styles.metaText}>{item.totalTime || item.time || '30 min'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="flame-outline" size={12} color="#E76F51" style={{ marginRight: 3 }} />
            <Text style={styles.metaText}>{item.baseCalories} kcal</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="globe-outline" size={12} color="#8A857D" style={{ marginRight: 3 }} />
            <Text style={styles.metaText}>{item.cuisine}</Text>
          </View>
        </View>

        {/* Tag Badges */}
        {(() => {
          const dietary = item.tags?.dietary || item.dietary || [];
          const equipment = item.tags?.equipment || [];
          if (dietary.length === 0 && equipment.length === 0) return null;

          return (
            <View style={styles.cardTagsRow}>
              {dietary.slice(0, 2).map((d, i) => (
                <View key={`fav-diet-${i}`} style={styles.tagBadgeDietary}>
                  <MaterialCommunityIcons name="leaf" size={10} color="#2E7D32" style={{ marginRight: 3 }} />
                  <Text style={styles.tagBadgeText}>{d}</Text>
                </View>
              ))}
              {equipment.slice(0, 2).map((eq, i) => (
                <View key={`fav-eq-${i}`} style={styles.tagBadgeEquipment}>
                  <MaterialCommunityIcons name="pot-steam" size={10} color="#E65100" style={{ marginRight: 3 }} />
                  <Text style={styles.tagBadgeText}>{eq}</Text>
                </View>
              ))}
            </View>
          );
        })()}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Saved Recipes</Text>
          <Text style={styles.headerSubtitle}>
            {favoriteRecipes.length} {favoriteRecipes.length === 1 ? 'recipe' : 'recipes'} in your collection
          </Text>
        </View>

        {favoriteRecipes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-dislike-outline" size={48} color="#D4C9BA" style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No Saved Recipes Yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the heart icon on any recipe to add it to your personal favorites.
            </Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate('Home')}
            >
              <Text style={styles.exploreBtnText}>Browse Recipes</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={favoriteRecipes}
            keyExtractor={(item) => item.id}
            renderItem={renderRecipeItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}

        <BottomTabBar
          activeTab="Favorites"
          onTabPress={(tab) => {
            if (tab === 'Home') navigation.navigate('Home');
            else if (tab === 'Scan') navigation.navigate('Scan');
            else if (tab === 'Chat') navigation.navigate('Chat');
            else if (tab === 'Profile') navigation.navigate('Profile');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FAF7F2' },
  container: { flex: 1, backgroundColor: '#FAF7F2' },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#8A857D',
    marginTop: 2,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardImage: {
    width: '100%',
    height: 160,
  },
  cardInfo: {
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  recipeTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2B2B2B',
    flex: 1,
    marginRight: 8,
  },
  heartBtn: {
    padding: 4,
  },
  recipeDesc: {
    fontSize: 13,
    color: '#6E665E',
    lineHeight: 18,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#8A857D',
    fontWeight: '600',
  },
  cardTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  tagBadgeDietary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagBadgeEquipment: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4A443B',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8A857D',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  exploreBtn: {
    backgroundColor: '#E76F51',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});

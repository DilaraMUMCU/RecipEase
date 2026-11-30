import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRecipes } from '../context/RecipeContext';
import BottomTabBar from '../components/BottomTabBar';
import {
  CHEF_QUICK_PROMPTS,
  sendSousChefMessageAsync,
} from '../services/aiChatService';

export default function AiChatScreen({ navigation }) {
  const {
    userProfile,
    measurementSystem,
    dietaryPreferences = [],
    saveRecipe,
    allRecipes = [],
  } = useRecipes();

  // API Key management state (reads from EXPO_PUBLIC_GEMINI_API_KEY with in-app override)
  const [customApiKey, setCustomApiKey] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKeyInput, setTempKeyInput] = useState('');

  const activeApiKey = (customApiKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
  const isKeyConfigured = !!activeApiKey && activeApiKey !== 'YOUR_GEMINI_API_KEY';

  // Initial welcome message from Chef Remy
  const initialWelcome = {
    id: 'welcome-msg-1',
    sender: 'chef',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: `Bonjour! I am **Chef Remy**, your personal AI Sous-Chef.\n\nI can help you create mouthwatering recipes from whatever is in your fridge, plan custom meals tailored to your **${
      dietaryPreferences.join(', ') || 'dietary'
    }** lifestyle in **${measurementSystem}** units, or share professional chef techniques.\n\nTry tapping one of the quick suggestions below or ask me anything!`,
    recipes: [],
  };

  const [messages, setMessages] = useState([initialWelcome]);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [savedRecipeIds, setSavedRecipeIds] = useState(new Set());

  const flatListRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  }, [messages, isThinking]);

  // Check if a recipe is already stored in user's saved SQLite recipes
  const isRecipeSaved = (recipeId) => {
    if (!recipeId) return false;
    if (savedRecipeIds.has(recipeId)) return true;
    return allRecipes.some((r) => r.id === recipeId);
  };

  const handleSendMessage = async (textToSend = null) => {
    const prompt = (textToSend || inputText).trim();
    if (!prompt || isThinking) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: prompt,
      recipes: [],
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputText('');
    setIsThinking(true);

    try {
      const response = await sendSousChefMessageAsync({
        messages: nextMessages,
        userProfile,
        measurementSystem,
        dietaryPreferences,
        apiKey: activeApiKey || null,
      });

      const chefMsg = {
        id: `chef-${Date.now()}`,
        sender: 'chef',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: response.replyText,
        recipes: response.recipes || [],
      };

      setMessages((prev) => [...prev, chefMsg]);
    } catch (err) {
      const errorDetails = err?.message || 'Failed to communicate with Gemini.';
      console.warn('Gemini Sous-Chef error:', errorDetails);

      const errorMsg = {
        id: `chef-err-${Date.now()}`,
        sender: 'chef',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: errorDetails,
        isError: true,
        recipes: [],
      };

      setMessages((prev) => [...prev, errorMsg]);
      Alert.alert('Gemini API Error', errorDetails);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSaveChefRecipe = async (recipe) => {
    if (!recipe) return;
    try {
      await saveRecipe(recipe);
      setSavedRecipeIds((prev) => new Set(prev).add(recipe.id));
      Alert.alert(
        'Recipe Saved',
        `"${recipe.title}" has been added to your persistent local recipes and can be accessed offline anytime.`
      );
    } catch (error) {
      Alert.alert('Save Error', 'Could not save the recipe to database.');
    }
  };

  const handleStartCooking = (recipe) => {
    if (!recipe) return;
    navigation.navigate('RecipeDetail', { recipe });
  };

  const handleClearChat = () => {
    Alert.alert(
      'Clear Conversation',
      'Are you sure you want to start a fresh chat with Chef Remy?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setMessages([initialWelcome]);
            setSavedRecipeIds(new Set());
          },
        },
      ]
    );
  };

  const renderRecipeCard = (recipe) => {
    const alreadySaved = isRecipeSaved(recipe.id);
    const dietaryTags = recipe.tags?.dietary || recipe.dietary || [];
    const equipmentTags = recipe.tags?.equipment || [];

    return (
      <View key={recipe.id} style={styles.recipeCard}>
        {recipe.image ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: recipe.image }} style={styles.recipeImage} resizeMode="cover" />
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{recipe.category || 'Special'}</Text>
            </View>
            <View style={styles.timeBadge}>
              <Ionicons name="time-outline" size={11} color="#FFFFFF" style={{ marginRight: 3 }} />
              <Text style={styles.timeBadgeText}>{recipe.totalTime || recipe.cookTime || '25 min'}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.recipeContent}>
          <Text style={styles.recipeTitle}>{recipe.title}</Text>
          {recipe.description ? (
            <Text style={styles.recipeDesc} numberOfLines={3}>
              {recipe.description}
            </Text>
          ) : null}

          {/* Key Metric Highlights */}
          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Ionicons name="flame-outline" size={11} color="#E76F51" style={{ marginRight: 3 }} />
              <Text style={styles.metaPillText}>{recipe.baseCalories || recipe.calories || 420} kcal</Text>
            </View>
            <View style={styles.metaPill}>
              <Ionicons name="people-outline" size={11} color="#5C5449" style={{ marginRight: 3 }} />
              <Text style={styles.metaPillText}>{recipe.baseServings || recipe.servings || 4} servings</Text>
            </View>
            <View style={styles.metaPill}>
              <Ionicons name="list-outline" size={11} color="#5C5449" style={{ marginRight: 3 }} />
              <Text style={styles.metaPillText}>{recipe.ingredients?.length || 0} items</Text>
            </View>
          </View>

          {/* Dietary & Equipment Badges */}
          <View style={styles.tagChipsWrap}>
            {dietaryTags.map((tag, idx) => (
              <View key={`diet-${idx}`} style={styles.dietaryChip}>
                <MaterialCommunityIcons name="leaf" size={10} color="#2E7D32" style={{ marginRight: 3 }} />
                <Text style={styles.dietaryChipText}>{tag}</Text>
              </View>
            ))}
            {equipmentTags.map((tag, idx) => (
              <View key={`eq-${idx}`} style={styles.equipmentChip}>
                <MaterialCommunityIcons name="pot-steam" size={10} color="#E65100" style={{ marginRight: 3 }} />
                <Text style={styles.equipmentChipText}>{tag}</Text>
              </View>
            ))}
          </View>

          {/* Interactive Action Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.saveBtn, alreadySaved && styles.saveBtnActive]}
              onPress={() => handleSaveChefRecipe(recipe)}
              activeOpacity={0.8}
              disabled={alreadySaved}
            >
              <Ionicons
                name={alreadySaved ? 'checkmark-circle' : 'bookmark-outline'}
                size={14}
                color={alreadySaved ? '#2E7D32' : '#4A443B'}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.saveBtnText, alreadySaved && styles.saveBtnTextActive]}>
                {alreadySaved ? 'Saved to Recipes' : 'Save to Recipes'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cookBtn}
              onPress={() => handleStartCooking(recipe)}
              activeOpacity={0.85}
            >
              <Ionicons name="play" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
              <Text style={styles.cookBtnText}>Start Cooking</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderMessageItem = ({ item }) => {
    const isUser = item.sender === 'user';
    const isError = !!item.isError;

    if (isError) {
      return (
        <View style={[styles.messageRow, styles.messageRowChef]}>
          <View style={styles.chefAvatarCircleError}>
            <Ionicons name="alert" size={16} color="#DC2626" />
          </View>

          <View style={[styles.bubble, styles.bubbleError]}>
            <View style={styles.errorHeaderRow}>
              <Ionicons name="alert-circle" size={14} color="#DC2626" style={{ marginRight: 5 }} />
              <Text style={styles.errorHeaderTitle}>Gemini API Error</Text>
            </View>

            <Text style={styles.errorBodyText}>{item.text}</Text>

            {(!isKeyConfigured || item.text.includes('API key') || item.text.includes('key is')) && (
              <TouchableOpacity
                style={styles.errorKeyActionBtn}
                onPress={() => {
                  setTempKeyInput(activeApiKey);
                  setShowKeyModal(true);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="key-outline" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.errorKeyActionText}>Configure Gemini API Key</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.timestampError}>{item.timestamp}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[styles.messageRow, isUser ? styles.messageRowUser : styles.messageRowChef]}>
        {!isUser && (
          <View style={styles.chefAvatarCircle}>
            <MaterialCommunityIcons name="chef-hat" size={18} color="#E76F51" />
          </View>
        )}

        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleChef]}>
          <Text style={[styles.messageText, isUser ? styles.messageTextUser : styles.messageTextChef]}>
            {item.text}
          </Text>

          {/* Render Any Attached Structured Recipe Cards */}
          {item.recipes && item.recipes.length > 0 && (
            <View style={styles.recipeListContainer}>
              {item.recipes.map((r) => renderRecipeCard(r))}
            </View>
          )}

          <Text style={[styles.timestamp, isUser ? styles.timestampUser : styles.timestampChef]}>
            {item.timestamp}
          </Text>
        </View>
      </View>
    );
  };

  const getChipIcon = (id) => {
    switch (id) {
      case 'pantry_cook':
        return <MaterialCommunityIcons name="silverware-fork-knife" size={13} color="#E76F51" style={{ marginRight: 4 }} />;
      case 'halal_dinner':
        return <Ionicons name="moon-outline" size={13} color="#2A9D8F" style={{ marginRight: 4 }} />;
      case 'no_oven_dessert':
        return <Ionicons name="ice-cream-outline" size={13} color="#E07A5F" style={{ marginRight: 4 }} />;
      case 'high_protein':
        return <Ionicons name="barbell-outline" size={13} color="#457B9D" style={{ marginRight: 4 }} />;
      case 'egg_substitute':
        return <MaterialCommunityIcons name="egg-outline" size={13} color="#D4A373" style={{ marginRight: 4 }} />;
      default:
        return <Ionicons name="bulb-outline" size={13} color="#E76F51" style={{ marginRight: 4 }} />;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerAvatarContainer}>
              <MaterialCommunityIcons name="chef-hat" size={22} color="#E76F51" />
            </View>
            <View>
              <Text style={styles.headerTitle}>AI Sous-Chef Remy</Text>
              <Text style={styles.headerSubtitle}>
                Gemini 2.5 Flash • {dietaryPreferences[0] || 'Gourmet'} • {measurementSystem}
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={[styles.keyBadge, isKeyConfigured ? styles.keyBadgeReady : styles.keyBadgeMissing]}
              onPress={() => {
                setTempKeyInput(activeApiKey);
                setShowKeyModal(true);
              }}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isKeyConfigured ? 'key' : 'key-outline'}
                size={12}
                color={isKeyConfigured ? '#2A9D8F' : '#E07A5F'}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.keyBadgeText, isKeyConfigured ? styles.keyBadgeTextReady : styles.keyBadgeTextMissing]}>
                {isKeyConfigured ? 'API Ready' : 'Set Key'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.clearBtn} onPress={handleClearChat} activeOpacity={0.7}>
              <Ionicons name="trash-outline" size={13} color="#7A7267" style={{ marginRight: 3 }} />
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Missing API Key Warning Banner */}
        {!isKeyConfigured && (
          <TouchableOpacity
            style={styles.keyWarningBanner}
            onPress={() => {
              setTempKeyInput('');
              setShowKeyModal(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="alert-circle-outline" size={15} color="#C53030" style={{ marginRight: 6 }} />
            <Text style={styles.keyWarningText}>
              Gemini API key missing. Tap here to enter key or set EXPO_PUBLIC_GEMINI_API_KEY in .env.
            </Text>
            <Ionicons name="chevron-forward" size={13} color="#C53030" />
          </TouchableOpacity>
        )}

        {/* Quick Suggestion Chips */}
        <View style={styles.quickPromptsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickPromptsContent}>
            {CHEF_QUICK_PROMPTS.map((chip) => {
              // Strip leading emoji from label if present
              const cleanLabel = chip.label.replace(/^[\p{Emoji}\s]+/u, '');
              return (
                <TouchableOpacity
                  key={chip.id}
                  style={styles.quickPromptChip}
                  onPress={() => handleSendMessage(chip.prompt)}
                  activeOpacity={0.75}
                >
                  {getChipIcon(chip.id)}
                  <Text style={styles.quickPromptText}>{cleanLabel}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Chat Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            isThinking ? (
              <View style={styles.thinkingContainer}>
                <View style={styles.chefAvatarCircle}>
                  <MaterialCommunityIcons name="chef-hat" size={18} color="#E76F51" />
                </View>
                <View style={styles.thinkingBubble}>
                  <ActivityIndicator size="small" color="#E76F51" />
                  <Text style={styles.thinkingText}>Chef Remy is crafting your culinary answer...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Bottom Input Area */}
        <View style={styles.inputArea}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Ask Chef Remy anything (e.g., recipe idea, technique)..."
            placeholderTextColor="#A0998E"
            multiline
            maxLength={600}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || isThinking) && styles.sendButtonDisabled]}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || isThinking}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* API Key Configuration Modal */}
        <Modal
          visible={showKeyModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowKeyModal(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyModalOverlay}
          >
            <View style={styles.keyModalCard}>
              <View style={styles.keyModalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="key" size={18} color="#E76F51" style={{ marginRight: 6 }} />
                  <Text style={styles.keyModalTitle}>Gemini API Key</Text>
                </View>
                <TouchableOpacity onPress={() => setShowKeyModal(false)}>
                  <Ionicons name="close" size={20} color="#7A7267" />
                </TouchableOpacity>
              </View>

              <Text style={styles.keyModalSubtitle}>
                To chat live with Gemini 2.5 Flash, enter your Google AI Studio API key below, or define{' '}
                <Text style={{ fontWeight: 'bold', color: '#2B2B2B' }}>EXPO_PUBLIC_GEMINI_API_KEY</Text> in your project's .env file.
              </Text>

              <TextInput
                style={styles.keyModalInput}
                placeholder="Paste Gemini API key (AIzaSy...)"
                placeholderTextColor="#A0998E"
                value={tempKeyInput}
                onChangeText={setTempKeyInput}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <View style={styles.keyModalBtnRow}>
                {customApiKey ? (
                  <TouchableOpacity
                    style={styles.keyModalClearBtn}
                    onPress={() => {
                      setCustomApiKey('');
                      setTempKeyInput('');
                      setShowKeyModal(false);
                      Alert.alert('Key Cleared', 'In-app key removed. Falling back to environment variables.');
                    }}
                  >
                    <Text style={styles.keyModalClearText}>Clear</Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={styles.keyModalSaveBtn}
                  onPress={() => {
                    const trimmed = tempKeyInput.trim();
                    setCustomApiKey(trimmed);
                    setShowKeyModal(false);
                    if (trimmed) {
                      Alert.alert('API Key Saved', 'Gemini API key is configured and ready for live chatting!');
                    }
                  }}
                >
                  <Text style={styles.keyModalSaveText}>Save Key</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Universal Bottom Tab Bar */}
        <BottomTabBar
          activeTab="Chat"
          onTabPress={(tabKey) => {
            if (tabKey === 'Home') navigation.navigate('Home');
            else if (tabKey === 'Favorites') navigation.navigate('Favorites');
            else if (tabKey === 'Scan') navigation.navigate('Scan');
            else if (tabKey === 'Profile') navigation.navigate('Profile');
          }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  keyboardContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEAE2',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerAvatarContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFF2EE',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F3CEBE',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E877E',
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  keyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  keyBadgeReady: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A5D6A7',
  },
  keyBadgeMissing: {
    backgroundColor: '#FDECEA',
    borderColor: '#FFCDD2',
  },
  keyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  keyBadgeTextReady: {
    color: '#2E7D32',
  },
  keyBadgeTextMissing: {
    color: '#C62828',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#F7F4EF',
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A7267',
  },
  keyWarningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    borderBottomWidth: 1,
    borderBottomColor: '#FED7D7',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  keyWarningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#C53030',
  },
  quickPromptsBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEAE2',
    paddingVertical: 8,
  },
  quickPromptsContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  quickPromptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7F2',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8E1D5',
  },
  quickPromptText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4A443B',
  },
  messageList: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 14,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginVertical: 4,
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  messageRowChef: {
    justifyContent: 'flex-start',
  },
  chefAvatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF2EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#F7D0C0',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  bubbleUser: {
    backgroundColor: '#E76F51',
    borderBottomRightRadius: 4,
  },
  bubbleChef: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#ECE6DB',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTextUser: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  messageTextChef: {
    color: '#2B2B2B',
    fontWeight: '400',
  },
  timestamp: {
    fontSize: 10,
    marginTop: 6,
    alignSelf: 'flex-end',
  },
  timestampUser: {
    color: 'rgba(255, 255, 255, 0.75)',
  },
  timestampChef: {
    color: '#A0998E',
  },
  thinkingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 6,
  },
  thinkingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ECE6DB',
  },
  thinkingText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#8E877E',
  },
  // Structured Recipe Card inside Chat
  recipeListContainer: {
    marginTop: 10,
    gap: 12,
  },
  recipeCard: {
    backgroundColor: '#FAF7F2',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8E1D5',
    overflow: 'hidden',
    marginTop: 4,
  },
  imageContainer: {
    height: 140,
    width: '100%',
    position: 'relative',
    backgroundColor: '#ECE6DB',
  },
  recipeImage: {
    width: '100%',
    height: '100%',
  },
  categoryBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(43, 43, 43, 0.82)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  categoryBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  timeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(231, 111, 81, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  timeBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  recipeContent: {
    padding: 12,
  },
  recipeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 4,
  },
  recipeDesc: {
    fontSize: 12,
    color: '#6E675E',
    lineHeight: 16,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EFEAE2',
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5C5449',
  },
  tagChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  dietaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dietaryChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#2E7D32',
  },
  equipmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  equipmentChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E65100',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D4C9BA',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A5D6A7',
  },
  saveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4A443B',
  },
  saveBtnTextActive: {
    color: '#2E7D32',
  },
  cookBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#E76F51',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cookBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  // Bottom Input
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#EFEAE2',
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 90,
    fontSize: 14,
    color: '#2B2B2B',
    borderWidth: 1,
    borderColor: '#E8E1D5',
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E76F51',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#E0D8CE',
  },
  // Error Message Styles
  chefAvatarCircleError: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  bubbleError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  errorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  errorHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  errorBodyText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#991B1B',
  },
  errorKeyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  errorKeyActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  timestampError: {
    fontSize: 10,
    marginTop: 6,
    alignSelf: 'flex-end',
    color: '#EF4444',
  },
  // Key Modal Styles
  keyModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  keyModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  keyModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  keyModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  keyModalSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: '#6B6358',
    marginBottom: 16,
  },
  keyModalInput: {
    backgroundColor: '#FAF7F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D8D0C5',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: '#2B2B2B',
    marginBottom: 18,
  },
  keyModalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  keyModalClearBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F3EFEA',
  },
  keyModalClearText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7A7267',
  },
  keyModalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#E76F51',
  },
  keyModalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

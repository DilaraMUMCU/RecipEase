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
import {
  getAllChatSessionsAsync,
  saveChatSessionAsync,
  deleteChatSessionAsync,
} from '../database/recipeDb';

function createWelcomeMessage() {
  return {
    id: `welcome-${Date.now()}`,
    sender: 'chef',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: 'Bonjour! I am Chef Remy, your personal AI Sous-Chef.\n\nI can help you create mouthwatering recipes from whatever is in your fridge, plan custom meals, or share professional chef techniques.\n\nTry tapping one of the suggestions below or ask me anything!',
    recipes: [],
  };
}

function buildSessionTitle(msgs = []) {
  const firstUser = msgs.find((m) => m.sender === 'user' && m.text?.trim());
  if (!firstUser) return 'New Chat';
  const clean = firstUser.text.trim().replace(/\s+/g, ' ');
  return clean.length > 42 ? `${clean.slice(0, 42)}...` : clean;
}

function formatSessionDate(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const today = new Date();
    const isSameDay =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();
    if (isSameDay) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch (_) {
    return '';
  }
}

export default function AiChatScreen({ navigation }) {
  const {
    userProfile,
    measurementSystem,
    dietaryPreferences = [],
    saveRecipe,
    allRecipes = [],
  } = useRecipes();

  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(`chat-${Date.now()}`);
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [savedRecipeIds, setSavedRecipeIds] = useState(new Set());
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const flatListRef = useRef(null);

  // Load persisted chat sessions on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await getAllChatSessionsAsync();
      if (!mounted) return;
      setSessions(saved);
      if (saved.length > 0 && Array.isArray(saved[0].messages) && saved[0].messages.length > 0) {
        setActiveSessionId(saved[0].id);
        setMessages(saved[0].messages);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  }, [messages, isThinking]);

  // Persist current chat session whenever user exchanges messages
  const persistSession = async (sessionId, updatedMessages) => {
    const hasUserTurn = updatedMessages.some((m) => m.sender === 'user');
    if (!hasUserTurn) return;

    const sessionObj = {
      id: sessionId,
      title: buildSessionTitle(updatedMessages),
      messages: updatedMessages,
      updatedAt: Date.now(),
    };

    await saveChatSessionAsync(sessionObj);
    setSessions((prev) => {
      const others = prev.filter((s) => s.id !== sessionId);
      return [sessionObj, ...others];
    });
  };

  // Check if a recipe is already stored in user's saved SQLite recipes
  const isRecipeSaved = (recipeId) => {
    if (!recipeId) return false;
    if (savedRecipeIds.has(recipeId)) return true;
    return allRecipes.some((r) => r.id === recipeId);
  };

  const handleSendMessage = async (textToSend = null) => {
    const prompt = (textToSend || inputText).trim();
    if (!prompt || isThinking) return;

    const currentSessionId = activeSessionId;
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
    persistSession(currentSessionId, nextMessages);

    try {
      const response = await sendSousChefMessageAsync({
        messages: nextMessages,
        userProfile,
        measurementSystem,
        dietaryPreferences,
      });

      const chefMsg = {
        id: `chef-${Date.now()}`,
        sender: 'chef',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: response.replyText,
        recipes: response.recipes || [],
      };

      const finalMessages = [...nextMessages, chefMsg];
      setMessages(finalMessages);
      await persistSession(currentSessionId, finalMessages);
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

      const withError = [...nextMessages, errorMsg];
      setMessages(withError);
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

  const handleNewChat = () => {
    if (isThinking) return;
    const newId = `chat-${Date.now()}`;
    setActiveSessionId(newId);
    setMessages([createWelcomeMessage()]);
    setInputText('');
    setShowHistoryModal(false);
  };

  const handleSelectSession = (session) => {
    if (!session || isThinking) return;
    setActiveSessionId(session.id);
    setMessages(
      Array.isArray(session.messages) && session.messages.length > 0
        ? session.messages
        : [createWelcomeMessage()]
    );
    setShowHistoryModal(false);
  };

  const handleDeleteSession = async (sessionId) => {
    await deleteChatSessionAsync(sessionId);
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (sessionId === activeSessionId) {
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
          setMessages(remaining[0].messages || [createWelcomeMessage()]);
        } else {
          setActiveSessionId(`chat-${Date.now()}`);
          setMessages([createWelcomeMessage()]);
        }
      }
      return remaining;
    });
  };

  const renderRecipeCard = (recipe) => {
    const alreadySaved = isRecipeSaved(recipe.id);
    const dietaryTags = recipe.tags?.dietary || recipe.dietary || [];
    const equipmentTags = recipe.tags?.equipment || [];

    return (
      <View key={recipe.id} style={styles.recipeCard}>
        {recipe.image ? (
          <TouchableOpacity
            style={styles.imageContainer}
            onPress={() => handleStartCooking(recipe)}
            activeOpacity={0.9}
          >
            <Image source={{ uri: recipe.image }} style={styles.recipeImage} resizeMode="cover" />
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{recipe.category || 'Special'}</Text>
            </View>
            <View style={styles.timeBadge}>
              <Ionicons name="time-outline" size={11} color="#FFFFFF" style={{ marginRight: 3 }} />
              <Text style={styles.timeBadgeText}>{recipe.totalTime || recipe.cookTime || '25 min'}</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        <View style={styles.recipeContent}>
          <TouchableOpacity onPress={() => handleStartCooking(recipe)} activeOpacity={0.75}>
            <Text style={styles.recipeTitle}>{recipe.title}</Text>
          </TouchableOpacity>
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
            <TouchableOpacity
              style={styles.drawerMenuBtn}
              onPress={() => setShowHistoryModal(true)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="menu-outline" size={24} color="#2B2B2B" />
            </TouchableOpacity>

            <View style={styles.headerAvatarContainer}>
              <MaterialCommunityIcons name="chef-hat" size={20} color="#E76F51" />
            </View>
            <Text style={styles.headerTitle}>AI Sous-Chef Remy</Text>
          </View>

          <TouchableOpacity
            style={styles.newChatIconBtn}
            onPress={handleNewChat}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Quick Suggestion Chips (Clean Text Only, No Emojis/Icons) */}
        <View style={styles.quickPromptsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickPromptsContent}>
            {CHEF_QUICK_PROMPTS.map((chip) => (
              <TouchableOpacity
                key={chip.id}
                style={styles.quickPromptChip}
                onPress={() => handleSendMessage(chip.prompt)}
                activeOpacity={0.75}
              >
                <Text style={styles.quickPromptText}>{chip.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Chat Messages List */}
        <FlatList
          ref={flatListRef}
          style={styles.chatList}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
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

        {/* Side Drawer: Saved Chat History */}
        <Modal
          visible={showHistoryModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowHistoryModal(false)}
        >
          <View style={styles.drawerOverlay}>
            <SafeAreaView style={styles.drawerPanel} edges={['top', 'bottom', 'left']}>
              <View style={styles.historySheetHeader}>
                <Text style={styles.historySheetTitle}>Chats</Text>
                <TouchableOpacity
                  onPress={() => setShowHistoryModal(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={22} color="#7A7267" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.drawerNewChatBtn}
                onPress={handleNewChat}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.drawerNewChatBtnText}>New Chat</Text>
              </TouchableOpacity>

              {sessions.length === 0 ? (
                <View style={styles.emptyHistoryBox}>
                  <Ionicons name="chatbubble-ellipses-outline" size={34} color="#C7BEB2" style={{ marginBottom: 8 }} />
                  <Text style={styles.emptyHistoryTitle}>No saved chats yet</Text>
                  <Text style={styles.emptyHistorySub}>
                    Ask Chef Remy anything and your conversations will appear here.
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={sessions}
                  keyExtractor={(item) => item.id}
                  style={styles.historyList}
                  contentContainerStyle={{ paddingBottom: 20 }}
                  showsVerticalScrollIndicator={true}
                  renderItem={({ item }) => {
                    const isActive = item.id === activeSessionId;
                    const userCount = (item.messages || []).filter((m) => m.sender === 'user').length;
                    const lastMsg = item.messages?.[item.messages.length - 1];
                    const preview = lastMsg?.text ? lastMsg.text.replace(/\s+/g, ' ').trim() : '';

                    return (
                      <TouchableOpacity
                        style={[styles.historyItem, isActive && styles.historyItemActive]}
                        onPress={() => handleSelectSession(item)}
                        activeOpacity={0.75}
                      >
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.historyItemTitle} numberOfLines={1}>
                              {item.title}
                            </Text>
                            {isActive && (
                              <View style={styles.activeSessionPill}>
                                <Text style={styles.activeSessionPillText}>Active</Text>
                              </View>
                            )}
                          </View>
                          {preview ? (
                            <Text style={styles.historyItemPreview} numberOfLines={1}>
                              {preview}
                            </Text>
                          ) : null}
                          <Text style={styles.historyItemMeta}>
                            {userCount} {userCount === 1 ? 'prompt' : 'prompts'} • {formatSessionDate(item.updatedAt)}
                          </Text>
                        </View>

                        <TouchableOpacity
                          style={styles.historyDeleteBtn}
                          onPress={() => handleDeleteSession(item.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons name="trash-outline" size={15} color="#A0998E" />
                        </TouchableOpacity>
                      </TouchableOpacity>
                    );
                  }}
                />
              )}
            </SafeAreaView>

            {/* Tap outside drawer to close */}
            <TouchableOpacity
              style={styles.drawerBackdrop}
              activeOpacity={1}
              onPress={() => setShowHistoryModal(false)}
            />
          </View>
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
    minHeight: 0,
    backgroundColor: '#FAF7F2',
  },
  keyboardContainer: {
    flex: 1,
    minHeight: 0,
  },
  chatList: {
    flex: 1,
    minHeight: 0,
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
  drawerMenuBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F7F4EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newChatIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E76F51',
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingTop: 14,
    paddingBottom: 28,
    gap: 14,
    flexGrow: 1,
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
  timestampError: {
    fontSize: 10,
    marginTop: 6,
    alignSelf: 'flex-end',
    color: '#EF4444',
  },
  // Saved Chat History Side Drawer
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  drawerPanel: {
    width: '80%',
    maxWidth: 320,
    height: '100%',
    backgroundColor: '#FAF7F2',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 4, height: 0 },
    elevation: 10,
  },
  drawerBackdrop: {
    flex: 1,
  },
  drawerNewChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E76F51',
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 14,
  },
  drawerNewChatBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  historySheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E1D5',
    marginBottom: 12,
  },
  historySheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  historyList: {
    flex: 1,
    minHeight: 0,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ECE6DB',
  },
  historyItemActive: {
    borderColor: '#E76F51',
    backgroundColor: '#FFF9F6',
  },
  historyItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2B2B2B',
    flexShrink: 1,
  },
  activeSessionPill: {
    backgroundColor: '#FFE8DF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  activeSessionPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#E76F51',
  },
  historyItemPreview: {
    fontSize: 12,
    color: '#7A7267',
    marginTop: 3,
  },
  historyItemMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#A0998E',
    marginTop: 4,
  },
  historyDeleteBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#FAF7F2',
  },
  emptyHistoryBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyHistoryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#4A443B',
    marginBottom: 6,
  },
  emptyHistorySub: {
    fontSize: 13,
    color: '#8E877E',
    textAlign: 'center',
    lineHeight: 19,
  },
});

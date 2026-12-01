import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRecipes } from '../context/RecipeContext';
import BottomTabBar from '../components/BottomTabBar';

const DIETARY_OPTIONS = [
  { id: 'Vegetarian', label: 'Vegetarian', iconName: 'leaf-outline', desc: 'No meat, poultry, or seafood' },
  { id: 'Vegan', label: 'Vegan', iconName: 'leaf', desc: 'Strictly 100% plant-based ingredients' },
  { id: 'Gluten-Free', label: 'Gluten-Free', iconName: 'shield-checkmark-outline', desc: 'No wheat, barley, rye, or gluten' },
  { id: 'Dairy-Free', label: 'Dairy-Free', iconName: 'water-outline', desc: 'No milk, butter, cheese, or lactose' },
  { id: 'Low-Carb', label: 'Keto / Low-Carb', iconName: 'fitness-outline', desc: 'High healthy fats, minimal carbohydrates' },
  { id: 'Halal', label: 'Halal', iconName: 'checkmark-circle-outline', desc: 'Compliant with Islamic dietary laws' },
  { id: 'Nut-Free', label: 'Nut-Free', iconName: 'alert-circle-outline', desc: 'Safe from tree nuts and peanuts' },
];

export default function ProfileScreen({ navigation }) {
  const {
    userProfile,
    measurementSystem,
    setMeasurementSystem,
    dietaryPreferences = [],
    setDietaryPreferences,
    toggleDietaryPreference,
  } = useRecipes();

  const [showDietaryModal, setShowDietaryModal] = useState(false);

  const menuItems = [
    {
      title: 'Account Details',
      iconName: 'person-outline',
      action: () =>
        Alert.alert(
          'Account Details',
          `Name: ${userProfile.name}\nEmail: ${userProfile.email}\nSubscription: Premium (Free Student Tier)`
        ),
    },
    {
      title: 'Language',
      iconName: 'language-outline',
      badge: userProfile.language,
      action: () =>
        Alert.alert(
          'Language Selection',
          'Current Language: English\n(Turkish localization planned for v1.2)'
        ),
    },
    {
      title: 'App Settings',
      iconName: 'settings-outline',
      action: () =>
        Alert.alert(
          'App Settings',
          '• Hands-Free Voice Control: Enabled\n• Auto-convert Units: Enabled\n• Smart Pantry Alerts: Enabled'
        ),
    },
    {
      title: 'Help & Support',
      iconName: 'help-circle-outline',
      action: () =>
        Alert.alert(
          'RecipEase Support',
          'Contact: support@recipease.app\nFounder: Dilara MUMCU (dilaramumcu@ogr.iu.edu.tr)'
        ),
    },
    {
      title: 'Log Out',
      iconName: 'log-out-outline',
      action: () =>
        Alert.alert('Log Out', 'Are you sure you want to log out?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Log Out', style: 'destructive' },
        ]),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header Title */}
          <Text style={styles.headerTitle}>Profile & Settings</Text>

          {/* User Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={26} color="#706A60" />
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{userProfile.name}</Text>
              <Text style={styles.userEmail}>{userProfile.email}</Text>
            </View>
          </View>

          {/* Multi-Select Dietary Preferences Card */}
          <View style={styles.dietaryOverviewCard}>
            <View style={styles.dietaryHeaderRow}>
              <View style={styles.dietaryTitleRow}>
                <Ionicons name="nutrition-outline" size={20} color="#2A9D8F" style={{ marginRight: 8 }} />
                <Text style={styles.dietarySectionTitle}>Dietary Preferences</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={styles.dietaryCountText}>
                  {dietaryPreferences.length} selected
                </Text>
                {dietaryPreferences.length > 0 && setDietaryPreferences && (
                  <TouchableOpacity
                    onPress={() => setDietaryPreferences([])}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.dietaryEditLink}>Clear</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <Text style={styles.sectionHelperText}>
              Select one or more dietary options:
            </Text>

            <View style={styles.dietaryBadgeWrap}>
              {DIETARY_OPTIONS.map((opt) => {
                const isSelected = dietaryPreferences.includes(opt.id);
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.dietaryChip,
                      isSelected && styles.dietaryChipSelected,
                    ]}
                    onPress={() => toggleDietaryPreference(opt.id)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={isSelected ? 'checkbox' : 'square-outline'}
                      size={16}
                      color={isSelected ? '#2A9D8F' : '#9E968B'}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.dietaryChipText,
                        isSelected && styles.dietaryChipTextSelected,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Measurement System Radio Selection Card */}
          <View style={styles.measurementCard}>
            <View style={styles.dietaryHeaderRow}>
              <View style={styles.dietaryTitleRow}>
                <Ionicons name="speedometer-outline" size={20} color="#E07A5F" style={{ marginRight: 8 }} />
                <Text style={styles.dietarySectionTitle}>Measurement System</Text>
              </View>
            </View>

            <View style={styles.radioGroup}>
              {[
                {
                  id: 'Metric',
                  title: 'Metric',
                  subtitle: 'Grams (g), Milliliters (ml), Celsius (°C)',
                },
                {
                  id: 'Imperial',
                  title: 'Imperial',
                  subtitle: 'Ounces (oz), Cups, Fahrenheit (°F)',
                },
              ].map((unitOpt) => {
                const isSelected = measurementSystem === unitOpt.id;
                return (
                  <TouchableOpacity
                    key={unitOpt.id}
                    style={[
                      styles.radioOptionRow,
                      isSelected && styles.radioOptionRowSelected,
                    ]}
                    onPress={() => setMeasurementSystem(unitOpt.id)}
                    activeOpacity={0.75}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        isSelected && styles.radioOuterSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.radioTitle,
                          isSelected && styles.radioTitleSelected,
                        ]}
                      >
                        {unitOpt.title}
                      </Text>
                      <Text style={styles.radioSubtitle}>{unitOpt.subtitle}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Menu Items */}
          <View style={styles.menuContainer}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  index === menuItems.length - 1 && styles.menuItemLast,
                  item.highlight && styles.menuItemHighlight,
                ]}
                onPress={item.action}
                activeOpacity={0.7}
              >
                <View style={styles.menuLeft}>
                  <Ionicons name={item.iconName} size={20} color="#E07A5F" style={{ marginRight: 12 }} />
                  <Text style={styles.menuTitle}>{item.title}</Text>
                </View>

                <View style={styles.menuRight}>
                  {item.badge && (
                    <View
                      style={[
                        styles.badge,
                        item.highlight && styles.badgeHighlight,
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          item.highlight && styles.badgeTextHighlight,
                        ]}
                      >
                        {item.badge}
                      </Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={18} color="#8A857D" />
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Project Details Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerBrand}>RecipEase v1.0.0 (MVP)</Text>
            <Text style={styles.footerSub}>
              Mobile Application Development Final Project
            </Text>
          </View>
        </ScrollView>

        {/* Interactive Dietary Preferences Modal */}
        <Modal
          visible={showDietaryModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowDietaryModal(false)}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="nutrition-outline" size={22} color="#2A9D8F" style={{ marginRight: 8 }} />
                      <Text style={styles.modalTitle}>Dietary Preferences</Text>
                    </View>
                    <Text style={styles.modalSubtitle}>
                      Select your lifestyle choices & restrictions
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setShowDietaryModal(false)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={20} color="#8A857D" />
                  </TouchableOpacity>
                </View>

                {/* Options List */}
                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  {DIETARY_OPTIONS.map((opt) => {
                    const isSelected = dietaryPreferences.includes(opt.id);
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[
                          styles.dietaryOptionCard,
                          isSelected && styles.dietaryOptionCardSelected,
                        ]}
                        onPress={() => toggleDietaryPreference(opt.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={opt.iconName}
                          size={22}
                          color="#2A9D8F"
                          style={{ marginRight: 12 }}
                        />
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <Text
                            style={[
                              styles.dietaryOptionLabel,
                              isSelected && styles.dietaryOptionLabelSelected,
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text style={styles.dietaryOptionDesc}>{opt.desc}</Text>
                        </View>

                        <View
                          style={[
                            styles.dietaryCheckbox,
                            isSelected && styles.dietaryCheckboxSelected,
                          ]}
                        >
                          {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Save Button */}
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    setShowDietaryModal(false);
                    Alert.alert(
                      'Preferences Saved!',
                      `Your active dietary lifestyle: ${
                        dietaryPreferences.length > 0 ? dietaryPreferences.join(', ') : 'None'
                      }.`
                    );
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSaveBtnText}>
                    Save Preferences ({dietaryPreferences.length})
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <BottomTabBar
          activeTab="Profile"
          onTabPress={(tab) => {
            if (tab === 'Home') navigation.navigate('Home');
            else if (tab === 'Favorites') navigation.navigate('Favorites');
            else if (tab === 'Scan') navigation.navigate('Scan');
            else if (tab === 'Chat') navigation.navigate('Chat');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, minHeight: 0, backgroundColor: '#FAF7F2' },
  container: { flex: 1, minHeight: 0, backgroundColor: '#FAF7F2' },
  scrollContent: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 20,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFE9DE',
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FAF7F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarIcon: {
    fontSize: 26,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B2B2B',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 13,
    color: '#706A60',
  },

  /* Dietary Overview Card */
  dietaryOverviewCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EFEAE2',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  dietaryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dietaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dietarySectionIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  dietarySectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  dietaryEditLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#E07A5F',
  },
  dietaryEmptyText: {
    fontSize: 12,
    color: '#8A857D',
    fontStyle: 'italic',
  },
  dietaryBadgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dietaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3FBF8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#B8E5D8',
  },
  dietaryPillIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  dietaryPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2A9D8F',
  },
  dietaryCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8A857D',
  },
  sectionHelperText: {
    fontSize: 12,
    color: '#7A7267',
    marginBottom: 10,
  },
  dietaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7F2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5DDD0',
  },
  dietaryChipSelected: {
    backgroundColor: '#EEF9F6',
    borderColor: '#2A9D8F',
  },
  dietaryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#554D44',
  },
  dietaryChipTextSelected: {
    color: '#1F7A6F',
    fontWeight: '700',
  },

  /* Measurement System Radio Card */
  measurementCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EFEAE2',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  radioGroup: {
    gap: 10,
  },
  radioOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FAF7F2',
    borderWidth: 1.5,
    borderColor: '#ECE6DB',
  },
  radioOptionRowSelected: {
    backgroundColor: '#FFF5F1',
    borderColor: '#E07A5F',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#B5ADA2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioOuterSelected: {
    borderColor: '#E07A5F',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E07A5F',
  },
  radioTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3A352F',
  },
  radioTitleSelected: {
    color: '#C85A3F',
  },
  radioSubtitle: {
    fontSize: 12,
    color: '#8A857D',
    marginTop: 2,
  },

  /* Info Banner */
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  infoBannerIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  infoBannerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
    flex: 1,
  },

  /* Menu Items */
  menuContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFEAE2',
    overflow: 'hidden',
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F2EB',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemHighlight: {
    backgroundColor: '#FFFDF9',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333333',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: '#F3EFEA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginRight: 8,
  },
  badgeHighlight: {
    backgroundColor: '#D97706',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#706A60',
  },
  badgeTextHighlight: {
    color: '#FFFFFF',
  },
  arrow: {
    fontSize: 20,
    color: '#A8A29A',
    fontWeight: '300',
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FAF7F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEAE2',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B2B2B',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#8A857D',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFEAE2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#666',
  },
  modalScroll: {
    marginBottom: 16,
  },
  dietaryOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#EFEAE2',
  },
  dietaryOptionCardSelected: {
    borderColor: '#2A9D8F',
    backgroundColor: '#F3FBF8',
  },
  dietaryOptionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  dietaryOptionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2B2B2B',
  },
  dietaryOptionLabelSelected: {
    color: '#2A9D8F',
  },
  dietaryOptionDesc: {
    fontSize: 11,
    color: '#8A857D',
    marginTop: 2,
  },
  dietaryCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D4CDC3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietaryCheckboxSelected: {
    borderColor: '#2A9D8F',
    backgroundColor: '#2A9D8F',
  },
  dietaryCheckmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalSaveBtn: {
    backgroundColor: '#E07A5F',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#E07A5F',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  modalSaveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  footer: {
    alignItems: 'center',
    paddingBottom: 30,
  },
  footerBrand: {
    fontSize: 13,
    fontWeight: '700',
    color: '#8A857D',
  },
  footerSub: {
    fontSize: 11,
    color: '#ABA499',
    marginTop: 2,
  },
});
